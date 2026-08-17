// Import the functions you need from the SDKs you need
import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getAnalytics, isSupported } from "firebase/analytics";
import { Platform } from "react-native";

// Your web app's Firebase configuration
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyClJGZJiOP5IXMj_CF3E3Ggh9k3MI2p6QU",
  authDomain: "currency-f083a.firebaseapp.com",
  projectId: "currency-f083a",
  storageBucket: "currency-f083a.firebasestorage.app",
  messagingSenderId: "780748678942",
  appId: "1:780748678942:web:b8aa50e04f9bf9935fcb0f",
  measurementId: "G-B1WRL2P91M"
};

// Initialize Firebase - check if already initialized
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firebase Authentication
let auth;
if (Platform.OS === 'web') {
  // For web, just use getAuth
  auth = getAuth(app);
} else {
  // For native platforms, use persistence with AsyncStorage
  try {
    const { initializeAuth, getReactNativePersistence } = require("firebase/auth");
    const AsyncStorage = require('@react-native-async-storage/async-storage').default;
    auth = initializeAuth(app, {
      persistence: getReactNativePersistence(AsyncStorage)
    });
  } catch (error) {
    // If already initialized, just get the existing instance
    auth = getAuth(app);
  }
}

export { auth };

// Initialize Cloud Firestore and get a reference to the service
export const db = getFirestore(app);

// Test Firestore connection
console.log('🔥 Firebase initialized');
console.log('📦 Firestore initialized:', db ? 'YES' : 'NO');
console.log('🔑 Project ID:', firebaseConfig.projectId);

// Initialize Analytics only if supported (prevents warnings)
let analytics = null;
isSupported().then((supported) => {
  if (supported) {
    analytics = getAnalytics(app);
  }
});

export default app;