// ============================================
// SHARED UTILITIES FOR MULTI-PAGE TO-DO APP
// ============================================

// ============================================
// AUTHENTICATION & USER MANAGEMENT
// ============================================

let currentUser = null;

// Check authentication status and protect pages
function initAuth() {
  const auth = window.firebaseAuth;
  if (!auth) {
    console.error('Firebase Auth not initialized');
    return;
  }

  auth.onAuthStateChanged((user) => {
    currentUser = user;
    
    if (user) {
      // User is signed in
      console.log('✅ User authenticated:', user.email);
      showUserProfile(user);
      
      // Create/update user profile in Firestore
      createUserProfile(user);
    } else {
      // User is signed out
      console.log('❌ User not authenticated');
      hideUserProfile();
      
      // Check if current page should be protected
      const currentPage = window.location.pathname.split('/').pop() || 'index.html';
      const publicPages = ['auth.html', 'about.html'];
      
      if (!publicPages.includes(currentPage)) {
        // Redirect to auth page
        console.log('🔒 Redirecting to authentication page...');
        window.location.href = 'auth.html';
      }
    }
  });
}

// Get current authenticated user
function getCurrentUser() {
  return currentUser;
}

// Create or update user profile in Firestore
async function createUserProfile(user) {
  const db = window.firebaseDB;
  if (!db) return;

  try {
    const userRef = db.collection('users').doc(user.uid);
    const userDoc = await userRef.get();

    if (!userDoc.exists) {
      // Create new user profile
      await userRef.set({
        displayName: user.displayName || user.email.split('@')[0],
        email: user.email,
        photoURL: user.photoURL || null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
        preferences: {
          darkMode: localStorage.getItem('darkMode') === 'true',
          defaultSort: 'created'
        }
      });
      console.log('✅ User profile created');
    } else {
      // Update last login
      await userRef.update({
        lastLogin: firebase.firestore.FieldValue.serverTimestamp()
      });
      console.log('✅ User profile updated');
    }
  } catch (error) {
    console.error('❌ Error creating/updating user profile:', error);
  }
}

// Show user profile in navigation
function showUserProfile(user) {
  const userProfile = document.getElementById('user-profile');
  if (!userProfile) return;

  const displayName = user.displayName || user.email.split('@')[0];
  const email = user.email;
  const initials = getInitials(displayName);

  // Update user avatar
  const userAvatar = document.getElementById('user-avatar');
  if (userAvatar) {
    userAvatar.textContent = initials;
    userAvatar.title = displayName;
  }

  // Update user name
  const userName = document.getElementById('user-name');
  if (userName) {
    userName.textContent = displayName;
  }

  // Update user email
  const userEmail = document.getElementById('user-email');
  if (userEmail) {
    userEmail.textContent = email;
  }

  // Show the profile
  userProfile.style.display = 'flex';

  // Setup logout button
  const logoutBtn = document.getElementById('logout-btn');
  if (logoutBtn) {
    logoutBtn.onclick = logout;
  }

  // Setup dropdown toggle
  const userAvatarBtn = document.getElementById('user-avatar');
  const userDropdown = document.getElementById('user-dropdown');
  
  if (userAvatarBtn && userDropdown) {
    userAvatarBtn.onclick = (e) => {
      e.stopPropagation();
      userDropdown.classList.toggle('show');
    };

    // Close dropdown when clicking outside
    document.addEventListener('click', (e) => {
      if (!userProfile.contains(e.target)) {
        userDropdown.classList.remove('show');
      }
    });
  }
}

// Hide user profile
function hideUserProfile() {
  const userProfile = document.getElementById('user-profile');
  if (userProfile) {
    userProfile.style.display = 'none';
  }
}

// Get user initials for avatar
function getInitials(name) {
  if (!name) return '?';
  const parts = name.trim().split(' ');
  if (parts.length >= 2) {
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return name.substring(0, 2).toUpperCase();
}

// Logout function
async function logout() {
  const auth = window.firebaseAuth;
  if (!auth) return;

  try {
    await auth.signOut();
    showNotification('Logged out successfully', 'success');
    // Redirect will happen automatically via onAuthStateChanged
  } catch (error) {
    console.error('❌ Logout error:', error);
    showNotification('Logout failed: ' + error.message, 'error');
  }
}


// ============================================
// FIRESTORE DATABASE OPERATIONS
// ============================================

// Get user's tasks collection reference
function getTasksRef() {
  if (!currentUser) {
    console.warn('⚠️ No user authenticated');
    return null;
  }
  const db = window.firebaseDB;
  if (!db) {
    console.error('❌ Firestore not initialized');
    return null;
  }
  return db.collection('users').doc(currentUser.uid).collection('tasks');
}

// Get all tasks from Firestore
async function getTasksFromFirestore() {
  try {
    const tasksRef = getTasksRef();
    if (!tasksRef) return [];
    
    const snapshot = await tasksRef.orderBy('createdAt', 'desc').get();
    const tasks = snapshot.docs.map(doc => {
      const data = doc.data();
      return {
        id: doc.id,
        ...data,
        // Convert Firestore timestamps to ISO strings
        createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
        updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt
      };
    });
    
    console.log(`✅ Loaded ${tasks.length} tasks from Firestore`);
    return tasks;
  } catch (error) {
    console.error('❌ Error getting tasks from Firestore:', error);
    showNotification('Error loading tasks from cloud', 'error');
    return [];
  }
}

// Add task to Firestore
async function addTaskToFirestore(taskData) {
  try {
    const tasksRef = getTasksRef();
    if (!tasksRef) throw new Error('User not authenticated');
    
    const newTask = {
      text: taskData.text,
      category: taskData.category || 'Personal',
      dueDate: taskData.dueDate || '',
      priority: taskData.priority || 'Medium',
      completed: false,
      archived: false,
      createdAt: firebase.firestore.FieldValue.serverTimestamp(),
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    };
    
    const docRef = await tasksRef.add(newTask);
    console.log('✅ Task added to Firestore:', docRef.id);
    showNotification('Task added successfully', 'success');
    
    return {
      id: docRef.id,
      ...newTask,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
  } catch (error) {
    console.error('❌ Error adding task to Firestore:', error);
    showNotification('Error adding task: ' + error.message, 'error');
    return null;
  }
}

// Update task in Firestore
async function updateTaskInFirestore(taskId, updates) {
  try {
    const tasksRef = getTasksRef();
    if (!tasksRef) throw new Error('User not authenticated');
    
    await tasksRef.doc(taskId).update({
      ...updates,
      updatedAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    
    console.log('✅ Task updated in Firestore:', taskId);
    showNotification('Task updated successfully', 'success');
    return true;
  } catch (error) {
    console.error('❌ Error updating task in Firestore:', error);
    showNotification('Error updating task: ' + error.message, 'error');
    return false;
  }
}

// Delete task from Firestore
async function deleteTaskFromFirestore(taskId) {
  try {
    const tasksRef = getTasksRef();
    if (!tasksRef) throw new Error('User not authenticated');
    
    await tasksRef.doc(taskId).delete();
    console.log('✅ Task deleted from Firestore:', taskId);
    showNotification('Task deleted successfully', 'success');
    return true;
  } catch (error) {
    console.error('❌ Error deleting task from Firestore:', error);
    showNotification('Error deleting task: ' + error.message, 'error');
    return false;
  }
}

// Real-time listener for tasks
function listenToTasks(callback) {
  const tasksRef = getTasksRef();
  if (!tasksRef) {
    console.warn('⚠️ Cannot set up listener: No user authenticated');
    return null;
  }
  
  console.log('👂 Setting up real-time listener for tasks');
  
  return tasksRef.orderBy('createdAt', 'desc').onSnapshot(
    (snapshot) => {
      const tasks = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          ...data,
          createdAt: data.createdAt?.toDate?.()?.toISOString() || data.createdAt,
          updatedAt: data.updatedAt?.toDate?.()?.toISOString() || data.updatedAt
        };
      });
      console.log(`🔄 Real-time update: ${tasks.length} tasks`);
      callback(tasks);
    },
    (error) => {
      console.error('❌ Error in real-time listener:', error);
      showNotification('Error syncing tasks', 'error');
    }
  );
}

// Migrate localStorage data to Firestore
async function migrateToFirestore() {
  try {
    const localTasks = JSON.parse(localStorage.getItem('tasks')) || [];
    
    if (localTasks.length === 0) {
      showNotification('No local tasks to migrate', 'info');
      return 0;
    }
    
    const tasksRef = getTasksRef();
    if (!tasksRef) throw new Error('User not authenticated');
    
    console.log(`🔄 Migrating ${localTasks.length} tasks to Firestore...`);
    
    const batch = window.firebaseDB.batch();
    let migratedCount = 0;
    
    for (const task of localTasks) {
      const docRef = tasksRef.doc();
      batch.set(docRef, {
        text: task.text,
        category: task.category || 'Personal',
        dueDate: task.dueDate || '',
        priority: task.priority || 'Medium',
        completed: task.completed || false,
        archived: task.archived || false,
        createdAt: task.createdAt ? new Date(task.createdAt) : new Date(),
        updatedAt: new Date()
      });
      migratedCount++;
    }
    
    await batch.commit();
    
    // Backup localStorage before clearing
    localStorage.setItem('tasks_backup', localStorage.getItem('tasks'));
    localStorage.removeItem('tasks');
    
    console.log(`✅ Successfully migrated ${migratedCount} tasks`);
    showNotification(`Successfully migrated ${migratedCount} tasks to cloud!`, 'success');
    return migratedCount;
    
  } catch (error) {
    console.error('❌ Migration error:', error);
    showNotification('Error migrating tasks: ' + error.message, 'error');
    return 0;
  }
}

// ============================================
// LOCALSTORAGE MANAGEMENT (BACKUP/FALLBACK)
// ============================================

function getTasks() {
  return JSON.parse(localStorage.getItem('tasks')) || [];
}

function saveTasks(tasks) {
  localStorage.setItem('tasks', JSON.stringify(tasks));
}

function getTaskById(id) {
  const tasks = getTasks();
  return tasks.find(task => task.id === id);
}

// ============================================
// TASK CRUD OPERATIONS
// ============================================

function addTask(taskData) {
  const tasks = getTasks();
  const newTask = {
    id: Date.now(),
    text: taskData.text,
    category: taskData.category || 'Personal',
    dueDate: taskData.dueDate || '',
    priority: taskData.priority || 'Medium',
    completed: false,
    createdAt: new Date().toISOString(),
    archived: false
  };
  tasks.push(newTask);
  saveTasks(tasks);
  saveToHistory();
  return newTask;
}

function updateTask(id, updates) {
  const tasks = getTasks();
  const taskIndex = tasks.findIndex(t => t.id === id);
  if (taskIndex > -1) {
    tasks[taskIndex] = { ...tasks[taskIndex], ...updates };
    saveTasks(tasks);
    saveToHistory();
    return tasks[taskIndex];
  }
  return null;
}

function deleteTask(id) {
  const tasks = getTasks();
  const filteredTasks = tasks.filter(t => t.id !== id);
  saveTasks(filteredTasks);
  saveToHistory();
  return true;
}

function toggleTaskCompletion(id) {
  const tasks = getTasks();
  const task = tasks.find(t => t.id === id);
  if (task) {
    task.completed = !task.completed;
    saveTasks(tasks);
    saveToHistory();
    return task;
  }
  return null;
}

function duplicateTask(id) {
  const task = getTaskById(id);
  if (task) {
    const newTask = {
      ...task,
      id: Date.now(),
      text: task.text + ' (Copy)',
      completed: false,
      createdAt: new Date().toISOString()
    };
    const tasks = getTasks();
    tasks.push(newTask);
    saveTasks(tasks);
    saveToHistory();
    return newTask;
  }
  return null;
}

function archiveTask(id) {
  return updateTask(id, { archived: true, completed: true });
}

function restoreTask(id) {
  return updateTask(id, { archived: false });
}

// ============================================
// STATISTICS CALCULATIONS
// ============================================

function getStatistics() {
  const tasks = getTasks();
  const activeTasks = tasks.filter(t => !t.completed && !t.archived);
  const completedTasks = tasks.filter(t => t.completed && !t.archived);
  const archivedTasks = tasks.filter(t => t.archived);
  const overdueTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.dueDate && new Date(t.dueDate) < new Date()
  );
  const highPriorityTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.priority === 'High'
  );

  return {
    total: tasks.filter(t => !t.archived).length,
    active: activeTasks.length,
    completed: completedTasks.length,
    archived: archivedTasks.length,
    overdue: overdueTasks.length,
    highPriority: highPriorityTasks.length,
    completionRate: tasks.filter(t => !t.archived).length > 0 
      ? Math.round((completedTasks.length / tasks.filter(t => !t.archived).length) * 100) 
      : 0
  };
}

function getCategoryStatistics() {
  const tasks = getTasks().filter(t => !t.archived);
  const personal = tasks.filter(t => t.category === 'Personal');
  const work = tasks.filter(t => t.category === 'Work');

  return {
    personal: {
      total: personal.length,
      completed: personal.filter(t => t.completed).length,
      active: personal.filter(t => !t.completed).length
    },
    work: {
      total: work.length,
      completed: work.filter(t => t.completed).length,
      active: work.filter(t => !t.completed).length
    }
  };
}

// ============================================
// NOTIFICATION SYSTEM
// ============================================

function showNotification(message, type = 'info') {
  const container = document.getElementById('notification-container');
  if (!container) return;

  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  container.appendChild(notification);
  
  setTimeout(() => notification.classList.add('show'), 10);
  
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => {
      if (container.contains(notification)) {
        container.removeChild(notification);
      }
    }, 300);
  }, 3000);
}

// ============================================
// DARK MODE
// ============================================

function initDarkMode() {
  const darkMode = localStorage.getItem('darkMode') === 'true';
  if (darkMode) {
    document.body.classList.add('dark-mode');
  }
  return darkMode;
}

function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDarkMode = document.body.classList.contains('dark-mode');
  localStorage.setItem('darkMode', isDarkMode);
  showNotification(isDarkMode ? 'Dark mode enabled' : 'Light mode enabled', 'info');
  return isDarkMode;
}

// ============================================
// UNDO/REDO SYSTEM
// ============================================

let taskHistory = [];
let historyIndex = -1;

function saveToHistory() {
  const tasks = getTasks();
  taskHistory = taskHistory.slice(0, historyIndex + 1);
  taskHistory.push(JSON.stringify(tasks));
  historyIndex++;
  
  if (taskHistory.length > 20) {
    taskHistory.shift();
    historyIndex--;
  }
}

function undo() {
  if (historyIndex > 0) {
    historyIndex--;
    const previousState = JSON.parse(taskHistory[historyIndex]);
    saveTasks(previousState);
    showNotification('Undo successful', 'info');
    return true;
  } else {
    showNotification('Nothing to undo', 'warning');
    return false;
  }
}

function redo() {
  if (historyIndex < taskHistory.length - 1) {
    historyIndex++;
    const nextState = JSON.parse(taskHistory[historyIndex]);
    saveTasks(nextState);
    showNotification('Redo successful', 'info');
    return true;
  } else {
    showNotification('Nothing to redo', 'warning');
    return false;
  }
}

function initHistory() {
  saveToHistory();
}

// ============================================
// IMPORT/EXPORT
// ============================================

function exportTasks() {
  const tasks = getTasks();
  
  if (tasks.length === 0) {
    showNotification('No tasks to export', 'warning');
    return;
  }
  
  const dataStr = JSON.stringify(tasks, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showNotification(`Exported ${tasks.length} tasks successfully`, 'success');
}

function importTasks(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = event => {
      try {
        const importedTasks = JSON.parse(event.target.result);
        
        if (!Array.isArray(importedTasks)) {
          showNotification('Invalid file format', 'error');
          reject('Invalid format');
          return;
        }
        
        const validTasks = importedTasks.filter(task => 
          task.text && task.id && task.category
        );
        
        if (validTasks.length === 0) {
          showNotification('No valid tasks found in file', 'error');
          reject('No valid tasks');
          return;
        }
        
        const existingTasks = getTasks();
        const existingIds = new Set(existingTasks.map(t => t.id));
        const newTasks = validTasks.filter(t => !existingIds.has(t.id));
        
        const mergedTasks = [...existingTasks, ...newTasks];
        saveTasks(mergedTasks);
        saveToHistory();
        
        showNotification(`Imported ${newTasks.length} new tasks`, 'success');
        resolve(newTasks.length);
        
      } catch (error) {
        showNotification('Error reading file: ' + error.message, 'error');
        reject(error);
      }
    };
    
    reader.readAsText(file);
  });
}

// ============================================
// SORTING
// ============================================

function sortTasks(tasks, criteria) {
  const sorted = [...tasks];
  
  switch(criteria) {
    case 'priority':
      const priorityOrder = { 'High': 1, 'Medium': 2, 'Low': 3 };
      sorted.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
      break;
    case 'dueDate':
      sorted.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      break;
    case 'created':
      sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case 'alphabetical':
      sorted.sort((a, b) => a.text.localeCompare(b.text));
      break;
  }
  
  return sorted;
}

// ============================================
// FILTERING
// ============================================

function filterTasks(tasks, criteria) {
  return tasks.filter(task => {
    switch(criteria) {
      case 'active':
        return !task.completed && !task.archived;
      case 'completed':
        return task.completed && !task.archived;
      case 'personal':
        return task.category === 'Personal' && !task.archived;
      case 'work':
        return task.category === 'Work' && !task.archived;
      case 'archived':
        return task.archived;
      case 'all':
      default:
        return !task.archived;
    }
  });
}

function searchTasks(tasks, searchTerm) {
  if (!searchTerm) return tasks;
  const term = searchTerm.toLowerCase();
  return tasks.filter(task => 
    task.text.toLowerCase().includes(term)
  );
}

// ============================================
// DATE UTILITIES
// ============================================

function formatDate(dateString) {
  if (!dateString) return '';
  return new Date(dateString).toLocaleDateString();
}

function isOverdue(dateString) {
  if (!dateString) return false;
  return new Date(dateString) < new Date();
}

function checkOverdueTasks() {
  const tasks = getTasks();
  const overdueTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.dueDate && isOverdue(t.dueDate)
  );
  
  if (overdueTasks.length > 0) {
    showNotification(`You have ${overdueTasks.length} overdue task(s)!`, 'warning');
  }
}

// ============================================
// BULK ACTIONS
// ============================================

function deleteAllCompleted() {
  const tasks = getTasks();
  const activeTasks = tasks.filter(t => !t.completed || t.archived);
  const deletedCount = tasks.filter(t => t.completed && !t.archived).length;
  
  if (deletedCount === 0) {
    showNotification('No completed tasks to delete', 'info');
    return 0;
  }
  
  saveTasks(activeTasks);
  saveToHistory();
  showNotification(`Deleted ${deletedCount} completed task(s)`, 'success');
  return deletedCount;
}

function markAllAsComplete() {
  const tasks = getTasks();
  const incompleteTasks = tasks.filter(t => !t.completed && !t.archived);
  
  if (incompleteTasks.length === 0) {
    showNotification('All tasks are already completed', 'info');
    return 0;
  }
  
  tasks.forEach(task => {
    if (!task.archived) {
      task.completed = true;
    }
  });
  
  saveTasks(tasks);
  saveToHistory();
  showNotification(`Marked ${incompleteTasks.length} task(s) as complete`, 'success');
  return incompleteTasks.length;
}

// ============================================
// NAVIGATION HELPER
// ============================================

function setActiveNavLink() {
  const currentPage = window.location.pathname.split('/').pop() || 'index.html';
  const navLinks = document.querySelectorAll('.nav-link');
  
  navLinks.forEach(link => {
    const href = link.getAttribute('href');
    if (href === currentPage || (currentPage === '' && href === 'index.html')) {
      link.classList.add('active');
    } else {
      link.classList.remove('active');
    }
  });
}

// ============================================
// INITIALIZATION
// ============================================

function initShared() {
  // Initialize authentication first
  initAuth();
  
  initDarkMode();
  initHistory();
  setActiveNavLink();
  
  // Check for overdue tasks on load
  checkOverdueTasks();
  
  // Check for overdue tasks every 5 minutes
  setInterval(checkOverdueTasks, 300000);
}

// Auto-initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initShared);
} else {
  initShared();
}
