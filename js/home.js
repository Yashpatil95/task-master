// ============================================
// HOME PAGE - MAIN TASK MANAGEMENT WITH FIRESTORE
// ============================================

// Get DOM elements
const taskInput = document.getElementById('new-task-input');
const form = document.getElementById('new-task-form');
const tasksList = document.getElementById('tasks');
const categorySelect = document.getElementById('task-category');
const dueDateInput = document.getElementById('task-due-date');
const prioritySelect = document.getElementById('task-priority');
const searchInput = document.getElementById('search-input');
const filterSelect = document.getElementById('filter-select');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');
const emptyState = document.getElementById('empty-state');
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');

// Global state
let allTasks = [];
let unsubscribe = null;

// ============================================
// FORM SUBMISSION
// ============================================

form.addEventListener('submit', async (e) => {
  e.preventDefault();

  const taskText = taskInput.value.trim();
  if (!taskText) return;

  const taskData = {
    text: taskText,
    category: categorySelect.value,
    dueDate: dueDateInput.value,
    priority: prioritySelect.value
  };

  // Add to Firestore
  await addTaskToFirestore(taskData);
  
  // Clear inputs
  taskInput.value = '';
  dueDateInput.value = '';
  
  // Real-time listener will update UI automatically
});

// ============================================
// CREATE TASK ELEMENT
// ============================================

function createTaskElement(task) {
  const taskDiv = document.createElement('div');
  taskDiv.classList.add('task');
  taskDiv.dataset.id = task.id;

  // Checkbox
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.addEventListener('change', () => handleToggleTask(task.id));
  taskDiv.appendChild(checkbox);

  // Task text
  const textSpan = document.createElement('span');
  textSpan.innerText = task.text;
  textSpan.classList.add('task-text');
  if (task.completed) textSpan.classList.add('done');
  taskDiv.appendChild(textSpan);

  // Category
  const categorySpan = document.createElement('span');
  categorySpan.innerText = task.category;
  categorySpan.classList.add('task-category', `category-${task.category.toLowerCase()}`);
  taskDiv.appendChild(categorySpan);

  // Due date
  if (task.dueDate) {
    const dueDateSpan = document.createElement('span');
    dueDateSpan.innerText = `Due: ${formatDate(task.dueDate)}`;
    dueDateSpan.classList.add('task-due-date');
    if (isOverdue(task.dueDate) && !task.completed) {
      dueDateSpan.classList.add('overdue');
    }
    taskDiv.appendChild(dueDateSpan);
  }

  // Priority
  const prioritySpan = document.createElement('span');
  prioritySpan.innerText = task.priority;
  prioritySpan.classList.add('task-priority', `priority-${task.priority.toLowerCase()}`);
  taskDiv.appendChild(prioritySpan);

  // Edit button
  const editBtn = document.createElement('button');
  editBtn.innerText = 'Edit';
  editBtn.addEventListener('click', () => handleEditTask(task.id));
  taskDiv.appendChild(editBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.innerText = 'Delete';
  deleteBtn.classList.add('delete-btn');
  deleteBtn.addEventListener('click', () => handleDeleteTask(task.id));
  taskDiv.appendChild(deleteBtn);
  
  // Duplicate button
  const duplicateBtn = document.createElement('button');
  duplicateBtn.innerText = 'Duplicate';
  duplicateBtn.classList.add('duplicate-btn');
  duplicateBtn.addEventListener('click', () => handleDuplicateTask(task.id));
  taskDiv.appendChild(duplicateBtn);

  return taskDiv;
}

// ============================================
// TASK ACTIONS (FIRESTORE)
// ============================================

async function handleToggleTask(id) {
  const task = allTasks.find(t => t.id === id);
  if (task) {
    await updateTaskInFirestore(id, { completed: !task.completed });
    // Real-time listener will update UI automatically
  }
}

async function handleEditTask(id) {
  const task = allTasks.find(t => t.id === id);
  if (task) {
    const newText = prompt('Edit task:', task.text);
    if (newText && newText.trim()) {
      await updateTaskInFirestore(id, { text: newText.trim() });
      // Real-time listener will update UI automatically
    }
  }
}

async function handleDeleteTask(id) {
  if (confirm('Are you sure you want to delete this task?')) {
    await deleteTaskFromFirestore(id);
    // Real-time listener will update UI automatically
  }
}

async function handleDuplicateTask(id) {
  const task = allTasks.find(t => t.id === id);
  if (task) {
    const duplicateData = {
      text: task.text + ' (Copy)',
      category: task.category,
      dueDate: task.dueDate,
      priority: task.priority
    };
    await addTaskToFirestore(duplicateData);
    // Real-time listener will update UI automatically
  }
}

// ============================================
// FILTER AND SEARCH
// ============================================

function handleFilterAndSearch() {
  const searchTerm = searchInput.value.toLowerCase();
  const filterValue = filterSelect.value;
  
  let tasks = [...allTasks];
  
  // Apply filter
  tasks = filterTasks(tasks, filterValue);
  
  // Apply search
  tasks = searchTasks(tasks, searchTerm);
  
  // Clear and display
  displayTasks(tasks);
}

function displayTasks(tasks) {
  tasksList.innerHTML = '';
  
  if (tasks.length === 0) {
    emptyState.style.display = 'block';
  } else {
    emptyState.style.display = 'none';
    tasks.forEach(task => {
      const taskDiv = createTaskElement(task);
      tasksList.appendChild(taskDiv);
    });
  }
}

// ============================================
// UPDATE UI
// ============================================

function updateUI() {
  updateProgress();
  updateQuickStats();
  handleFilterAndSearch();
}

function updateProgress() {
  const stats = calculateStatistics(allTasks);
  const percentage = stats.total > 0 ? (stats.completed / stats.total) * 100 : 0;
  
  progressBar.style.setProperty('--progress-width', `${percentage}%`);
  progressText.textContent = `${stats.completed}/${stats.total} tasks completed (${Math.round(percentage)}%)`;
}

function updateQuickStats() {
  const stats = calculateStatistics(allTasks);
  document.getElementById('quick-active').textContent = stats.active;
  document.getElementById('quick-completed').textContent = stats.completed;
  document.getElementById('quick-overdue').textContent = stats.overdue;
}

// Calculate statistics from tasks array
function calculateStatistics(tasks) {
  const activeTasks = tasks.filter(t => !t.completed && !t.archived);
  const completedTasks = tasks.filter(t => t.completed && !t.archived);
  const archivedTasks = tasks.filter(t => t.archived);
  const overdueTasks = tasks.filter(t => 
    !t.completed && !t.archived && t.dueDate && new Date(t.dueDate) < new Date()
  );

  return {
    total: tasks.filter(t => !t.archived).length,
    active: activeTasks.length,
    completed: completedTasks.length,
    archived: archivedTasks.length,
    overdue: overdueTasks.length
  };
}

// ============================================
// DRAG AND DROP
// ============================================

function initDragAndDrop() {
  Sortable.create(tasksList, {
    animation: 150,
    ghostClass: 'sortable-ghost',
    onEnd: async function (evt) {
      // Note: Drag and drop reordering with Firestore requires
      // adding an 'order' field to tasks. For now, we'll just
      // show a notification. This can be enhanced later.
      showNotification('Task moved (order not persisted yet)', 'info');
      
      // TODO: Implement order field in Firestore for persistent ordering
    }
  });
}

// ============================================
// MOBILE NAVIGATION
// ============================================

navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// ============================================
// EVENT LISTENERS
// ============================================

searchInput.addEventListener('input', handleFilterAndSearch);
filterSelect.addEventListener('change', handleFilterAndSearch);

// ============================================
// REAL-TIME SYNC
// ============================================

function setupRealtimeSync() {
  console.log('🔄 Setting up real-time sync for home page...');
  
  unsubscribe = listenToTasks((tasks) => {
    console.log(`📥 Received ${tasks.length} tasks from Firestore`);
    allTasks = tasks;
    updateUI();
  });
}

// ============================================
// INITIALIZATION
// ============================================

async function initHomePage() {
  console.log('🏠 Initializing home page...');
  
  // Wait for user authentication
  const user = getCurrentUser();
  if (!user) {
    console.log('⏳ Waiting for authentication...');
    // Auth guard will redirect if needed
    return;
  }
  
  console.log('✅ User authenticated, loading tasks...');
  
  // Set up real-time listener
  setupRealtimeSync();
  
  // Initialize drag and drop
  initDragAndDrop();
  
  console.log('✅ Home page initialized');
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
    // Wait a bit for auth to initialize
    setTimeout(initHomePage, 500);
  });
} else {
  setTimeout(initHomePage, 500);
}
