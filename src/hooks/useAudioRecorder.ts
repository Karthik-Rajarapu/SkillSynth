import { useState, useRef, useCallback, useEffect } from 'react';

// WAV encoder helpers for the Web Audio fallback recorder
function encodeWAV(samples: Float32Array, sampleRate: number): Blob {
  const buffer = new ArrayBuffer(44 + samples.length * 2);
  const view = new DataView(buffer);

  /* RIFF identifier */
  writeString(view, 0, 'RIFF');
  /* file length */
  view.setUint32(4, 36 + samples.length * 2, true);
  /* RIFF type */
  writeString(view, 8, 'WAVE');
  /* format chunk identifier */
  writeString(view, 12, 'fmt ');
  /* format chunk length */
  view.setUint32(16, 16, true);
  /* sample format (raw PCM) */
  view.setUint16(20, 1, true);
  /* channel count (mono) */
  view.setUint16(22, 1, true);
  /* sample rate */
  view.setUint32(24, sampleRate, true);
  /* byte rate (sample rate * block align) */
  view.setUint32(28, sampleRate * 2, true);
  /* block align (channel count * bytes per sample) */
  view.setUint16(32, 2, true);
  /* bits per sample */
  view.setUint16(34, 16, true);
  /* data chunk identifier */
  writeString(view, 36, 'data');
  /* chunk length */
  view.setUint32(40, samples.length * 2, true);

  // Write PCM audio samples
  floatTo16BitPCM(view, 44, samples);

  return new Blob([buffer], { type: 'audio/wav' });
}

function floatTo16BitPCM(output: DataView, offset: number, input: Float32Array) {
  for (let i = 0; i < input.length; i++, offset += 2) {
    const s = Math.max(-1, Math.min(1, input[i]));
    output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
  }
}

function writeString(view: DataView, offset: number, str: string) {
  for (let i = 0; i < str.length; i++) {
    view.setUint8(offset + i, str.charCodeAt(i));
  }
}

export function useAudioRecorder(providedStream?: MediaStream | null) {
  const [isRecording, setIsRecording] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const mimeTypeRef = useRef<string>('audio/webm');
  const internalStreamRef = useRef<MediaStream | null>(null);

  // Web Audio Alternative Fallback State
  const isFallbackRef = useRef<boolean>(false);
  const audioContextRef = useRef<AudioContext | null>(null);
  const processorNodeRef = useRef<ScriptProcessorNode | null>(null);
  const inputNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);
  const wavSamplesRef = useRef<Float32Array[]>([]);

  const getDeviceInfo = () => {
    const ua = navigator.userAgent;
    const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
    const isAndroid = /Android/.test(ua);
    const isChrome = /Chrome/.test(ua) && !/Edge/.test(ua) && !/OPR/.test(ua);
    const isSafari = /Safari/.test(ua) && !/Chrome/.test(ua);
    const isSamsung = /SamsungBrowser/.test(ua);
    return { isIOS, isAndroid, isChrome, isSafari, isSamsung, ua };
  };

  const getSupportedMimeType = () => {
    if (typeof MediaRecorder === 'undefined' || !MediaRecorder.isTypeSupported) {
      return '';
    }
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/mp4;codecs=mp4a.40.2',
      'audio/ogg;codecs=opus',
      'audio/ogg'
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  };

  const startRecording = useCallback(async (dynamicProvidedStream?: unknown) => {
    try {
      const device = getDeviceInfo();
      console.log('AudioRecorder: startRecording called on device info:', device);
      
      // Filter out MouseEvent or non-MediaStream arguments from React Event emitters
      let stream: MediaStream | null = null;
      if (dynamicProvidedStream && dynamicProvidedStream instanceof MediaStream) {
        stream = dynamicProvidedStream;
        console.log('AudioRecorder: Using dynamicProvidedStream MediaStream.');
      } else if (providedStream && providedStream instanceof MediaStream) {
        stream = providedStream;
        console.log('AudioRecorder: Using providedStream MediaStream.');
      }

      isFallbackRef.current = false;
      wavSamplesRef.current = [];

      if (!stream) {
        console.log('AudioRecorder: No provided stream, requesting microphone access...');
        try {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          internalStreamRef.current = stream;
          console.log('AudioRecorder: Microphone access GRANTED and stream created successfully.');
        } catch (ugmErr) {
          console.error('AudioRecorder: Microphone permission DENIED or stream creation failure:', ugmErr);
          throw ugmErr;
        }
      } else {
        console.log('AudioRecorder: Using externally provided stream. Active status:', stream.active);
        
        // Extract only audio tracks from the stream to ensure MediaRecorder works smoothly
        const audioTracks = stream.getAudioTracks();
        if (audioTracks.length > 0) {
          stream = new MediaStream(audioTracks);
          console.log(`AudioRecorder: Extracted audio track safely to prevent mismatched track errors. Label:`, audioTracks[0].label);
        } else {
          console.warn('AudioRecorder: Provided stream has no active audio tracks! Requesting audio input separately...');
          try {
            stream = await navigator.mediaDevices.getUserMedia({ audio: true });
            internalStreamRef.current = stream;
            console.log('AudioRecorder: Microphone fallback permission GRANTED successfully.');
          } catch (ugmErr) {
            console.error('AudioRecorder: Microphone fallback permission DENIED:', ugmErr);
            throw ugmErr;
          }
        }
      }

      // 1. Try standard MediaRecorder first
      if (typeof MediaRecorder !== 'undefined') {
        const mimeType = getSupportedMimeType();
        mimeTypeRef.current = mimeType || 'audio/webm';
        console.log(`AudioRecorder: Primary - Initializing MediaRecorder with mimeType: ${mimeTypeRef.current}`);

        const options: MediaRecorderOptions = mimeType ? { mimeType, audioBitsPerSecond: 16000 } : { audioBitsPerSecond: 16000 };
        try {
          const mediaRecorder = new MediaRecorder(stream, options);
          mediaRecorderRef.current = mediaRecorder;
          audioChunksRef.current = [];

          mediaRecorder.ondataavailable = (event) => {
            if (event.data.size > 0) {
              audioChunksRef.current.push(event.data);
            }
          };

          mediaRecorder.onerror = (event) => {
            console.error('AudioRecorder: MediaRecorder error event:', event);
          };

          mediaRecorder.start(1000); // chunking prevents device buffer overflows
          console.log('AudioRecorder: MediaRecorder started successfully.');
          setIsRecording(true);
          return;
        } catch (mrError) {
          console.warn('AudioRecorder: MediaRecorder initialization with requested config failed, trying browser default config...', mrError);
          try {
            const mediaRecorder = new MediaRecorder(stream);
            mediaRecorderRef.current = mediaRecorder;
            mimeTypeRef.current = mediaRecorder.mimeType || 'audio/webm';
            console.log(`AudioRecorder: Secondary - Initialized on browser default mimeType: ${mimeTypeRef.current}`);

            audioChunksRef.current = [];
            mediaRecorder.ondataavailable = (event) => {
              if (event.data.size > 0) {
                audioChunksRef.current.push(event.data);
              }
            };
            mediaRecorder.start(1000);
            setIsRecording(true);
            return;
          } catch (defaultMrError) {
            console.error('AudioRecorder: Standard MediaRecorder failed completely on this device.', defaultMrError);
          }
        }
      }

      // 2. Web Audio API WAV Recorder Fallback
      console.log('AudioRecorder: Falling back to Web Audio API WAV recorder...');
      try {
        isFallbackRef.current = true;
        const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
        if (!AudioCtx) {
          throw new Error('AudioContext and WebKitAudioContext are not supported on this browser.');
        }
        
        const audioContext = new AudioCtx();
        audioContextRef.current = audioContext;

        const inputNode = audioContext.createMediaStreamSource(stream);
        inputNodeRef.current = inputNode;

        const processorNode = audioContext.createScriptProcessor(4096, 1, 1);
        processorNodeRef.current = processorNode;

        processorNode.onaudioprocess = (e) => {
          const channelData = e.inputBuffer.getChannelData(0);
          wavSamplesRef.current.push(new Float32Array(channelData));
        };

        inputNode.connect(processorNode);
        processorNode.connect(audioContext.destination);

        console.log('AudioRecorder: Web Audio API WAV fallback recorder started successfully.');
        setIsRecording(true);
      } catch (wavErr) {
        console.error('AudioRecorder: Web Audio WAV fallback recording failed completely:', wavErr);
        throw wavErr;
      }
    } catch (err) {
      console.error('AudioRecorder: Failed to start recording completely', err);
      setIsRecording(false);
    }
  }, [providedStream]);

  const stopRecording = useCallback((): Promise<{ base64: string, mimeType: string } | null> => {
    console.log('AudioRecorder: stopRecording called');
    return new Promise((resolve) => {
      // Release Web Audio Fallback structures
      if (isFallbackRef.current) {
        console.log('AudioRecorder: Stopping Web Audio API fallback recorder.');
        try {
          if (processorNodeRef.current) {
            processorNodeRef.current.disconnect();
            processorNodeRef.current.onaudioprocess = null;
            processorNodeRef.current = null;
          }
          if (inputNodeRef.current) {
            inputNodeRef.current.disconnect();
            inputNodeRef.current = null;
          }
          const finalSampleRate = audioContextRef.current ? audioContextRef.current.sampleRate : 44100;
          if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
            audioContextRef.current.close();
            audioContextRef.current = null;
          }

          const chunks = wavSamplesRef.current;
          console.log(`AudioRecorder: Stopping WAV recorder. Assembling total chunk records: ${chunks.length}`);
          if (chunks.length === 0) {
            console.warn('AudioRecorder: Fallback WAV recorder returned 0 chunks.');
            resolve(null);
            setIsRecording(false);
            return;
          }

          // Merge all float chunks
          let totalLength = 0;
          for (const chunk of chunks) {
            totalLength += chunk.length;
          }
          const mergedSamples = new Float32Array(totalLength);
          let offset = 0;
          for (const chunk of chunks) {
            mergedSamples.set(chunk, offset);
            offset += chunk.length;
          }

          // Encode to 16bit mono WAV
          const wavBlob = encodeWAV(mergedSamples, finalSampleRate);
          mimeTypeRef.current = 'audio/wav';

          const reader = new FileReader();
          reader.readAsDataURL(wavBlob);
          reader.onloadend = () => {
            const base64data = reader.result as string;
            const base64 = base64data.split(',')[1];
            console.log(`AudioRecorder: Fallback WAV encoded successfully. Base64 length: ${base64.length}`);
            resolve({ base64, mimeType: 'audio/wav' });
          };
        } catch (wavStopErr) {
          console.error('AudioRecorder: Error stopping Web Audio WAV recorder:', wavStopErr);
          resolve(null);
        } finally {
          if (internalStreamRef.current) {
            console.log('AudioRecorder: Releasing internally managed microphone fallback tracks.');
            internalStreamRef.current.getTracks().forEach(track => track.stop());
            internalStreamRef.current = null;
          }
          setIsRecording(false);
        }
        return;
      }

      // Standard MediaRecorder termination
      if (!mediaRecorderRef.current || mediaRecorderRef.current.state === 'inactive') {
        console.log('AudioRecorder: MediaRecorder is already inactive or null');
        resolve(null);
        setIsRecording(false);
        return;
      }

      mediaRecorderRef.current.onstop = () => {
        console.log('AudioRecorder: MediaRecorder stopped successfully. Assembling Blob...', { 
          chunks: audioChunksRef.current.length, 
          mimeType: mimeTypeRef.current 
        });
        
        if (audioChunksRef.current.length === 0) {
           console.warn('AudioRecorder: MediaRecorder recorded 0 chunks.');
           resolve(null);
           setIsRecording(false);
           return;
        }

        const audioBlob = new Blob(audioChunksRef.current, { type: mimeTypeRef.current });
        const reader = new FileReader();
        reader.readAsDataURL(audioBlob);
        reader.onloadend = () => {
          const base64data = reader.result as string;
          const base64 = base64data.split(',')[1];
          console.log(`AudioRecorder: Blob encoded successfully. Base64 length: ${base64.length}`);
          resolve({ base64, mimeType: mimeTypeRef.current });
        };
        
        if (internalStreamRef.current) {
          console.log('AudioRecorder: Releasing internally managed microphone fallback tracks.');
          internalStreamRef.current.getTracks().forEach(track => track.stop());
          internalStreamRef.current = null;
        }
        setIsRecording(false);
      };

      try {
        console.log('AudioRecorder: Calling stop() on MediaRecorder');
        mediaRecorderRef.current.stop();
      } catch (stopErr) {
        console.error('AudioRecorder: Critical error calling stop() on MediaRecorder:', stopErr);
        resolve(null);
        setIsRecording(false);
      }
    });
  }, []);

  useEffect(() => {
    return () => {
      if (internalStreamRef.current) {
        internalStreamRef.current.getTracks().forEach(track => track.stop());
      }
      if (processorNodeRef.current) {
        processorNodeRef.current.disconnect();
        processorNodeRef.current.onaudioprocess = null;
      }
      if (inputNodeRef.current) {
        inputNodeRef.current.disconnect();
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(e => console.warn('Context close failed:', e));
      }
    };
  }, []);

  return { isRecording, startRecording, stopRecording };
}
