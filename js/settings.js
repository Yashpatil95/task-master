// ============================================
// SETTINGS PAGE WITH FIRESTORE
// ============================================

// Get DOM elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const fileInput = document.getElementById('file-input');
const markAllCompleteBtn = document.getElementById('mark-all-complete');
const deleteCompletedBtn = document.getElementById('delete-completed');
const undoBtn = document.getElementById('undo-btn');
const redoBtn = document.getElementById('redo-btn');

// Sort buttons
const sortPriorityBtn = document.getElementById('sort-priority');
const sortDateBtn = document.getElementById('sort-date');
const sortCreatedBtn = document.getElementById('sort-created');
const sortAlphaBtn = document.getElementById('sort-alpha');

// Global state
let allTasks = [];
let unsubscribe = null;

// ============================================
// DARK MODE
// ============================================

darkModeToggle.addEventListener('click', () => {
  toggleDarkMode();
  updateDarkModeButton();
});

function updateDarkModeButton() {
  const isDarkMode = document.body.classList.contains('dark-mode');
  darkModeToggle.textContent = isDarkMode ? '☀️ Light Mode' : '🌙 Dark Mode';
}

// ============================================
// IMPORT/EXPORT (FIRESTORE)
// ============================================

exportBtn.addEventListener('click', async () => {
  if (allTasks.length === 0) {
    showNotification('No tasks to export', 'warning');
    return;
  }
  
  const dataStr = JSON.stringify(allTasks, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showNotification(`Exported ${allTasks.length} tasks successfully`, 'success');
});

importBtn.addEventListener('click', () => {
  fileInput.click();
});

fileInput.addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (file) {
    try {
      await importTasksToFirestore(file);
      fileInput.value = ''; // Reset file input
    } catch (error) {
      console.error('Import error:', error);
      fileInput.value = '';
    }
  }
});

// Import tasks to Firestore
async function importTasksToFirestore(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    
    reader.onload = async (event) => {
      try {
        const importedTasks = JSON.parse(event.target.result);
        
        if (!Array.isArray(importedTasks)) {
          showNotification('Invalid file format', 'error');
          reject('Invalid format');
          return;
        }
        
        const validTasks = importedTasks.filter(task => 
          task.text && task.category
        );
        
        if (validTasks.length === 0) {
          showNotification('No valid tasks found in file', 'error');
          reject('No valid tasks');
          return;
        }
        
        // Use batch operation for better performance
        const db = window.firebaseDB;
        const batch = db.batch();
        const tasksRef = db.collection('users').doc(getCurrentUser().uid).collection('tasks');
        
        // Get existing task IDs to avoid duplicates
        const existingSnapshot = await tasksRef.get();
        const existingIds = new Set(existingSnapshot.docs.map(doc => doc.id));
        
        let newCount = 0;
        validTasks.forEach(task => {
          // Only import if not already exists
          if (!existingIds.has(task.id)) {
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
            newCount++;
          }
        });
        
        if (newCount > 0) {
          await batch.commit();
          showNotification(`Imported ${newCount} new tasks`, 'success');
        } else {
          showNotification('No new tasks to import (all already exist)', 'info');
        }
        
        resolve(newCount);
        
      } catch (error) {
        showNotification('Error reading file: ' + error.message, 'error');
        reject(error);
      }
    };
    
    reader.readAsText(file);
  });
}

// ============================================
// SORT FUNCTIONS (Note: Sorting in Firestore requires order field)
// ============================================

sortPriorityBtn.addEventListener('click', () => {
  showNotification('Sorting by priority (client-side only)', 'info');
  // Note: For persistent sorting, would need to add 'order' field to Firestore
});

sortDateBtn.addEventListener('click', () => {
  showNotification('Sorting by date (client-side only)', 'info');
});

sortCreatedBtn.addEventListener('click', () => {
  showNotification('Sorting by created date (client-side only)', 'info');
});

sortAlphaBtn.addEventListener('click', () => {
  showNotification('Sorting alphabetically (client-side only)', 'info');
});

// Note: For persistent sorting in Firestore, we would need to:
// 1. Add an 'order' field to each task
// 2. Update the order field when sorting
// 3. Query tasks ordered by the 'order' field

// ============================================
// BULK ACTIONS (FIRESTORE)
// ============================================

markAllCompleteBtn.addEventListener('click', async () => {
  const incompleteTasks = allTasks.filter(t => !t.completed && !t.archived);
  
  if (incompleteTasks.length === 0) {
    showNotification('All tasks are already completed', 'info');
    return;
  }
  
  if (confirm(`Mark all ${incompleteTasks.length} active task(s) as complete?`)) {
    const db = window.firebaseDB;
    const batch = db.batch();
    const tasksRef = db.collection('users').doc(getCurrentUser().uid).collection('tasks');
    
    incompleteTasks.forEach(task => {
      const taskRef = tasksRef.doc(task.id);
      batch.update(taskRef, { 
        completed: true,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    });
    
    await batch.commit();
    showNotification(`Marked ${incompleteTasks.length} task(s) as complete`, 'success');
  }
});

deleteCompletedBtn.addEventListener('click', async () => {
  const completedTasks = allTasks.filter(t => t.completed && !t.archived);
  
  if (completedTasks.length === 0) {
    showNotification('No completed tasks to delete', 'info');
    return;
  }
  
  if (confirm(`Are you sure you want to delete ${completedTasks.length} completed task(s)? This action cannot be undone.`)) {
    const db = window.firebaseDB;
    const batch = db.batch();
    const tasksRef = db.collection('users').doc(getCurrentUser().uid).collection('tasks');
    
    completedTasks.forEach(task => {
      const taskRef = tasksRef.doc(task.id);
      batch.delete(taskRef);
    });
    
    await batch.commit();
    showNotification(`Deleted ${completedTasks.length} task(s)`, 'success');
  }
});

// ============================================
// HISTORY CONTROLS (Note: Undo/Redo not supported with Firestore)
// ============================================

undoBtn.addEventListener('click', () => {
  showNotification('Undo not available with cloud sync', 'info');
  // Note: Implementing undo/redo with Firestore would require:
  // 1. Storing operation history in Firestore
  // 2. Implementing reverse operations
  // 3. Managing history state across devices
});

redoBtn.addEventListener('click', () => {
  showNotification('Redo not available with cloud sync', 'info');
});

// ============================================
// MIGRATION TOOL
// ============================================

// Add migration button dynamically
function addMigrationTool() {
  const settingsContainer = document.querySelector('.settings-container');
  if (!settingsContainer) return;
  
  // Check if localStorage has tasks
  const localTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  if (localTasks.length === 0) return;
  
  const migrationSection = document.createElement('div');
  migrationSection.className = 'setting-section';
  migrationSection.innerHTML = `
    <h2>🔄 Data Migration</h2>
    <div class="setting-item">
      <div class="setting-info">
        <h3>Migrate Local Data to Cloud</h3>
        <p>Found ${localTasks.length} task(s) in local storage. Migrate them to Firestore for cloud sync.</p>
        <p class="warning-text">⚠️ This will move your local tasks to the cloud and clear local storage.</p>
      </div>
      <button id="migrate-btn" class="btn-primary">Migrate to Cloud</button>
    </div>
  `;
  
  settingsContainer.insertBefore(migrationSection, settingsContainer.firstChild);
  
  document.getElementById('migrate-btn').addEventListener('click', async () => {
    if (confirm(`Migrate ${localTasks.length} task(s) to Firestore?\n\nYour local data will be backed up before migration.`)) {
      const migrateBtn = document.getElementById('migrate-btn');
      migrateBtn.disabled = true;
      migrateBtn.textContent = 'Migrating...';
      
      const count = await migrateToFirestore();
      
      if (count > 0) {
        migrationSection.remove();
        showNotification(`Successfully migrated ${count} tasks!`, 'success');
      } else {
        migrateBtn.disabled = false;
        migrateBtn.textContent = 'Migrate to Cloud';
      }
    }
  });
}

// ============================================
// UPDATE INFORMATION
// ============================================

function updateInfo() {
  // Update total tasks count
  const totalTasks = allTasks.length;
  document.getElementById('total-tasks-count').textContent = totalTasks;
  
  // Calculate storage used (approximate)
  const storageData = JSON.stringify(allTasks);
  const sizeInBytes = new Blob([storageData]).size;
  const sizeInKB = (sizeInBytes / 1024).toFixed(2);
  document.getElementById('storage-used').textContent = `${sizeInKB} KB (Cloud)`;
}

// ============================================
// MOBILE NAVIGATION
// ============================================

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// ============================================
// KEYBOARD SHORTCUTS
// ============================================

document.addEventListener('keydown', (e) => {
  // Ctrl/Cmd + Z for undo
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
    e.preventDefault();
    const success = undo();
    if (success) updateInfo();
  }
  // Ctrl/Cmd + Shift + Z for redo
  if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
    e.preventDefault();
    const success = redo();
    if (success) updateInfo();
  }
  // Ctrl/Cmd + E for export
  if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
    e.preventDefault();
    exportTasks();
  }
  // Ctrl/Cmd + I for import
  if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
    e.preventDefault();
    fileInput.click();
  }
});

// ============================================
// REAL-TIME SYNC
// ============================================

function setupRealtimeSync() {
  console.log('🔄 Setting up real-time sync for settings page...');
  
  unsubscribe = listenToTasks((tasks) => {
    console.log(`📥 Received ${tasks.length} tasks from Firestore`);
    allTasks = tasks;
    updateInfo();
  });
}

// ============================================
// INITIALIZATION
// ============================================

async function initSettingsPage() {
  console.log('⚙️ Initializing settings page...');
  
  updateDarkModeButton();
  
  // Wait for user authentication
  const user = getCurrentUser();
  if (!user) {
    console.log('⏳ Waiting for authentication...');
    return;
  }
  
  console.log('✅ User authenticated, loading settings...');
  
  // Set up real-time listener
  setupRealtimeSync();
  
  // Add migration tool if localStorage data exists
  addMigrationTool();
  
  console.log('✅ Settings page initialized');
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
    setTimeout(initSettingsPage, 500);
  });
} else {
  setTimeout(initSettingsPage, 500);
}
