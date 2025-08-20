class KanbanBoard {
  constructor() {
    this.tasks = []
    this.draggedTask = null
    this.editingTask = null

    this.init()
  }

  async init() {
    this.setupEventListeners()
    await this.loadTasks()
    this.updateTaskCounts()
  }

  setupEventListeners() {
    // Add task button
    document.getElementById("add-task-btn").addEventListener("click", () => {
      this.showModal()
    })

    // Modal events
    document.getElementById("close-modal").addEventListener("click", () => {
      this.hideModal()
    })

    document.getElementById("cancel-btn").addEventListener("click", () => {
      this.hideModal()
    })

    document.getElementById("task-form").addEventListener("submit", (e) => {
      this.handleTaskSubmit(e)
    })

    // Close modal when clicking outside
    document.getElementById("task-modal").addEventListener("click", (e) => {
      if (e.target.id === "task-modal") {
        this.hideModal()
      }
    })

    // Search functionality
    document.getElementById("search-input").addEventListener("input", (e) => {
      this.filterTasks(e.target.value)
    })

    document.getElementById("clear-search").addEventListener("click", () => {
      document.getElementById("search-input").value = ""
      this.filterTasks("")
    })

    // Setup drag and drop for columns
    this.setupDragAndDrop()

    // Keyboard shortcuts
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        this.hideModal()
      }
      if (e.ctrlKey && e.key === "k") {
        e.preventDefault()
        document.getElementById("search-input").focus()
      }
    })
  }

  setupDragAndDrop() {
    const columns = document.querySelectorAll(".task-list")

    columns.forEach((column) => {
      column.addEventListener("dragover", (e) => {
        e.preventDefault()
        column.parentElement.classList.add("drag-over")
      })

      column.addEventListener("dragleave", (e) => {
        if (!column.contains(e.relatedTarget)) {
          column.parentElement.classList.remove("drag-over")
        }
      })

      column.addEventListener("drop", (e) => {
        e.preventDefault()
        column.parentElement.classList.remove("drag-over")

        if (this.draggedTask) {
          const newStatus = column.parentElement.dataset.status
          const dropY = e.clientY
          const newPosition = this.calculateDropPosition(column, dropY)

          this.moveTask(this.draggedTask.id, newStatus, newPosition)
        }
      })
    })
  }

  calculateDropPosition(column, dropY) {
    const tasks = [...column.querySelectorAll(".task-card:not(.dragging)")]
    let position = 0

    for (let i = 0; i < tasks.length; i++) {
      const taskRect = tasks[i].getBoundingClientRect()
      const taskMiddle = taskRect.top + taskRect.height / 2

      if (dropY > taskMiddle) {
        position = i + 1
      } else {
        break
      }
    }

    return position
  }

  showModal(task = null) {
    const modal = document.getElementById("task-modal")
    const modalTitle = document.getElementById("modal-title")
    const titleInput = document.getElementById("task-title")
    const descriptionInput = document.getElementById("task-description")

    if (task) {
      modalTitle.textContent = "Edit Task"
      titleInput.value = task.title
      descriptionInput.value = task.description
      this.editingTask = task
    } else {
      modalTitle.textContent = "Add New Task"
      titleInput.value = ""
      descriptionInput.value = ""
      this.editingTask = null
    }

    modal.classList.add("show")
    titleInput.focus()
  }

  hideModal() {
    const modal = document.getElementById("task-modal")
    modal.classList.remove("show")
    this.editingTask = null
  }

  async handleTaskSubmit(e) {
    e.preventDefault()

    const title = document.getElementById("task-title").value.trim()
    const description = document.getElementById("task-description").value.trim()

    if (!title) {
      alert("Title is required")
      return
    }

    try {
      if (this.editingTask) {
        await this.updateTask(this.editingTask.id, { title, description })
      } else {
        await this.createTask({ title, description })
      }

      this.hideModal()
      await this.loadTasks()
      this.updateTaskCounts()
    } catch (error) {
      console.error("Error saving task:", error)
      alert("Failed to save task. Please try again.")
    }
  }

  async loadTasks() {
    try {
      const response = await fetch("https://todo-task-backend-bksz.onrender.com/api/tasks")
      if (!response.ok) throw new Error("Failed to fetch tasks")

      this.tasks = await response.json()
      this.renderTasks()
    } catch (error) {
      console.error("Error loading tasks:", error)
      alert("Failed to load tasks. Please refresh the page.")
    }
  }

  async createTask(taskData) {
    const response = await fetch("https://todo-task-backend-bksz.onrender.com/api/tasks", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(taskData),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Failed to create task")
    }

    return response.json()
  }

  async updateTask(taskId, updates) {
    const response = await fetch(`https://todo-task-backend-bksz.onrender.com/api/tasks/${taskId}`, {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(updates),
    })

    if (!response.ok) {
      const error = await response.json()
      throw new Error(error.error || "Failed to update task")
    }

    return response.json()
  }

  async deleteTask(taskId) {
    if (!confirm("Are you sure you want to delete this task?")) {
      return
    }

    try {
      const response = await fetch(`https://todo-task-backend-bksz.onrender.com/api/tasks/${taskId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.error || "Failed to delete task")
      }

      await this.loadTasks()
      this.updateTaskCounts()
    } catch (error) {
      console.error("Error deleting task:", error)
      alert("Failed to delete task. Please try again.")
    }
  }

  async moveTask(taskId, newStatus, newPosition) {
    try {
      await this.updateTask(taskId, { status: newStatus, position: newPosition })
      await this.loadTasks()
      this.updateTaskCounts()
    } catch (error) {
      console.error("Error moving task:", error)
      alert("Failed to move task. Please try again.")
    }
  }

  renderTasks() {
    const columns = {
      todo: document.getElementById("todo-list"),
      "in-progress": document.getElementById("in-progress-list"),
      done: document.getElementById("done-list"),
    }

    // Clear all columns
    Object.values(columns).forEach((column) => {
      column.innerHTML = ""
    })

    // Group tasks by status and sort by position
    const tasksByStatus = {
      todo: [],
      "in-progress": [],
      done: [],
    }

    this.tasks.forEach((task) => {
      if (tasksByStatus[task.status]) {
        tasksByStatus[task.status].push(task)
      }
    })

    // Sort tasks by position within each status
    Object.keys(tasksByStatus).forEach((status) => {
      tasksByStatus[status].sort((a, b) => a.position - b.position)
    })

    // Render tasks in each column
    Object.keys(tasksByStatus).forEach((status) => {
      const column = columns[status]
      tasksByStatus[status].forEach((task) => {
        const taskElement = this.createTaskElement(task)
        column.appendChild(taskElement)
      })
    })
  }

  createTaskElement(task) {
    const taskCard = document.createElement("div")
    taskCard.className = "task-card"
    taskCard.draggable = true
    taskCard.dataset.taskId = task.id

    const createdDate = new Date(task.createdAt).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    })

    taskCard.innerHTML = `
            <div class="task-header">
                <div class="task-title">${this.escapeHtml(task.title)}</div>
                <div class="task-actions">
                    <button class="btn btn-danger" onclick="kanban.deleteTask('${task.id}')">×</button>
                </div>
            </div>
            ${task.description ? `<div class="task-description">${this.escapeHtml(task.description)}</div>` : ""}
            <div class="task-meta">
                <span class="task-date">Created: ${createdDate}</span>
            </div>
        `

    // Add drag event listeners
    taskCard.addEventListener("dragstart", (e) => {
      this.draggedTask = task
      taskCard.classList.add("dragging")
      e.dataTransfer.effectAllowed = "move"
    })

    taskCard.addEventListener("dragend", () => {
      taskCard.classList.remove("dragging")
      this.draggedTask = null
    })

    // Add double-click to edit
    taskCard.addEventListener("dblclick", () => {
      this.showModal(task)
    })

    return taskCard
  }

  filterTasks(searchTerm) {
    const taskCards = document.querySelectorAll(".task-card")
    const term = searchTerm.toLowerCase()

    taskCards.forEach((card) => {
      const title = card.querySelector(".task-title").textContent.toLowerCase()
      const description = card.querySelector(".task-description")
      const descText = description ? description.textContent.toLowerCase() : ""

      if (title.includes(term) || descText.includes(term)) {
        card.classList.remove("hidden")
      } else {
        card.classList.add("hidden")
      }
    })

    // Update counts after filtering
    this.updateTaskCounts()
  }

  updateTaskCounts() {
    const visibleTasks = {
      todo: document.querySelectorAll("#todo-list .task-card:not(.hidden)").length,
      "in-progress": document.querySelectorAll("#in-progress-list .task-card:not(.hidden)").length,
      done: document.querySelectorAll("#done-list .task-card:not(.hidden)").length,
    }

    document.getElementById("todo-count").textContent = visibleTasks["todo"]
    document.getElementById("in-progress-count").textContent = visibleTasks["in-progress"]
    document.getElementById("done-count").textContent = visibleTasks["done"]
  }

  escapeHtml(text) {
    const div = document.createElement("div")
    div.textContent = text
    return div.innerHTML
  }
}

// Initialize the Kanban board when the page loads
let kanban
document.addEventListener("DOMContentLoaded", () => {
  kanban = new KanbanBoard()
})
