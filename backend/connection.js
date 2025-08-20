const { Pool } = require("pg")
require("dotenv").config()

const pool = new Pool({
  connectionString: process.env.DATABASE_URL || "postgresql://localhost:5432/kanban_board",
  ssl: process.env.NODE_ENV === "production" ? { rejectUnauthorized: false } : false,
})

const sampleTasks = [
  {
    title: "Design homepage mockup",
    description: "Create wireframes and visual design for the new homepage",
    status: "todo",
    position: 0,
  },
  {
    title: "Set up development environment",
    description: "Install Node.js, PostgreSQL, and configure project structure",
    status: "in-progress",
    position: 0,
  },
  {
    title: "Write project documentation",
    description: "Create README and API documentation",
    status: "done",
    position: 0,
  },
  {
    title: "Implement user authentication",
    description: "Add login and registration functionality",
    status: "todo",
    position: 1,
  },
  {
    title: "Code review session",
    description: "Review pull requests and provide feedback",
    status: "done",
    position: 1,
  },
]

async function seedDatabase() {
  const client = await pool.connect()

  try {
    await client.query("BEGIN")

    await client.query("DELETE FROM tasks")
    console.log("Cleared existing tasks")

    for (const task of sampleTasks) {
      await client.query("INSERT INTO tasks (title, description, status, position) VALUES ($1, $2, $3, $4)", [
        task.title,
        task.description,
        task.status,
        task.position,
      ])
    }

    await client.query("COMMIT")
    console.log("Sample tasks inserted successfully")
  } catch (error) {
    await client.query("ROLLBACK")
    console.error("Error seeding database:", error)
  } finally {
    client.release()
    await pool.end()
  }
}

seedDatabase()
