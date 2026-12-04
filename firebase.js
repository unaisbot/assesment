// Replace the placeholder values below with the Firebase web app configuration
// from Firebase Console > Project settings > Your apps.
// This web config is not a service-account private key.
export const firebaseConfig = {
 // Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
// TODO: Add SDKs for Firebase products that you want to use
// https://firebase.google.com/docs/web/setup#available-libraries

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAOC3Iv5WcSu7PZFC1qBIgpN1M29dQcbNo",
  authDomain: "tbarc-assessment.firebaseapp.com",
  projectId: "tbarc-assessment",
  storageBucket: "tbarc-assessment.firebasestorage.app",
  messagingSenderId: "566377617235",
  appId: "1:566377617235:web:ff06d5c1805c36ba9273a6"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
