import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { Clock, Mic, Video, Loader2 } from 'lucide-react';
import { CandidateContext, JamReport, Phase } from '../types';
import { evaluateJam } from '../services/gemini';
import { useAudioRecorder } from '../hooks/useAudioRecorder';

interface JamRoomProps {
  context: CandidateContext;
  jamTopic: { topic: string; framingHint: string };
  onComplete: (report: JamReport) => void;
  videoRef?: React.RefObject<HTMLVideoElement | null>;
}

export function JamRoom({ context, jamTopic, onComplete }: JamRoomProps) {
  const [prepTimeLeft, setPrepTimeLeft] = useState(30);
  const [speakTimeLeft, setSpeakTimeLeft] = useState(60);
  const [isPrepPhase, setIsPrepPhase] = useState(true);
  const [isEvaluating, setIsEvaluating] = useState(false);
  
  const { isRecording, startRecording, stopRecording } = useAudioRecorder();
  const framesRef = useRef<string[]>([]);
  const localVideoRef = useRef<HTMLVideoElement | null>(null);

  // Initialize webcam for frame capture
  useEffect(() => {
    let stream: MediaStream | null = null;
    const initCamera = async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        if (localVideoRef.current) {
          localVideoRef.current.srcObject = stream;
        }
      } catch (err) {
        console.warn("Could not access camera for JAM:", err);
      }
    };
    initCamera();

    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, []);

  useEffect(() => {
    let timer: NodeJS.Timeout;
    if (isPrepPhase) {
      if (prepTimeLeft > 0) {
        timer = setTimeout(() => setPrepTimeLeft(prepTimeLeft - 1), 1000);
      } else {
        startSpeakingPhase();
      }
    } else if (!isEvaluating) {
      if (speakTimeLeft > 0) {
        timer = setTimeout(() => {
          setSpeakTimeLeft(speakTimeLeft - 1);
          captureFrame();
        }, 1000);
      } else {
        finishSpeaking();
      }
    }
    return () => clearTimeout(timer);
  }, [prepTimeLeft, speakTimeLeft, isPrepPhase, isEvaluating]);

  const captureFrame = () => {
    const vRef = localVideoRef.current;
    if (vRef && speakTimeLeft % 15 === 0) {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = vRef.videoWidth || 640;
        canvas.height = vRef.videoHeight || 480;
        const ctx = canvas.getContext('2d');
        if (ctx && canvas.width > 0 && canvas.height > 0) {
          ctx.drawImage(vRef, 0, 0, canvas.width, canvas.height);
          const dataUrl = canvas.toDataURL('image/jpeg', 0.5);
          framesRef.current.push(dataUrl);
        }
      } catch (e) {
        console.warn("Failed to capture frame", e);
      }
    }
  };

  const startSpeakingPhase = async () => {
    setIsPrepPhase(false);
    try {
      await startRecording();
    } catch (error) {
      console.error("Failed to start audio recording for JAM:", error);
    }
  };

  const finishSpeaking = async () => {
    setIsEvaluating(true);
    const audioData = await stopRecording();
    
    try {
      const report = await evaluateJam(context, jamTopic.topic, audioData || undefined, framesRef.current);
      onComplete(report);
    } catch (error) {
      console.error("JAM evaluation failed:", error);
      alert("Failed to evaluate JAM round. Please try again.");
    }
  };

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] bg-slate-50 dark:bg-slate-900 rounded-xl p-8 border border-slate-200 dark:border-slate-800 shadow-sm relative overflow-hidden">
      <video ref={localVideoRef} autoPlay playsInline muted className="hidden" />
      
      {isEvaluating ? (
        <motion.div 
          initial={{ opacity: 0 }} 
          animate={{ opacity: 1 }}
          className="flex flex-col items-center justify-center space-y-6"
        >
          <Loader2 className="w-12 h-12 text-blue-600 dark:text-blue-400 animate-spin" />
          <h2 className="text-2xl font-semibold text-slate-900 dark:text-slate-100">Analyzing your JAM Session...</h2>
          <p className="text-slate-500 dark:text-slate-400 text-center max-w-md">
            Evaluating your fluency, coherence, relevance, and presence using our multimodal DNA engine.
          </p>
        </motion.div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-3xl flex flex-col items-center space-y-8"
        >
          <div className="text-center space-y-4">
            <h3 className="text-sm font-bold tracking-widest text-blue-600 dark:text-blue-400 uppercase">
              {isPrepPhase ? "Preparation Round" : "Speaking Round"}
            </h3>
            <h1 className="text-4xl md:text-5xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
              {jamTopic.topic}
            </h1>
            <p className="text-lg text-slate-600 dark:text-slate-300 italic">
              Hint: {jamTopic.framingHint}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center p-8 bg-white dark:bg-slate-800 rounded-full shadow-lg border-4 border-slate-100 dark:border-slate-700 w-48 h-48 relative">
            <Clock className={`absolute top-6 w-6 h-6 ${isPrepPhase ? 'text-amber-500' : 'text-red-500'}`} />
            <span className={`text-6xl font-black ${isPrepPhase ? 'text-slate-800 dark:text-slate-100' : 'text-red-600 dark:text-red-400'}`}>
              {isPrepPhase ? prepTimeLeft : speakTimeLeft}
            </span>
            <span className="text-sm font-medium text-slate-500 mt-2 uppercase tracking-wide">Seconds Left</span>
          </div>

          {isPrepPhase ? (
            <button
              onClick={startSpeakingPhase}
              className="px-8 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-full font-semibold transition-all shadow-md hover:shadow-lg active:scale-95"
            >
              Skip Prep & Start Speaking
            </button>
          ) : (
            <div className="flex items-center space-x-3 text-red-500 font-semibold bg-red-50 dark:bg-red-500/10 px-6 py-3 rounded-full">
              <Mic className="w-5 h-5 animate-pulse" />
              <span>Recording live... speak clearly!</span>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
