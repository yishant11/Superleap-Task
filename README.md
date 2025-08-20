# Mini Kanban Board

A simple, responsive Kanban board application built with vanilla JavaScript, Node.js, Express, and PostgreSQL. Features drag-and-drop functionality, task management, and real-time persistence.

## Features

### Core Features
- ✅ Add tasks with title (required) and description (optional)
- ✅ Drag & drop tasks between columns (Todo, In Progress, Done)
- ✅ Reorder tasks within columns
- ✅ Delete tasks from any column
- ✅ Persistent storage with PostgreSQL
- ✅ Responsive design (desktop and mobile)
- ✅ Show creation date on task cards

### Nice-to-Have Features Implemented
- ✅ **Search/Filter**: Search across all columns by title or description
- ✅ **Edit Task**: Double-click any task to edit title and description

### Additional Features
- Task counters for each column
- Keyboard shortcuts (Ctrl+K for search, Escape to close modal)
- Smooth animations and hover effects
- Accessible design with proper ARIA labels
- Mobile-optimized touch interactions

## Tech Stack

**Frontend:**
- Vanilla HTML5, CSS3, JavaScript (ES6+)
- No frameworks or build tools required

**Backend:**
- Node.js with Express.js
- PostgreSQL with native pg driver
- CORS enabled for cross-origin requests

## Project Structure

\`\`\`
mini-kanban-board/
├── frontend/
│   ├── index.html          # Main HTML file
│   ├── styles.css          # All CSS styles
│   └── script.js           # Frontend JavaScript logic
├── backend/
│   ├── server.js           # Express server and API routes
│   └── seed.js             # Database seeding script
├── package.json            # Node.js dependencies
├── .env.example            # Environment variables template
└── README.md               # This file
\`\`\`

## How to Run Locally

### Prerequisites
- Node.js (v14 or higher)
- PostgreSQL (local installation or cloud service)

### Setup Instructions

1. **Clone the repository**
   \`\`\`bash
   git clone <repository-url>
   cd mini-kanban-board
   \`\`\`

2. **Install dependencies**
   \`\`\`bash
   npm install
   \`\`\`

3. **Set up environment variables**
   \`\`\`bash
   cp .env.example .env
   \`\`\`
   Edit `.env` and update the PostgreSQL connection string if needed:
   \`\`\`
   PORT=3000
   DATABASE_URL=postgresql://localhost:5432/kanban_board
   NODE_ENV=development
   \`\`\`

4. **Set up PostgreSQL database**
   - **Local PostgreSQL**: Create a database named `kanban_board` and run the schema:
     \`\`\`bash
     createdb kanban_board
     psql kanban_board < schema.sql
     \`\`\`
   - **Cloud PostgreSQL**: Use your cloud connection string in `.env`

5. **Seed the database (optional)**
   \`\`\`bash
   npm run seed
   \`\`\`

6. **Start the server**
   \`\`\`bash
   npm start
   # or for development with auto-restart:
   npm run dev
   \`\`\`

7. **Open the application**
   Navigate to `http://localhost:3000` in your browser

## API Endpoints

The application provides a RESTful API:

- `GET /api/tasks` - Retrieve all tasks
- `POST /api/tasks` - Create a new task
- `PATCH /api/tasks/:id` - Update a task (move between columns or edit content)
- `DELETE /api/tasks/:id` - Delete a task

## Data Model & Key Decisions

### PostgreSQL Schema
\`\`\`sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title TEXT NOT NULL,
    description TEXT,
    status TEXT NOT NULL CHECK (status IN ('todo', 'in-progress', 'done')),
    position INTEGER NOT NULL,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
\`\`\`

### Key Design Decisions

1. **Positioning Strategy**: Each task has a `position` field scoped to its status column. When tasks are moved or reordered, positions are recalculated to maintain order.

2. **Drag & Drop Implementation**: Uses HTML5 Drag and Drop API with visual feedback. Calculates drop position based on mouse Y coordinate relative to existing tasks.

3. **State Management**: Frontend maintains a local copy of tasks for fast rendering, with immediate API calls for PostgreSQL persistence. No complex state management library needed.

4. **Responsive Design**: CSS Grid for desktop (3 columns), switches to single column stack on mobile. Touch-friendly interactions on mobile devices.

5. **Search Implementation**: Client-side filtering for instant results. Searches both title and description fields with case-insensitive matching.

## Trade-offs & Limitations

### Current Limitations
1. **No Real-time Sync**: Changes aren't reflected across multiple browser tabs/users
2. **No Undo/Redo**: Actions are immediately persisted without undo capability
3. **Basic Error Handling**: Limited retry logic for failed API calls
4. **No User Authentication**: Single shared board for all users
5. **No Task Categories/Labels**: Tasks only have title and description
6. **No Due Dates**: No time-based task management features

### Trade-offs Made
1. **Simplicity over Features**: Chose vanilla JS over frameworks for simplicity
2. **Client-side Search**: Faster UX but doesn't scale with large datasets
3. **Immediate Persistence**: Better data safety but no offline capability
4. **Position Recalculation**: Ensures data consistency but requires more database operations

## What I'd Do Next

### Short-term Improvements
1. **Real-time Sync**: Implement WebSocket or Server-Sent Events for multi-user support
2. **Offline Support**: Add service worker and IndexedDB caching
3. **Better Error Handling**: Retry logic, optimistic updates, and better user feedback
4. **Keyboard Navigation**: Full keyboard accessibility for drag & drop
5. **Task Categories**: Add color-coded labels or categories

### Long-term Enhancements
1. **User Authentication**: Multi-user support with personal boards
2. **Team Collaboration**: Shared boards with real-time collaboration
3. **Advanced Features**: Due dates, attachments, comments, time tracking
4. **Analytics**: Task completion metrics and productivity insights
5. **Mobile App**: Native mobile application with push notifications
6. **Integration**: Connect with external tools (GitHub, Slack, etc.)

## Browser Support

- Chrome/Edge 88+
- Firefox 85+
- Safari 14+
- Mobile browsers with touch support

## License

MIT License - feel free to use this project as a starting point for your own Kanban board!
