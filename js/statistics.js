// ============================================
// STATISTICS PAGE WITH FIRESTORE
// ============================================

// Get DOM elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

// Global state
let allTasks = [];
let unsubscribe = null;

// ============================================
// UPDATE STATISTICS
// ============================================

function updateStatistics(tasks) {
  const stats = calculateStatistics(tasks);
  const categoryStats = calculateCategoryStatistics(tasks);
  const activeTasks = tasks.filter(t => !t.archived);

  // Main statistics
  document.getElementById('stat-total').textContent = stats.total;
  document.getElementById('stat-active').textContent = stats.active;
  document.getElementById('stat-completed').textContent = stats.completed;
  document.getElementById('stat-overdue').textContent = stats.overdue;
  document.getElementById('stat-high-priority').textContent = stats.highPriority;

  // Progress bar
  progressBar.style.setProperty('--progress-width', `${stats.completionRate}%`);
  progressText.textContent = `${stats.completionRate}% Complete`;

  // Category statistics
  document.getElementById('personal-total').textContent = categoryStats.personal.total;
  document.getElementById('personal-active').textContent = categoryStats.personal.active;
  document.getElementById('personal-completed').textContent = categoryStats.personal.completed;

  document.getElementById('work-total').textContent = categoryStats.work.total;
  document.getElementById('work-active').textContent = categoryStats.work.active;
  document.getElementById('work-completed').textContent = categoryStats.work.completed;

  // Priority breakdown
  const highPriority = activeTasks.filter(t => t.priority === 'High' && !t.completed).length;
  const mediumPriority = activeTasks.filter(t => t.priority === 'Medium' && !t.completed).length;
  const lowPriority = activeTasks.filter(t => t.priority === 'Low' && !t.completed).length;

  document.getElementById('priority-high-count').textContent = highPriority;
  document.getElementById('priority-medium-count').textContent = mediumPriority;
  document.getElementById('priority-low-count').textContent = lowPriority;
}

// Calculate statistics from tasks array
function calculateStatistics(tasks) {
  const activeTasks = tasks.filter(t => !t.completed && !t.archived);
  const completedTasks = tasks.filter(t => t.completed && !t.archived);
  const archivedTasks = tasks.filter(t => t.archived);
  const overdueTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.dueDate && new Date(t.dueDate) < new Date()
  );
  const highPriorityTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.priority === 'High'
  );

  const total = tasks.filter(t => !t.archived).length;
  const completionRate = total > 0 ? Math.round((completedTasks.length / total) * 100) : 0;

  return {
    total,
    active: activeTasks.length,
    completed: completedTasks.length,
    archived: archivedTasks.length,
    overdue: overdueTasks.length,
    highPriority: highPriorityTasks.length,
    completionRate
  };
}

// Calculate category statistics
function calculateCategoryStatistics(tasks) {
  const activeTasks = tasks.filter(t => !t.archived);
  const personal = activeTasks.filter(t => t.category === 'Personal');
  const work = activeTasks.filter(t => t.category === 'Work');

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
// MOBILE NAVIGATION
// ============================================

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// ============================================
// REAL-TIME SYNC
// ============================================

function setupRealtimeSync() {
  console.log('🔄 Setting up real-time sync for statistics page...');
  
  unsubscribe = listenToTasks((tasks) => {
    console.log(`📥 Received ${tasks.length} tasks from Firestore`);
    allTasks = tasks;
    updateStatistics(tasks);
  });
}

// ============================================
// INITIALIZATION
// ============================================

async function initStatisticsPage() {
  console.log('📊 Initializing statistics page...');
  
  // Wait for user authentication
  const user = getCurrentUser();
  if (!user) {
    console.log('⏳ Waiting for authentication...');
    return;
  }
  
  console.log('✅ User authenticated, loading statistics...');
  
  // Set up real-time listener
  setupRealtimeSync();
  
  console.log('✅ Statistics page initialized');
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
    setTimeout(initStatisticsPage, 500);
  });
} else {
  setTimeout(initStatisticsPage, 500);
}
