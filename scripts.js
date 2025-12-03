// Get references to elements
const taskInput = document.getElementById('new-task-input');
const form = document.getElementById('new-task-form');
const tasksList = document.getElementById('tasks');
const categorySelect = document.getElementById('task-category');
const dueDateInput = document.getElementById('task-due-date');
const prioritySelect = document.getElementById('task-priority');
const searchInput = document.getElementById('search-input');
const filterSelect = document.getElementById('filter-select');
const darkModeToggle = document.getElementById('dark-mode-toggle');
const exportBtn = document.getElementById('export-btn');
const importBtn = document.getElementById('import-btn');
const progressBar = document.getElementById('progress-bar');
const progressText = document.getElementById('progress-text');

// Form submit handler
form.addEventListener('submit', e => {
  e.preventDefault();

  // Get input values
  const taskText = taskInput.value.trim();
  if (!taskText) return; // Prevent empty tasks

  const category = categorySelect.value;
  const dueDate = dueDateInput.value;
  const priority = prioritySelect.value;

  // Create task object
  const task = {
    id: Date.now(),
    text: taskText,
    category,
    dueDate,
    priority,
    completed: false,
    createdAt: new Date().toISOString()
  };

  // Create task div
  const taskDiv = createTaskElement(task);

  // Append task to list
  tasksList.appendChild(taskDiv);

  // Store in localStorage
  storeTask(task);
  
  // Save to history
  saveToHistory();

  // Clear inputs
  taskInput.value = '';
  dueDateInput.value = '';
  
  // Update UI
  updateProgress();
  updateStatistics();
  showNotification('Task added successfully', 'success');
});

// Click handler for tasks
tasksList.addEventListener('click', e => {
  if(e.target.tagName === 'DIV') {
    e.target.classList.toggle('done');
  }
});

// Create task element
function createTaskElement(task) {
  const taskDiv = document.createElement('div');
  taskDiv.classList.add('task');
  taskDiv.dataset.id = task.id;

  // Checkbox
  const checkbox = document.createElement('input');
  checkbox.type = 'checkbox';
  checkbox.checked = task.completed;
  checkbox.addEventListener('change', () => toggleTask(task.id));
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
    dueDateSpan.innerText = `Due: ${new Date(task.dueDate).toLocaleDateString()}`;
    dueDateSpan.classList.add('task-due-date');
    if (new Date(task.dueDate) < new Date() && !task.completed) dueDateSpan.classList.add('overdue');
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
  editBtn.addEventListener('click', () => editTask(task.id));
  taskDiv.appendChild(editBtn);

  // Delete button
  const deleteBtn = document.createElement('button');
  deleteBtn.innerText = 'Delete';
  deleteBtn.classList.add('delete-btn');
  deleteBtn.addEventListener('click', () => removeTask(task.id));
  taskDiv.appendChild(deleteBtn);
  
  // Duplicate button
  const duplicateBtn = document.createElement('button');
  duplicateBtn.innerText = 'Duplicate';
  duplicateBtn.classList.add('duplicate-btn');
  duplicateBtn.addEventListener('click', () => duplicateTask(task.id));
  taskDiv.appendChild(duplicateBtn);

  return taskDiv;
}

// Gets tasks from storage and loads to page on load
function init() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  storedTasks.forEach(task => {
    const taskDiv = createTaskElement(task);
    tasksList.appendChild(taskDiv);
  });

  // Load dark mode preference
  const darkMode = localStorage.getItem('darkMode') === 'true';
  if (darkMode) {
    document.body.classList.add('dark-mode');
    darkModeToggle.textContent = 'Light Mode';
  }

  // Event listeners
  searchInput.addEventListener('input', filterTasks);
  filterSelect.addEventListener('change', filterTasks);
  darkModeToggle.addEventListener('click', toggleDarkMode);
  exportBtn.addEventListener('click', exportTasks);
  importBtn.addEventListener('click', importTasks);

  // Sort controls
  document.getElementById('sort-priority').addEventListener('click', () => sortTasks('priority'));
  document.getElementById('sort-date').addEventListener('click', () => sortTasks('dueDate'));
  document.getElementById('sort-created').addEventListener('click', () => sortTasks('created'));
  document.getElementById('sort-alpha').addEventListener('click', () => sortTasks('alphabetical'));

  // Bulk actions
  document.getElementById('delete-completed').addEventListener('click', deleteAllCompleted);
  document.getElementById('mark-all-complete').addEventListener('click', markAllAsComplete);

  // Undo/Redo buttons
  document.getElementById('undo-btn').addEventListener('click', undo);
  document.getElementById('redo-btn').addEventListener('click', redo);

  // Initialize drag-and-drop
  Sortable.create(tasksList, {
    animation: 150,
    onEnd: function (evt) {
      // Update order in localStorage
      const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
      const movedTask = storedTasks.splice(evt.oldIndex, 1)[0];
      storedTasks.splice(evt.newIndex, 0, movedTask);
      localStorage.setItem('tasks', JSON.stringify(storedTasks));
      saveToHistory();
    }
  });

  // Setup keyboard shortcuts
  setupKeyboardShortcuts();

  // Initial updates
  updateProgress();
  updateStatistics();
  
  // Save initial state to history
  saveToHistory();
  
  // Check for overdue tasks on load
  checkOverdueTasks();
  
  // Check for overdue tasks every 5 minutes
  setInterval(checkOverdueTasks, 300000);
}
init();

// Save task to localStorage
function storeTask(task) {
  let storedTasks = JSON.parse(localStorage.getItem('tasks'));
  if(!storedTasks) {
    storedTasks = [];
  }
  storedTasks.push(task);
  localStorage.setItem('tasks', JSON.stringify(storedTasks));
}

// Toggle task completion
function toggleTask(id) {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const taskIndex = storedTasks.findIndex(t => t.id === id);
  if (taskIndex > -1) {
    storedTasks[taskIndex].completed = !storedTasks[taskIndex].completed;
    localStorage.setItem('tasks', JSON.stringify(storedTasks));
    saveToHistory();
    
    // Update UI
    const taskDiv = document.querySelector(`[data-id="${id}"]`);
    const textSpan = taskDiv.querySelector('.task-text');
    textSpan.classList.toggle('done');
    
    updateProgress();
    updateStatistics();
    
    const status = storedTasks[taskIndex].completed ? 'completed' : 'active';
    showNotification(`Task marked as ${status}`, 'success');
  }
}

// Edit task
function editTask(id) {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const task = storedTasks.find(t => t.id === id);
  if (task) {
    const newText = prompt('Edit task:', task.text);
    if (newText && newText.trim()) {
      task.text = newText.trim();
      localStorage.setItem('tasks', JSON.stringify(storedTasks));
      // Update UI
      const taskDiv = document.querySelector(`[data-id="${id}"]`);
      const textSpan = taskDiv.querySelector('.task-text');
      textSpan.innerText = newText.trim();
    }
  }
}

// Remove task from DOM & storage
function removeTask(id) {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const updatedTasks = storedTasks.filter(t => t.id !== id);
  localStorage.setItem('tasks', JSON.stringify(updatedTasks));
  // Remove from DOM
  const taskDiv = document.querySelector(`[data-id="${id}"]`);
  if (taskDiv) {
    taskDiv.classList.add('removing');
    setTimeout(() => {
      tasksList.removeChild(taskDiv);
      updateProgress();
      updateStatistics();
    }, 300);
  }
}

// Filter tasks based on search and filter criteria
function filterTasks() {
  const searchTerm = searchInput.value.toLowerCase();
  const filterValue = filterSelect.value;
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  
  // Clear current display
  tasksList.innerHTML = '';
  
  // Filter tasks
  const filteredTasks = storedTasks.filter(task => {
    const matchesSearch = task.text.toLowerCase().includes(searchTerm);
    let matchesFilter = true;
    
    switch(filterValue) {
      case 'active':
        matchesFilter = !task.completed;
        break;
      case 'completed':
        matchesFilter = task.completed;
        break;
      case 'personal':
        matchesFilter = task.category.toLowerCase() === 'personal';
        break;
      case 'work':
        matchesFilter = task.category.toLowerCase() === 'work';
        break;
      case 'all':
      default:
        matchesFilter = true;
    }
    
    return matchesSearch && matchesFilter;
  });
  
  // Display filtered tasks
  filteredTasks.forEach(task => {
    const taskDiv = createTaskElement(task);
    tasksList.appendChild(taskDiv);
  });
  
  // Show message if no tasks found
  if (filteredTasks.length === 0) {
    const noTasksMsg = document.createElement('div');
    noTasksMsg.className = 'no-tasks-message';
    noTasksMsg.textContent = 'No tasks found';
    tasksList.appendChild(noTasksMsg);
  }
}

// Toggle dark mode
function toggleDarkMode() {
  document.body.classList.toggle('dark-mode');
  const isDarkMode = document.body.classList.contains('dark-mode');
  localStorage.setItem('darkMode', isDarkMode);
  
  // Update button text
  darkModeToggle.textContent = isDarkMode ? 'Light Mode' : 'Dark Mode';
  
  // Show notification
  showNotification(isDarkMode ? 'Dark mode enabled' : 'Light mode enabled', 'info');
}

// Export tasks to JSON file
function exportTasks() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  
  if (storedTasks.length === 0) {
    showNotification('No tasks to export', 'warning');
    return;
  }
  
  const dataStr = JSON.stringify(storedTasks, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `tasks-${new Date().toISOString().split('T')[0]}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  
  showNotification(`Exported ${storedTasks.length} tasks successfully`, 'success');
}

// Import tasks from JSON file
function importTasks() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.json';
  
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    
    const reader = new FileReader();
    reader.onload = event => {
      try {
        const importedTasks = JSON.parse(event.target.result);
        
        if (!Array.isArray(importedTasks)) {
          showNotification('Invalid file format', 'error');
          return;
        }
        
        // Validate task structure
        const validTasks = importedTasks.filter(task => 
          task.text && task.id && task.category
        );
        
        if (validTasks.length === 0) {
          showNotification('No valid tasks found in file', 'error');
          return;
        }
        
        // Merge with existing tasks (avoid duplicates)
        const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
        const existingIds = new Set(storedTasks.map(t => t.id));
        const newTasks = validTasks.filter(t => !existingIds.has(t.id));
        
        const mergedTasks = [...storedTasks, ...newTasks];
        localStorage.setItem('tasks', JSON.stringify(mergedTasks));
        
        // Refresh display
        tasksList.innerHTML = '';
        mergedTasks.forEach(task => {
          const taskDiv = createTaskElement(task);
          tasksList.appendChild(taskDiv);
        });
        
        updateProgress();
        updateStatistics();
        showNotification(`Imported ${newTasks.length} new tasks`, 'success');
        
      } catch (error) {
        showNotification('Error reading file: ' + error.message, 'error');
      }
    };
    
    reader.readAsText(file);
  };
  
  input.click();
}

// Update progress bar
function updateProgress() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const totalTasks = storedTasks.length;
  const completedTasks = storedTasks.filter(t => t.completed).length;
  const percentage = totalTasks > 0 ? (completedTasks / totalTasks) * 100 : 0;
  
  // Update progress bar width
  progressBar.style.setProperty('--progress-width', `${percentage}%`);
  
  // Update progress text
  progressText.textContent = `${completedTasks}/${totalTasks} tasks completed (${Math.round(percentage)}%)`;
}

// Show notification toast
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.textContent = message;
  
  const container = document.getElementById('notification-container');
  container.appendChild(notification);
  
  // Trigger animation
  setTimeout(() => notification.classList.add('show'), 10);
  
  // Remove after 3 seconds
  setTimeout(() => {
    notification.classList.remove('show');
    setTimeout(() => container.removeChild(notification), 300);
  }, 3000);
}

// Update statistics dashboard
function updateStatistics() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const totalTasks = storedTasks.length;
  const completedTasks = storedTasks.filter(t => t.completed).length;
  const activeTasks = totalTasks - completedTasks;
  const overdueTasks = storedTasks.filter(t => 
    !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
  ).length;
  const highPriorityTasks = storedTasks.filter(t => 
    !t.completed && t.priority === 'High'
  ).length;
  
  // Update stat elements
  document.getElementById('stat-total').textContent = totalTasks;
  document.getElementById('stat-active').textContent = activeTasks;
  document.getElementById('stat-completed').textContent = completedTasks;
  document.getElementById('stat-overdue').textContent = overdueTasks;
  document.getElementById('stat-high-priority').textContent = highPriorityTasks;
}

// Check for overdue tasks and show notifications
function checkOverdueTasks() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const overdueTasks = storedTasks.filter(t => 
    !t.completed && t.dueDate && new Date(t.dueDate) < new Date()
  );
  
  if (overdueTasks.length > 0) {
    showNotification(`You have ${overdueTasks.length} overdue task(s)!`, 'warning');
  }
}

// Sort tasks
function sortTasks(criteria) {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  
  let sortedTasks = [...storedTasks];
  
  switch(criteria) {
    case 'priority':
      const priorityOrder = { 'High': 1, 'Medium': 2, 'Low': 3 };
      sortedTasks.sort((a, b) => priorityOrder[a.priority] - priorityOrder[b.priority]);
      break;
    case 'dueDate':
      sortedTasks.sort((a, b) => {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        return new Date(a.dueDate) - new Date(b.dueDate);
      });
      break;
    case 'created':
      sortedTasks.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
      break;
    case 'alphabetical':
      sortedTasks.sort((a, b) => a.text.localeCompare(b.text));
      break;
  }
  
  // Update localStorage
  localStorage.setItem('tasks', JSON.stringify(sortedTasks));
  
  // Refresh display
  tasksList.innerHTML = '';
  sortedTasks.forEach(task => {
    const taskDiv = createTaskElement(task);
    tasksList.appendChild(taskDiv);
  });
  
  showNotification(`Tasks sorted by ${criteria}`, 'info');
}

// Bulk actions
function deleteAllCompleted() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const activeTasks = storedTasks.filter(t => !t.completed);
  const deletedCount = storedTasks.length - activeTasks.length;
  
  if (deletedCount === 0) {
    showNotification('No completed tasks to delete', 'info');
    return;
  }
  
  if (confirm(`Delete ${deletedCount} completed task(s)?`)) {
    localStorage.setItem('tasks', JSON.stringify(activeTasks));
    
    // Refresh display
    tasksList.innerHTML = '';
    activeTasks.forEach(task => {
      const taskDiv = createTaskElement(task);
      tasksList.appendChild(taskDiv);
    });
    
    updateProgress();
    updateStatistics();
    showNotification(`Deleted ${deletedCount} completed task(s)`, 'success');
  }
}

function markAllAsComplete() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const incompleteTasks = storedTasks.filter(t => !t.completed);
  
  if (incompleteTasks.length === 0) {
    showNotification('All tasks are already completed', 'info');
    return;
  }
  
  if (confirm(`Mark ${incompleteTasks.length} task(s) as complete?`)) {
    storedTasks.forEach(task => task.completed = true);
    localStorage.setItem('tasks', JSON.stringify(storedTasks));
    
    // Refresh display
    tasksList.innerHTML = '';
    storedTasks.forEach(task => {
      const taskDiv = createTaskElement(task);
      tasksList.appendChild(taskDiv);
    });
    
    updateProgress();
    updateStatistics();
    showNotification(`Marked ${incompleteTasks.length} task(s) as complete`, 'success');
  }
}

// Undo/Redo functionality
let taskHistory = [];
let historyIndex = -1;

function saveToHistory() {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  taskHistory = taskHistory.slice(0, historyIndex + 1);
  taskHistory.push(JSON.stringify(storedTasks));
  historyIndex++;
  
  // Limit history to 20 states
  if (taskHistory.length > 20) {
    taskHistory.shift();
    historyIndex--;
  }
}

function undo() {
  if (historyIndex > 0) {
    historyIndex--;
    const previousState = JSON.parse(taskHistory[historyIndex]);
    localStorage.setItem('tasks', JSON.stringify(previousState));
    
    // Refresh display
    tasksList.innerHTML = '';
    previousState.forEach(task => {
      const taskDiv = createTaskElement(task);
      tasksList.appendChild(taskDiv);
    });
    
    updateProgress();
    updateStatistics();
    showNotification('Undo successful', 'info');
  } else {
    showNotification('Nothing to undo', 'warning');
  }
}

function redo() {
  if (historyIndex < taskHistory.length - 1) {
    historyIndex++;
    const nextState = JSON.parse(taskHistory[historyIndex]);
    localStorage.setItem('tasks', JSON.stringify(nextState));
    
    // Refresh display
    tasksList.innerHTML = '';
    nextState.forEach(task => {
      const taskDiv = createTaskElement(task);
      tasksList.appendChild(taskDiv);
    });
    
    updateProgress();
    updateStatistics();
    showNotification('Redo successful', 'info');
  } else {
    showNotification('Nothing to redo', 'warning');
  }
}

// Duplicate task
function duplicateTask(id) {
  const storedTasks = JSON.parse(localStorage.getItem('tasks')) || [];
  const task = storedTasks.find(t => t.id === id);
  
  if (task) {
    const newTask = {
      ...task,
      id: Date.now(),
      text: task.text + ' (Copy)',
      completed: false,
      createdAt: new Date().toISOString()
    };
    
    storedTasks.push(newTask);
    localStorage.setItem('tasks', JSON.stringify(storedTasks));
    
    const taskDiv = createTaskElement(newTask);
    tasksList.appendChild(taskDiv);
    
    updateProgress();
    updateStatistics();
    showNotification('Task duplicated', 'success');
  }
}

// Keyboard shortcuts
function setupKeyboardShortcuts() {
  document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd + Z for undo
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && !e.shiftKey) {
      e.preventDefault();
      undo();
    }
    // Ctrl/Cmd + Shift + Z for redo
    if ((e.ctrlKey || e.metaKey) && e.key === 'z' && e.shiftKey) {
      e.preventDefault();
      redo();
    }
    // Ctrl/Cmd + E for export
    if ((e.ctrlKey || e.metaKey) && e.key === 'e') {
      e.preventDefault();
      exportTasks();
    }
    // Ctrl/Cmd + I for import
    if ((e.ctrlKey || e.metaKey) && e.key === 'i') {
      e.preventDefault();
      importTasks();
    }
  });
}
