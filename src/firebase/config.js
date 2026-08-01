import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// const firebaseConfig = {
 
//   apiKey: "AIzaSyBow6Bp6yMgWHedhwmlD4v-uRJJKmZYQYg",
//   authDomain: "eventsync-a02cf.firebaseapp.com",
//   projectId: "eventsync-a02cf",
//   storageBucket: "eventsync-a02cf.firebasestorage.app",
//   messagingSenderId: "850897023498",
//   appId: "1:850897023498:web:c42429b3278f4f611325f3",
//   measurementId: "G-0LSKZ0HD1H"
// };
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
  apiKey: "AIzaSyBow6Bp6yMgWHedhwmlD4v-uRJJKmZYQYg",
  authDomain: "eventsync-a02cf.firebaseapp.com",
  projectId: "eventsync-a02cf",
  storageBucket: "eventsync-a02cf.firebasestorage.app",
  messagingSenderId: "850897023498",
  appId: "1:850897023498:web:c42429b3278f4f611325f3",
  measurementId: "G-0LSKZ0HD1H"
};

const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

export const COLLECTIONS = {
  USERS: "ID = the UID from Auth",
};

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
