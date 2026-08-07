import { initializeApp } from "firebase/app";
import { initializeFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAv1U2srhI9MWICv_lVuq4W4EI23oW3MEg",
  authDomain: "skilsynth.firebaseapp.com",
  projectId: "skilsynth",
  storageBucket: "skilsynth.firebasestorage.app",
  messagingSenderId: "52052907400",
  appId: "1:52052907400:web:7baae0fbded92f0be0163d",
  measurementId: "G-LB7P7MKDTW"
};

const app = initializeApp(firebaseConfig);
const db = initializeFirestore(app, { experimentalForceLongPolling: true });

export { app, db };
