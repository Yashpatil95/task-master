// ============================================
// AUTHENTICATION LOGIC
// ============================================

// Get Firebase services from global scope (already initialized in firebase-config.js)
// No need to redeclare - just use window.firebaseAuth, window.firebaseDB, window.firebase

// DOM Elements
const loginForm = document.getElementById('login-form');
const signupForm = document.getElementById('signup-form');
const tabBtns = document.querySelectorAll('.tab-btn');
const googleLoginBtn = document.getElementById('google-login');
const forgotPasswordLink = document.getElementById('forgot-password');

// ============================================
// UTILITY FUNCTIONS
// ============================================

// Show notification
function showNotification(message, type = 'info') {
  const container = document.getElementById('notification-container');
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  
  const icon = {
    success: '✓',
    error: '✕',
    warning: '⚠',
    info: 'ℹ'
  }[type] || 'ℹ';
  
  notification.innerHTML = `
    <span class="notification-icon">${icon}</span>
    <span>${message}</span>
  `;
  
  container.appendChild(notification);
  
  // Trigger animation
  setTimeout(() => notification.classList.add('show'), 10);
  
  // Remove after 4 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => notification.remove(), 300);
  }, 4000);
}

// Show loading state on button
function setButtonLoading(button, loading) {
  if (loading) {
    button.classList.add('loading');
    button.disabled = true;
  } else {
    button.classList.remove('loading');
    button.disabled = false;
  }
}

// Validate email format
function isValidEmail(email) {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Validate password strength
function isValidPassword(password) {
  return password.length >= 6;
}

// ============================================
// TAB SWITCHING
// ============================================

tabBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    const tab = btn.dataset.tab;
    
    // Update active tab
    tabBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    
    // Show/hide forms
    if (tab === 'login') {
      loginForm.classList.remove('hidden');
      signupForm.classList.add('hidden');
    } else {
      loginForm.classList.add('hidden');
      signupForm.classList.remove('hidden');
    }
  });
});

// ============================================
// AUTHENTICATION STATE OBSERVER
// ============================================

window.firebaseAuth.onAuthStateChanged(async (user) => {
  if (user) {
    console.log('User logged in:', user.email);
    
    // Initialize user data in Firestore
    await initializeUserData(user);
    
    // Redirect to home page
    window.location.href = 'index.html';
  } else {
    console.log('No user logged in');
  }
});

// ============================================
// INITIALIZE USER DATA
// ============================================

async function initializeUserData(user) {
  try {
    const userRef = window.firebaseDB.collection('users').doc(user.uid);
    const userDoc = await userRef.get();
    
    // Get display name safely
    const displayName = user.displayName || user.email?.split('@')[0] || 'User';
    
    if (!userDoc.exists) {
      // Create new user profile
      await userRef.set({
        displayName: displayName,
        email: user.email || '',
        photoURL: user.photoURL || null,
        createdAt: window.firebase.firestore.FieldValue.serverTimestamp(),
        lastLogin: window.firebase.firestore.FieldValue.serverTimestamp(),
        preferences: {
          darkMode: false,
          defaultCategory: 'Personal'
        }
      });
      console.log('✅ User profile created');
    } else {
      // Update last login and display name if changed
      await userRef.update({
        displayName: displayName,
        lastLogin: window.firebase.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ User profile updated');
    }

// ============================================
// LOGIN HANDLER
// ============================================

loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value.trim();
  const password = document.getElementById('login-password').value;
  const loginBtn = document.getElementById('login-btn');
  
  // Validation
  if (!isValidEmail(email)) {
    showNotification('Please enter a valid email address', 'error');
    document.getElementById('login-email').classList.add('shake');
    setTimeout(() => document.getElementById('login-email').classList.remove('shake'), 500);
    return;
  }
  
  if (!password) {
    showNotification('Please enter your password', 'error');
    return;
  }
  
  // Show loading state
  setButtonLoading(loginBtn, true);
  
  try {
    // Sign in with Firebase
    await window.firebaseAuth.signInWithEmailAndPassword(email, password);
    
    // Success notification
    showNotification('Login successful! Redirecting...', 'success');
    
    // Note: Redirect happens in onAuthStateChanged
  } catch (error) {
    console.error('Login error:', error);
    
    // Handle specific errors
    let errorMessage = 'Login failed. Please try again.';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email address.';
        break;
      case 'auth/wrong-password':
        errorMessage = 'Incorrect password. Please try again.';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address format.';
        break;
      case 'auth/user-disabled':
        errorMessage = 'This account has been disabled.';
        break;
      case 'auth/too-many-requests':
        errorMessage = 'Too many failed attempts. Please try again later.';
        break;
      default:
        errorMessage = error.message;
    }
    
    showNotification(errorMessage, 'error');
    setButtonLoading(loginBtn, false);
    
    // Shake animation
    loginForm.classList.add('shake');
    setTimeout(() => loginForm.classList.remove('shake'), 500);
  }
});

// ============================================
// SIGNUP HANDLER
// ============================================

signupForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  
  const name = document.getElementById('signup-name').value.trim();
  const email = document.getElementById('signup-email').value.trim();
  const password = document.getElementById('signup-password').value;
  const confirmPassword = document.getElementById('signup-confirm-password').value;
  const signupBtn = document.getElementById('signup-btn');
  
  // Validation
  if (!name) {
    showNotification('Please enter your full name', 'error');
    return;
  }
  
  if (!isValidEmail(email)) {
    showNotification('Please enter a valid email address', 'error');
    document.getElementById('signup-email').classList.add('shake');
    setTimeout(() => document.getElementById('signup-email').classList.remove('shake'), 500);
    return;
  }
  
  if (!isValidPassword(password)) {
    showNotification('Password must be at least 6 characters long', 'error');
    return;
  }
  
  if (password !== confirmPassword) {
    showNotification('Passwords do not match', 'error');
    document.getElementById('signup-confirm-password').classList.add('shake');
    setTimeout(() => document.getElementById('signup-confirm-password').classList.remove('shake'), 500);
    return;
  }
  
  // Show loading state
  setButtonLoading(signupBtn, true);
  
  try {
    // Create user account
    const userCredential = await window.firebaseAuth.createUserWithEmailAndPassword(email, password);
    
    // Update profile with display name
    await userCredential.user.updateProfile({
      displayName: name
    });
    
    // Success notification
    showNotification('Account created successfully! Welcome!', 'success');
    
    // Note: Redirect happens in onAuthStateChanged
  } catch (error) {
    console.error('Signup error:', error);
    
    // Handle specific errors
    let errorMessage = 'Signup failed. Please try again.';
    
    switch (error.code) {
      case 'auth/email-already-in-use':
        errorMessage = 'An account with this email already exists.';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address format.';
        break;
      case 'auth/weak-password':
        errorMessage = 'Password is too weak. Please use a stronger password.';
        break;
      case 'auth/operation-not-allowed':
        errorMessage = 'Email/password accounts are not enabled.';
        break;
      default:
        errorMessage = error.message;
    }
    
    showNotification(errorMessage, 'error');
    setButtonLoading(signupBtn, false);
    
    // Shake animation
    signupForm.classList.add('shake');
    setTimeout(() => signupForm.classList.remove('shake'), 500);
  }
});

// ============================================
// GOOGLE SIGN-IN HANDLER
// ============================================

googleLoginBtn.addEventListener('click', async () => {
  const provider = new window.firebase.auth.GoogleAuthProvider();
  
  // Show loading state
  googleLoginBtn.disabled = true;
  googleLoginBtn.style.opacity = '0.6';
  
  try {
    // Sign in with Google popup
    await window.firebaseAuth.signInWithPopup(provider);
    
    // Success notification
    showNotification('Signed in with Google successfully!', 'success');
    
    // Note: Redirect happens in onAuthStateChanged
  } catch (error) {
    console.error('Google sign-in error:', error);
    
    // Handle specific errors
    let errorMessage = 'Google sign-in failed. Please try again.';
    
    switch (error.code) {
      case 'auth/popup-closed-by-user':
        errorMessage = 'Sign-in popup was closed. Please try again.';
        break;
      case 'auth/popup-blocked':
        errorMessage = 'Sign-in popup was blocked. Please allow popups and try again.';
        break;
      case 'auth/cancelled-popup-request':
        errorMessage = 'Sign-in was cancelled.';
        break;
      case 'auth/account-exists-with-different-credential':
        errorMessage = 'An account already exists with this email using a different sign-in method.';
        break;
      default:
        errorMessage = error.message;
    }
    
    showNotification(errorMessage, 'error');
    
    // Reset button state
    googleLoginBtn.disabled = false;
    googleLoginBtn.style.opacity = '1';
  }
});

// ============================================
// FORGOT PASSWORD HANDLER
// ============================================

forgotPasswordLink.addEventListener('click', async (e) => {
  e.preventDefault();
  
  const email = document.getElementById('login-email').value.trim();
  
  if (!email) {
    showNotification('Please enter your email address first', 'warning');
    document.getElementById('login-email').focus();
    return;
  }
  
  if (!isValidEmail(email)) {
    showNotification('Please enter a valid email address', 'error');
    return;
  }
  
  try {
    await window.firebaseAuth.sendPasswordResetEmail(email);
    showNotification('Password reset email sent! Check your inbox.', 'success');
  } catch (error) {
    console.error('Password reset error:', error);
    
    let errorMessage = 'Failed to send password reset email.';
    
    switch (error.code) {
      case 'auth/user-not-found':
        errorMessage = 'No account found with this email address.';
        break;
      case 'auth/invalid-email':
        errorMessage = 'Invalid email address format.';
        break;
      default:
        errorMessage = error.message;
    }
    
    showNotification(errorMessage, 'error');
  }
});

// ============================================
// FORM ENHANCEMENTS
// ============================================

// Real-time email validation
document.getElementById('login-email').addEventListener('blur', function() {
  if (this.value && !isValidEmail(this.value)) {
    this.classList.add('error');
  } else {
    this.classList.remove('error');
  }
});

document.getElementById('signup-email').addEventListener('blur', function() {
  if (this.value && !isValidEmail(this.value)) {
    this.classList.add('error');
  } else {
    this.classList.remove('error');
  }
});

// Real-time password validation
document.getElementById('signup-password').addEventListener('input', function() {
  if (this.value && !isValidPassword(this.value)) {
    this.classList.add('error');
  } else {
    this.classList.remove('error');
    this.classList.add('success');
  }
});

// Confirm password validation
document.getElementById('signup-confirm-password').addEventListener('input', function() {
  const password = document.getElementById('signup-password').value;
  if (this.value && this.value !== password) {
    this.classList.add('error');
  } else if (this.value === password && password) {
    this.classList.remove('error');
    this.classList.add('success');
  } else {
    this.classList.remove('error', 'success');
  }
});

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

document.addEventListener('keydown', (e) => {
  // Alt + L = Switch to Login
  if (e.altKey && e.key === 'l') {
    e.preventDefault();
    document.querySelector('[data-tab="login"]').click();
  }
  
  // Alt + S = Switch to Signup
  if (e.altKey && e.key === 's') {
    e.preventDefault();
    document.querySelector('[data-tab="signup"]').click();
  }
});

// ============================================
// INITIALIZATION
// ============================================

console.log('🔐 Authentication page loaded');
console.log('📧 Email/Password authentication enabled');
console.log('🔑 Google authentication enabled');
