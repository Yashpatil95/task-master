// ============================================
// ARCHIVE PAGE WITH FIRESTORE
// ============================================

// Get DOM elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const searchInput = document.getElementById('search-input');
const archivedTasksList = document.getElementById('archived-tasks');
const emptyState = document.getElementById('empty-state');
const restoreAllBtn = document.getElementById('restore-all-btn');
const deleteAllArchivedBtn = document.getElementById('delete-all-archived-btn');
const exportArchivedBtn = document.getElementById('export-archived-btn');

// Global state
let allTasks = [];
let unsubscribe = null;

// ============================================
// CREATE ARCHIVED TASK ELEMENT
// ============================================

function createArchivedTaskElement(task) {
  const taskDiv = document.createElement('div');
  taskDiv.classList.add('task', 'archived-task');
  taskDiv.dataset.id = task.id;

  // Completed indicator
  const completedIcon = document.createElement('span');
  completedIcon.innerHTML = '✓';
  completedIcon.classList.add('completed-icon');
  taskDiv.appendChild(completedIcon);

  // Task text
  const textSpan = document.createElement('span');
  textSpan.innerText = task.text;
  textSpan.classList.add('task-text', 'done');
  taskDiv.appendChild(textSpan);

  // Category
  const categorySpan = document.createElement('span');
  categorySpan.innerText = task.category;
  categorySpan.classList.add('task-category', `category-${task.category.toLowerCase()}`);
  taskDiv.appendChild(categorySpan);

  // Completed date
  if (task.completedAt) {
    const completedSpan = document.createElement('span');
    completedSpan.innerText = `Completed: ${formatDate(task.completedAt)}`;
    completedSpan.classList.add('task-due-date');
    taskDiv.appendChild(completedSpan);
  }

  // Priority
  const prioritySpan = document.createElement('span');
  prioritySpan.innerText = task.priority;
  prioritySpan.classList.add('task-priority', `priority-${task.priority.toLowerCase()}`);
  taskDiv.appendChild(prioritySpan);

  // Restore button
  const restoreBtn = document.createElement('button');
  restoreBtn.innerText = 'Restore';
  restoreBtn.classList.add('restore-btn');
  restoreBtn.addEventListener('click', () => handleRestoreTask(task.id));
  taskDiv.appendChild(restoreBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.innerText = 'Delete';
  deleteBtn.classList.add('delete-btn');
  deleteBtn.addEventListener('click', () => handleDeleteTask(task.id));
  taskDiv.appendChild(deleteBtn);

  return taskDiv;
}

// ============================================
// TASK ACTIONS (FIRESTORE)
// ============================================

async function handleRestoreTask(id) {
  if (confirm('Restore this task to active tasks?')) {
    await updateTaskInFirestore(id, { archived: false });
    // Real-time listener will update UI automatically
  }
}

async function handleDeleteTask(id) {
  if (confirm('Permanently delete this task? This action cannot be undone.')) {
    await deleteTaskFromFirestore(id);
    // Real-time listener will update UI automatically
  }
}

// ============================================
// DISPLAY ARCHIVED TASKS
// ============================================

function displayArchivedTasks() {
  const searchTerm = searchInput.value.toLowerCase();
  let tasks = allTasks.filter(t => t.archived);
  
  // Apply search
  if (searchTerm) {
    tasks = tasks.filter(t => t.text.toLowerCase().includes(searchTerm));
  }

  archivedTasksList.innerHTML = '';
  
  if (tasks.length === 0) {
    emptyState.style.display = 'block';
    archivedTasksList.style.display = 'none';
  } else {
    emptyState.style.display = 'none';
    archivedTasksList.style.display = 'block';
    tasks.forEach(task => {
      const taskDiv = createArchivedTaskElement(task);
      archivedTasksList.appendChild(taskDiv);
    });
  }
}

// ============================================
// UPDATE ARCHIVED COUNT
// ============================================

function updateArchivedCount() {
  const archivedTasks = allTasks.filter(t => t.archived);
  document.getElementById('archived-count').textContent = archivedTasks.length;
}

// ============================================
// BULK ACTIONS (FIRESTORE)
// ============================================

restoreAllBtn.addEventListener('click', async () => {
  const archivedTasks = allTasks.filter(t => t.archived);
  
  if (archivedTasks.length === 0) {
    showNotification('No archived tasks to restore', 'info');
    return;
  }
  
  if (confirm(`Restore all ${archivedTasks.length} archived task(s)?`)) {
    // Use batch operation for better performance
    const db = window.firebaseDB;
    const batch = db.batch();
    const tasksRef = db.collection('users').doc(getCurrentUser().uid).collection('tasks');
    
    archivedTasks.forEach(task => {
      const taskRef = tasksRef.doc(task.id);
      batch.update(taskRef, { 
        archived: false,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    
    await batch.commit();
    showNotification(`Restored ${archivedTasks.length} task(s)`, 'success');
    // Real-time listener will update UI automatically
  }
});

deleteAllArchivedBtn.addEventListener('click', async () => {
  const archivedTasks = allTasks.filter(t => t.archived);
  
  if (archivedTasks.length === 0) {
    showNotification('No archived tasks to delete', 'info');
    return;
  }
  
  if (confirm(`Permanently delete all ${archivedTasks.length} archived task(s)? This action cannot be undone.`)) {
    // Use batch operation for better performance
    const db = window.firebaseDB;
    const batch = db.batch();
    const tasksRef = db.collection('users').doc(getCurrentUser().uid).collection('tasks');
    
    archivedTasks.forEach(task => {
      const taskRef = tasksRef.doc(task.id);
      batch.delete(taskRef);
    });
    
    await batch.commit();
    showNotification(`Deleted ${archivedTasks.length} task(s)`, 'success');
    // Real-time listener will update UI automatically
  }
});

exportArchivedBtn.addEventListener('click', () => {
  const archivedTasks = allTasks.filter(t => t.archived);
  
  if (archivedTasks.length === 0) {
    showNotification('No archived tasks to export', 'warning');
    return;
  }
  
  const dataStr = JSON.stringify(archivedTasks, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `archived-tasks-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showNotification(`Exported ${archivedTasks.length} archived tasks`, 'success');
});

// ============================================
// SEARCH
// ============================================

searchInput.addEventListener('input', displayArchivedTasks);

// ============================================
// MOBILE NAVIGATION
// ============================================

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// ============================================
// REAL-TIME SYNC
// ============================================

function setupRealtimeSync() {
  console.log('🔄 Setting up real-time sync for archive page...');
  
  unsubscribe = listenToTasks((tasks) => {
    console.log(`📥 Received ${tasks.length} tasks from Firestore`);
    allTasks = tasks;
    displayArchivedTasks();
    updateArchivedCount();
  });
}

// ============================================
// INITIALIZATION
// ============================================

async function initArchivePage() {
  console.log('📦 Initializing archive page...');
  
  // Wait for user authentication
  const user = getCurrentUser();
  if (!user) {
    console.log('⏳ Waiting for authentication...');
    return;
  }
  
  console.log('✅ User authenticated, loading archived tasks...');
  
  // Set up real-time listener
  setupRealtimeSync();
  
  console.log('✅ Archive page initialized');
}

// Clean up listener on page unload
window.addEventListener('beforeunload', () => {
  if (unsubscribe) {
    console.log('🧹 Cleaning up real-time listener');
    unsubscribe();
  }
});

// Initialize when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => {
    setTimeout(initArchivePage, 500);
  });
} else {
  setTimeout(initArchivePage, 500);
}
