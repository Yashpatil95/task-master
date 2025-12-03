# 🔥 Firebase Setup Guide

This guide will help you set up Firebase for the Task Master application.

## Prerequisites

- A Google account
- Basic understanding of Firebase console

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or select an existing project
3. Enter project name (e.g., "task-master")
4. Follow the setup wizard (Google Analytics is optional)

## Step 2: Register Your Web App

1. In your Firebase project, click the **Web icon** (`</>`) to add a web app
2. Enter an app nickname (e.g., "Task Master Web")
3. **Do NOT** check "Set up Firebase Hosting" (unless you want to use it)
4. Click "Register app"
5. Copy the Firebase configuration object

## Step 3: Configure Firebase in Your Project

1. **Copy the template file:**
   ```bash
   cp js/firebase-config.template.js js/firebase-config.js
   ```

2. **Open `js/firebase-config.js`** and replace the placeholder values with your actual Firebase credentials:

   ```javascript
   const firebaseConfig = {
     apiKey: "YOUR_ACTUAL_API_KEY",
     authDomain: "your-project-id.firebaseapp.com",
     projectId: "your-project-id",
     storageBucket: "your-project-id.firebasestorage.app",
     messagingSenderId: "123456789012",
     appId: "1:123456789012:web:abcdef123456",
     measurementId: "G-XXXXXXXXXX"
   };
   ```

3. **Save the file** - This file is already in `.gitignore` and will NOT be committed to Git

## Step 4: Enable Authentication

1. In Firebase Console, go to **Authentication** → **Sign-in method**
2. Enable **Email/Password** authentication
3. Click "Save"

## Step 5: Set Up Firestore Database

1. In Firebase Console, go to **Firestore Database**
2. Click "Create database"
3. Choose **Start in production mode** (we'll add rules next)
4. Select a location (e.g., `asia-south1` or closest to your users)
5. Click "Enable"

## Step 6: Configure Firestore Security Rules

1. In Firestore Database, go to the **Rules** tab
2. Replace the default rules with the contents of `firestore.rules` from this project:

   ```javascript
   rules_version = '2';
   service cloud.firestore {
     match /databases/{database}/documents {
       // Users collection - users can only read/write their own data
       match /users/{userId} {
         allow read, write: if request.auth != null && request.auth.uid == userId;
       }
       
       // Tasks collection - users can only access their own tasks
       match /tasks/{taskId} {
         allow read, write: if request.auth != null && 
                              resource.data.userId == request.auth.uid;
         allow create: if request.auth != null && 
                         request.resource.data.userId == request.auth.uid;
       }
       
       // Connection test collection (for testing purposes)
       match /_connection_test/{document=**} {
         allow read, write: if true;
       }
     }
   }
   ```

3. Click "Publish"

## Step 7: Set Up Firestore Indexes (Optional)

If you need composite indexes for complex queries:

1. Go to **Firestore Database** → **Indexes** tab
2. You can add indexes manually or wait for Firebase to suggest them when you run queries
3. The `firestore.indexes.json` file in this project can be deployed using Firebase CLI

## Step 8: Test Your Setup

1. Open `index.html` in your browser
2. Open the browser console (F12)
3. You should see:
   - ✅ Firebase initialized successfully
   - ✅ Firestore connection successful
   - ✅ Offline persistence enabled

4. Try creating an account and adding a task

## Troubleshooting

### "Firebase initialization error"
- Check that all credentials in `firebase-config.js` are correct
- Ensure you copied the entire configuration object

### "Permission denied" errors
- Verify Firestore security rules are set up correctly
- Make sure you're signed in (authentication is required)

### "Firestore connection failed"
- Check your internet connection
- Verify the Firestore database is created and enabled
- Check browser console for specific error messages

### "Offline persistence failed"
- This is normal if multiple tabs are open
- Close other tabs and refresh

## Security Best Practices

1. **NEVER commit `js/firebase-config.js` to Git** - It's already in `.gitignore`
2. **Use Firebase Security Rules** - Already configured in `firestore.rules`
3. **Enable App Check** (optional) - For additional security against abuse
4. **Monitor Usage** - Check Firebase Console regularly for unusual activity
5. **Set up Budget Alerts** - In Google Cloud Console to avoid unexpected charges

## Firebase CLI (Optional)

For advanced features like hosting and functions:

1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```

2. Login to Firebase:
   ```bash
   firebase login
   ```

3. Initialize Firebase in your project:
   ```bash
   firebase init
   ```

4. Deploy security rules:
   ```bash
   firebase deploy --only firestore:rules
   ```

## Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firestore Security Rules](https://firebase.google.com/docs/firestore/security/get-started)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Firebase Pricing](https://firebase.google.com/pricing)

## Support

If you encounter issues:
1. Check the browser console for error messages
2. Review Firebase Console for any alerts
3. Verify all setup steps were completed
4. Check that your Firebase project has the necessary APIs enabled

---

**Important:** Keep your Firebase credentials secure and never share them publicly!
