// firebase/firebase-config.js
// Replace the placeholder values with your Firebase project's config values.
// Firebase SDK (compat) is used for easier integration in small apps.

const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT.appspot.com",
  messagingSenderId: "YOUR_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};

// Initialize Firebase (compat)
if (!window.firebase || !firebase.apps || firebase.apps.length === 0) {
  // Ensure firebase scripts are loaded before this file in HTML where necessary
  try {
    firebase.initializeApp(firebaseConfig);
    console.log("Firebase initialized");
  } catch (err) {
    console.error("Firebase init error:", err);
  }
}

// Shortcuts
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

// Export for non-module environment
window.__FB = { firebase, auth, db, storage };