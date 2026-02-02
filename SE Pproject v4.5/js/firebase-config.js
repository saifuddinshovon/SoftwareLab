// js/firebase-config.js
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyCAlyMuZiSxFXkWMUVKuAustL7cvp9t_5I",
  authDomain: "bizbuilder-825e5.firebaseapp.com",
  projectId: "bizbuilder-825e5",
  storageBucket: "bizbuilder-825e5.firebasestorage.app",
  messagingSenderId: "122618607984",
  appId: "1:122618607984:web:ad56c483f9a38a01d937b5",
  measurementId: "G-9333RWK4BG"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Export services
export const db = getFirestore(app);
export const auth = getAuth(app);

