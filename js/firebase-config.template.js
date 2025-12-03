// ============================================
// FIREBASE CONFIGURATION TEMPLATE
// ============================================

// INSTRUCTIONS:
// 1. Copy this file and rename it to 'firebase-config.js'
// 2. Replace the placeholder values with your actual Firebase credentials
// 3. Get your credentials from: https://console.firebase.google.com/
//    - Go to Project Settings > General > Your apps > Web app
// 4. NEVER commit the actual firebase-config.js file to version control

// Firebase configuration for To-Do List App
const firebaseConfig = {
  apiKey: "YOUR_API_KEY_HERE",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.firebasestorage.app",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID",
  measurementId: "YOUR_MEASUREMENT_ID"
};

// Initialize Firebase
try {
  firebase.initializeApp(firebaseConfig);
  console.log('✅ Firebase initialized successfully');
} catch (error) {
  console.error('❌ Firebase initialization error:', error);
}

// Initialize Firebase services
const auth = firebase.auth();

// Initialize Firestore with explicit settings
const db = firebase.firestore();

// Configure Firestore settings BEFORE any operations
db.settings({
  cacheSizeBytes: firebase.firestore.CACHE_SIZE_UNLIMITED,
  ignoreUndefinedProperties: true
});

// Export services for use in other files
window.firebaseAuth = auth;
window.firebaseDB = db;
window.firebase = firebase;

// Wait for Firestore to be ready before proceeding
let firestoreReady = false;

// Simple connection test with retry
async function waitForFirestore() {
  const maxRetries = 5;
  let retries = 0;
  
  while (retries < maxRetries && !firestoreReady) {
    try {
      // Try a simple operation
      await db.collection('_connection_test').doc('test').set({ 
        timestamp: firebase.firestore.FieldValue.serverTimestamp(),
        test: true
      });
      firestoreReady = true;
      console.log('✅ Firestore connection successful');
      
      // Now enable offline persistence
      try {
        await db.enablePersistence({ synchronizeTabs: true });
        console.log('✅ Offline persistence enabled');
      } catch (err) {
        if (err.code === 'failed-precondition') {
          console.warn('⚠️ Multiple tabs open, persistence can only be enabled in one tab at a time.');
        } else if (err.code === 'unimplemented') {
          console.warn('⚠️ The current browser does not support offline persistence');
        }
      }
      
      return true;
    } catch (error) {
      retries++;
      console.log(`⏳ Waiting for Firestore connection... (attempt ${retries}/${maxRetries})`);
      
      if (retries >= maxRetries) {
        console.error('❌ Firestore connection failed after multiple attempts');
        console.error('Error:', error.message);
        // Continue anyway - offline mode will work
        return false;
      }
      
      // Wait before retry (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, 1000 * retries));
    }
  }
}

// Start connection attempt
waitForFirestore();

// Export ready check function
window.isFirestoreReady = () => firestoreReady;
