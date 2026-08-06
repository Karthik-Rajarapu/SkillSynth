import { initializeApp } from "firebase/app";
import { getAnalytics, isSupported } from "firebase/analytics";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword } from "firebase/auth";
import { initializeFirestore, getFirestore, collection, addDoc, serverTimestamp, query, orderBy, getDocs, where, updateDoc, doc, setDoc, getDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyAv1U2srhI9MWICv_lVuq4W4EI23oW3MEg",
  authDomain: "skilsynth.firebaseapp.com",
  projectId: "skilsynth",
  storageBucket: "skilsynth.firebasestorage.app",
  messagingSenderId: "52052907400",
  appId: "1:52052907400:web:7baae0fbded92f0be0163d",
  measurementId: "G-LB7P7MKDTW"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = initializeFirestore(app, { experimentalForceLongPolling: true });
const googleProvider = new GoogleAuthProvider();

// Initialize Analytics conditionally to avoid issues during SSR or restricted environments
let analytics;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
}).catch((err) => {
  console.warn("Analytics not supported", err);
});

export { app, analytics, auth, db, googleProvider, signInWithPopup, signOut, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, collection, addDoc, serverTimestamp, query, orderBy, getDocs, where, updateDoc, doc, setDoc, getDoc };
