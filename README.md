# Assist — AI Assistant (MERN Stack)

A clean, minimal AI assistant UI connected to Google Workspace. Built with React + Tailwind (frontend) and Node/Express (backend), with a plug-in point for your Python AI notebook.

---

## Project Structure

```
project/
├── client/                   # React frontend
│   ├── public/
│   │   └── index.html
│   ├── src/
│   │   ├── components/
│   │   │   ├── MessageBubble.jsx    # Chat message bubbles
│   │   │   ├── TypingIndicator.jsx  # Animated loading state
│   │   │   └── PromptInput.jsx      # Input bar + suggestions
│   │   ├── pages/
│   │   │   └── ChatPage.jsx         # Main chat page
│   │   ├── services/
│   │   │   └── api.js               # Axios API service
│   │   ├── App.js
│   │   └── index.css                # Global styles + animations
│   ├── package.json
│   └── tailwind.config.js
│
├── server/                   # Node + Express backend
│   ├── routes/
│   │   └── prompt.js               # POST /api/prompt (mock → AI)
│   ├── server.js
│   ├── package.json
│   └── .env.example
│
├── ai/
│   └── assistant.ipynb       # Your existing Python AI notebook
│
└── package.json              # Root: concurrent dev scripts
```

---

# Assist — AI Assistant (Local Setup)

## Prerequisites
- Node.js (v18+)
- Python 3.14
- A Google Cloud project with Gmail + Calendar APIs enabled
- `credentials.json` downloaded from Google Cloud Console

---

## Folder Structure
```
project/
├── ai/
│   ├── langgraph_db_backend.py
│   ├── main.py
│   ├── credentials.json        ← you provide this
│   └── token.json              ← auto-generated on first login
├── server/
│   ├── routes/prompt.js
│   └── server.js
└── client/
    └── src/
```

---

## 1. Python AI Service

### Install dependencies
```bash
cd ai
pip install fastapi uvicorn langgraph langchain-groq langchain-core langchain-community tavily-python google-auth google-auth-oauthlib google-api-python-client python-dotenv langgraph-checkpoint-sqlite
```

### Create `.env` file inside `ai/`
```
GROQ_API_KEY=your_groq_api_key
TAVILY_API_KEY=your_tavily_api_key
```

### Run
```bash
uvicorn main:app --reload --port 8000
```

> **First run only:** A browser window will open for Google OAuth. Sign in once and `token.json` will be saved automatically.

---

## 2. Node Backend

### Install dependencies
```bash
cd server
npm install
```

### Run
```bash
npm run dev
```

Runs on `http://localhost:5001`

---

## 3. React Frontend

### Install dependencies
```bash
cd client
npm install
```

### Run
```bash
npm start
```

Runs on `http://localhost:3000`

---

## Running Everything

You need **3 terminals** open at the same time:

| Terminal | Command | URL |
|---|---|---|
| 1 | `cd ai && uvicorn main:app --reload --port 8000` | http://localhost:8000 |
| 2 | `cd server && npm run dev` | http://localhost:5001 |
| 3 | `cd client && npm start` | http://localhost:3000 |

Then open **http://localhost:3000** in your browser.

---

## What It Can Do
- ✉️ Send emails via Gmail
- 📅 Create Google Calendar events
- 📝 Draft and edit emails before sending
- 📈 Fetch live stock prices
- 🔍 Search the web
- 💬 Remembers full conversation history (stored in `chatbot.db`)
