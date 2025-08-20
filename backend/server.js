const express = require("express")
const { Pool } = require("pg")
const cors = require("cors")
const path = require("path")
require("dotenv").config()

const app = express()
const PORT = process.env.PORT || 3000

// Middleware
app.use(cors())
app.use(express.json())
app.use(express.static(path.join(__dirname, "../frontend")))

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/kanban_board",
  ssl: {
    rejectUnauthorized: false
  }
})

// Test database connection
pool.connect((err, client, release) => {
  if (err) {
    console.error("PostgreSQL connection error:", err.stack)
  } else {
    console.log("Connected to PostgreSQL")
    release()
  }
})

// API Routes

// GET /tasks - Get all tasks
app.get("/api/tasks", async (req, res) => {
  try {
    const result = await pool.query("SELECT * FROM tasks ORDER BY status, position")
    res.json(result.rows)
  } catch (error) {
    console.error("Error fetching tasks:", error)
    res.status(500).json({ error: "Failed to fetch tasks" })
  }
})

// POST /tasks - Create a new task
app.post("/api/tasks", async (req, res) => {
  try {
    const { title, description } = req.body

    if (!title || title.trim() === "") {
      return res.status(400).json({ error: "Title is required" })
    }

    const lastTaskResult = await pool.query(
      "SELECT position FROM tasks WHERE status = 'todo' ORDER BY position DESC LIMIT 1",
    )
    const position = lastTaskResult.rows.length > 0 ? lastTaskResult.rows[0].position + 1 : 0

    const result = await pool.query(
      "INSERT INTO tasks (title, description, status, position) VALUES ($1, $2, $3, $4) RETURNING *",
      [title.trim(), description ? description.trim() : "", "todo", position],
    )

    res.status(201).json(result.rows[0])
  } catch (error) {
    console.error("Error creating task:", error)
    res.status(500).json({ error: "Failed to create task" })
  }
})

// PATCH /tasks/:id - Update a task (move between columns or edit)
app.patch("/api/tasks/:id", async (req, res) => {
  const client = await pool.connect()

  try {
    await client.query("BEGIN")

    const { id } = req.params
    const { title, description, status, position } = req.body

    const taskResult = await client.query("SELECT * FROM tasks WHERE id = $1", [id])

    if (taskResult.rows.length === 0) {
      await client.query("ROLLBACK")
      return res.status(404).json({ error: "Task not found" })
    }

    const task = taskResult.rows[0]
    let updateQuery = "UPDATE tasks SET updated_at = NOW()"
    const updateValues = []
    let valueIndex = 1

    // If moving to a different status, recalculate positions
    if (status && status !== task.status) {
      const lastTaskResult = await client.query(
        "SELECT position FROM tasks WHERE status = $1 ORDER BY position DESC LIMIT 1",
        [status],
      )
      const newPosition = lastTaskResult.rows.length > 0 ? lastTaskResult.rows[0].position + 1 : 0

      updateQuery += `, status = $${valueIndex}, position = $${valueIndex + 1}`
      updateValues.push(status, newPosition)
      valueIndex += 2
    } else if (position !== undefined) {
      await client.query("UPDATE tasks SET position = position + 1 WHERE status = $1 AND position >= $2 AND id != $3", [
        task.status,
        position,
        id,
      ])

      updateQuery += `, position = $${valueIndex}`
      updateValues.push(position)
      valueIndex += 1
    }

    // Update other fields if provided
    if (title !== undefined) {
      updateQuery += `, title = $${valueIndex}`
      updateValues.push(title.trim())
      valueIndex += 1
    }
    if (description !== undefined) {
      updateQuery += `, description = $${valueIndex}`
      updateValues.push(description.trim())
      valueIndex += 1
    }

    updateQuery += ` WHERE id = $${valueIndex} RETURNING *`
    updateValues.push(id)

    const result = await client.query(updateQuery, updateValues)

    await client.query("COMMIT")
    res.json(result.rows[0])
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("Error updating task:", error)
    res.status(500).json({ error: "Failed to update task" })
  } finally {
    client.release()
  }
})

// DELETE /tasks/:id - Delete a task
app.delete("/api/tasks/:id", async (req, res) => {
  const client = await pool.connect()

  try {
    await client.query("BEGIN")

    const { id } = req.params

    const taskResult = await client.query("SELECT * FROM tasks WHERE id = $1", [id])

    if (taskResult.rows.length === 0) {
      await client.query("ROLLBACK")
      return res.status(404).json({ error: "Task not found" })
    }

    const task = taskResult.rows[0]

    await client.query("DELETE FROM tasks WHERE id = $1", [id])

    await client.query("UPDATE tasks SET position = position - 1 WHERE status = $1 AND position > $2", [
      task.status,
      task.position,
    ])

    await client.query("COMMIT")
    res.json({ message: "Task deleted successfully" })
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("Error deleting task:", error)
    res.status(500).json({ error: "Failed to delete task" })
  } finally {
    client.release()
  }
})

// Serve frontend
app.get("*", (req, res) => {
  res.sendFile(path.join(__dirname, "../frontend/index.html"))
})

app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`)
})
