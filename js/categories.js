// ============================================
// CATEGORIES PAGE WITH FIRESTORE
// ============================================

// Get DOM elements
const navToggle = document.getElementById('nav-toggle');
const navMenu = document.getElementById('nav-menu');
const categoryOverview = document.querySelector('.category-overview');
const categoryTasksSection = document.getElementById('category-tasks-section');
const categoryTitle = document.getElementById('category-title');
const backBtn = document.getElementById('back-btn');
const searchInput = document.getElementById('search-input');
const filterSelect = document.getElementById('filter-select');
const sortSelect = document.getElementById('sort-select');
const categoryTasksList = document.getElementById('category-tasks');
const emptyState = document.getElementById('empty-state');

// Global state
let allTasks = [];
let unsubscribe = null;
let currentCategory = null;

// ============================================
// UPDATE CATEGORY OVERVIEW
// ============================================

function updateCategoryOverview(tasks) {
  const categoryStats = calculateCategoryStatistics(tasks);
  
  // Personal category
  const personalTotal = categoryStats.personal.total;
  const personalCompleted = categoryStats.personal.completed;
  const personalProgress = personalTotal > 0 ? (personalCompleted / personalTotal) * 100 : 0;
  
  document.getElementById('personal-count').textContent = `${personalTotal} task${personalTotal !== 1 ? 's' : ''}`;
  document.getElementById('personal-progress').style.width = `${personalProgress}%`;
  document.getElementById('personal-progress-text').textContent = `${Math.round(personalProgress)}% Complete`;
  
  // Work category
  const workTotal = categoryStats.work.total;
  const workCompleted = categoryStats.work.completed;
  const workProgress = workTotal > 0 ? (workCompleted / workTotal) * 100 : 0;
  
  document.getElementById('work-count').textContent = `${workTotal} task${workTotal !== 1 ? 's' : ''}`;
  document.getElementById('work-progress').style.width = `${workProgress}%`;
  document.getElementById('work-progress-text').textContent = `${Math.round(workProgress)}% Complete`;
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
// VIEW CATEGORY TASKS
// ============================================

function viewCategoryTasks(category) {
  currentCategory = category;
  categoryOverview.style.display = 'none';
  categoryTasksSection.style.display = 'block';
  categoryTitle.textContent = `${category === 'Personal' ? '👤' : '💼'} ${category} Tasks`;
  displayCategoryTasks();
}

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

// ============================================
// DISPLAY CATEGORY TASKS
// ============================================

function displayCategoryTasks() {
  if (!currentCategory) return;

  const searchTerm = searchInput.value.toLowerCase();
  const filterValue = filterSelect.value;
  const sortValue = sortSelect.value;
  
  let tasks = allTasks.filter(t => t.category === currentCategory && !t.archived);
  
  // Apply filter
  tasks = filterTasks(tasks, filterValue);
  
  // Apply search
  tasks = searchTasks(tasks, searchTerm);
  
  // Apply sort
  tasks = sortTasks(tasks, sortValue);

  categoryTasksList.innerHTML = '';
  
  if (tasks.length === 0) {
    emptyState.style.display = 'block';
    categoryTasksList.style.display = 'none';
  } else {
    emptyState.style.display = 'none';
    categoryTasksList.style.display = 'block';
    tasks.forEach(task => {
      const taskDiv = createTaskElement(task);
      categoryTasksList.appendChild(taskDiv);
    });
  }
}

// ============================================
// EVENT LISTENERS
// ============================================

// View category buttons
document.querySelectorAll('.view-category-btn').forEach(btn => {
  btn.addEventListener('click', (e) => {
    const category = e.target.dataset.category;
    viewCategoryTasks(category);
  });
});

// Back button
backBtn.addEventListener('click', () => {
  currentCategory = null;
  categoryTasksSection.style.display = 'none';
  categoryOverview.style.display = 'flex';
  updateCategoryOverview(allTasks);
});

// Search and filter
searchInput.addEventListener('input', displayCategoryTasks);
filterSelect.addEventListener('change', displayCategoryTasks);
sortSelect.addEventListener('change', displayCategoryTasks);

// Mobile navigation
navToggle.addEventListener('click', () => {
  navMenu.classList.toggle('active');
});

// ============================================
// REAL-TIME SYNC
// ============================================

function setupRealtimeSync() {
  console.log('🔄 Setting up real-time sync for categories page...');
  
  unsubscribe = listenToTasks((tasks) => {
    console.log(`📥 Received ${tasks.length} tasks from Firestore`);
    allTasks = tasks;
    
    if (currentCategory) {
      displayCategoryTasks();
    } else {
      updateCategoryOverview(tasks);
    }
  });
}

// ============================================
// INITIALIZATION
// ============================================

async function initCategoriesPage() {
  console.log('📂 Initializing categories page...');
  
  // Wait for user authentication
  const user = getCurrentUser();
  if (!user) {
    console.log('⏳ Waiting for authentication...');
    return;
  }
  
  console.log('✅ User authenticated, loading categories...');
  
  // Set up real-time listener
  setupRealtimeSync();
  
  console.log('✅ Categories page initialized');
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
    setTimeout(initCategoriesPage, 500);
  });
} else {
  setTimeout(initCategoriesPage, 500);
}
