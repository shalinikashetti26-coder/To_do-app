// DOM Elements
const currentDateEl = document.getElementById("current-date");
const themeToggleBtn = document.getElementById("theme-toggle");
const themeIcon = document.getElementById("theme-icon");
const taskForm = document.getElementById("task-form");
const taskInput = document.getElementById("task-input");
const taskDateInput = document.getElementById("task-date");
const taskPriorityInput = document.getElementById("task-priority");
const taskListEl = document.getElementById("task-list");
const emptyStateEl = document.getElementById("empty-state");
const progressPercentEl = document.getElementById("progress-percent");
const progressFillEl = document.getElementById("progress-fill");
const completedCountEl = document.getElementById("completed-count");
const totalCountEl = document.getElementById("total-count");
const filterBtns = document.querySelectorAll(".filter-btn");
const clearCompletedBtn = document.getElementById("clear-completed");

// Application State
let tasks = JSON.parse(localStorage.getItem("taskflow_tasks")) || [];
let currentFilter = "all";
let editingTaskId = null;

// 1. Display Current Date
function renderDate() {
  const now = new Date();
  const options = { weekday: "long", year: "numeric", month: "short", day: "numeric" };
  currentDateEl.textContent = now.toLocaleDateString(undefined, options);

  // Default due date input to today's date
  const yyyy = now.getFullYear();
  const mm = String(now.getMonth() + 1).padStart(2, "0");
  const dd = String(now.getDate()).padStart(2, "0");
  taskDateInput.value = `${yyyy}-${mm}-${dd}`;
}

// 2. Theme Management (Light / Dark Mode saved in localStorage)
function initTheme() {
  const savedTheme = localStorage.getItem("taskflow_theme") || "light";
  document.documentElement.setAttribute("data-theme", savedTheme);
  themeIcon.textContent = savedTheme === "dark" ? "☀️" : "🌙";
}

themeToggleBtn.addEventListener("click", () => {
  const currentTheme = document.documentElement.getAttribute("data-theme");
  const newTheme = currentTheme === "dark" ? "light" : "dark";
  document.documentElement.setAttribute("data-theme", newTheme);
  localStorage.setItem("taskflow_theme", newTheme);
  themeIcon.textContent = newTheme === "dark" ? "☀️" : "🌙";
});

// 3. Save Tasks to localStorage & Update Progress
function saveAndRender() {
  localStorage.setItem("taskflow_tasks", JSON.stringify(tasks));
  updateProgress();
  renderTasks();
}

function updateProgress() {
  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const percent = total === 0 ? 0 : Math.round((completed / total) * 100);

  progressPercentEl.textContent = `${percent}%`;
  progressFillEl.style.width = `${percent}%`;
  completedCountEl.textContent = `${completed} Completed`;
  totalCountEl.textContent = `${total} Total`;
}

// 4. Add Task
taskForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const text = taskInput.value.trim();
  if (!text) return;

  const newTask = {
    id: Date.now().toString(),
    text,
    dueDate: taskDateInput.value || "No due date",
    priority: taskPriorityInput.value,
    completed: false,
    createdAt: new Date().toLocaleDateString()
  };

  tasks.unshift(newTask);
  taskInput.value = "";
  saveAndRender();
});

// 5. Toggle Task Completion (Checkbox)
function toggleTask(id) {
  tasks = tasks.map((task) =>
    task.id === id ? { ...task, completed: !task.completed } : task
  );
  saveAndRender();
}

// 6. Delete Task Permanently (with exit animation)
function deleteTask(id, listItemEl) {
  listItemEl.classList.add("removing");
  setTimeout(() => {
    tasks = tasks.filter((task) => task.id !== id);
    if (editingTaskId === id) editingTaskId = null;
    saveAndRender();
  }, 240);
}

// 7. Update / Edit Task
function startEdit(id) {
  editingTaskId = id;
  renderTasks();
}

function saveEdit(id, newText) {
  const trimmed = newText.trim();
  if (trimmed) {
    tasks = tasks.map((task) =>
      task.id === id ? { ...task, text: trimmed } : task
    );
  }
  editingTaskId = null;
  saveAndRender();
}

// 8. Filter & Clear Completed
filterBtns.forEach((btn) => {
  btn.addEventListener("click", () => {
    filterBtns.forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    currentFilter = btn.dataset.filter;
    renderTasks();
  });
});

clearCompletedBtn.addEventListener("click", () => {
  tasks = tasks.filter((task) => !task.completed);
  saveAndRender();
});

// 9. Render Task List
function renderTasks() {
  taskListEl.innerHTML = "";

  const filteredTasks = tasks.filter((task) => {
    if (currentFilter === "active") return !task.completed;
    if (currentFilter === "completed") return task.completed;
    return true;
  });

  if (filteredTasks.length === 0) {
    emptyStateEl.classList.remove("hidden");
    return;
  }
  emptyStateEl.classList.add("hidden");

  filteredTasks.forEach((task) => {
    const li = document.createElement("li");
    li.className = `task-item ${task.completed ? "completed" : ""}`;

    const isEditing = editingTaskId === task.id;

    li.innerHTML = `
      <div class="task-left">
        <input
          type="checkbox"
          class="task-checkbox"
          ${task.completed ? "checked" : ""}
          aria-label="Mark task completed"
        />
        <div class="task-details">
          ${
            isEditing
              ? `<input type="text" class="edit-input" value="${escapeHtml(task.text)}" />`
              : `<div class="task-title">${escapeHtml(task.text)}</div>`
          }
          <div class="task-meta">
            <span class="badge ${task.priority}">${task.priority}</span>
            <span>Due: ${task.dueDate}</span>
            <span>Added: ${task.createdAt}</span>
          </div>
        </div>
      </div>
      <div class="task-actions">
        ${
          isEditing
            ? `<button class="action-btn save">Save</button>`
            : `<button class="action-btn edit">Edit</button>`
        }
        <button class="action-btn delete">Delete</button>
      </div>
    `;

    // Checkbox event
    const checkbox = li.querySelector(".task-checkbox");
    checkbox.addEventListener("change", () => toggleTask(task.id));

    // Edit / Save events
    if (isEditing) {
      const editInput = li.querySelector(".edit-input");
      const saveBtn = li.querySelector(".save");
      editInput.focus();

      saveBtn.addEventListener("click", () => saveEdit(task.id, editInput.value));
      editInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") saveEdit(task.id, editInput.value);
        if (e.key === "Escape") {
          editingTaskId = null;
          renderTasks();
        }
      });
    } else {
      const editBtn = li.querySelector(".edit");
      editBtn.addEventListener("click", () => startEdit(task.id));
    }

    // Delete event
    const deleteBtn = li.querySelector(".delete");
    deleteBtn.addEventListener("click", () => deleteTask(task.id, li));

    taskListEl.appendChild(li);
  });
}

// Prevent XSS when rendering user input
function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

// Initialize App
renderDate();
initTheme();
updateProgress();
renderTasks();