# ⚡ QuizSpark — Quiz Platform with Leaderboard

A full-stack quiz web app built with **Python (Flask)** backend and a clean **light-themed** frontend.

---

## 🚀 Quick Start

### 1. Install Dependencies
```bash
pip install flask flask-cors
```

### 2. Run the Server
```bash
cd backend
python app.py
```

### 3. Open in Browser
```
http://localhost:5000
```

---

## 📁 Project Structure

```
quiz-platform/
├── backend/
│   ├── app.py          # Flask REST API + session & leaderboard logic
│   └── data.json       # Auto-generated persistent storage (sessions + leaderboard)
├── frontend/
│   ├── templates/
│   │   └── index.html  # Single-page app shell
│   └── static/
│       ├── css/
│       │   └── style.css   # Light theme, responsive design
│       └── js/
│           └── app.js      # Quiz logic, API calls, screen routing
├── start.sh            # One-click startup script
└── README.md           # You are here
```

---

## 🧩 Features

- **10 questions** across 5 categories: Science, Geography, History, Technology, Mathematics
- **Session-based** quiz flow — each player gets a unique UUID session
- **Live score tracker** during the quiz
- **Answer security** — correct answers are never sent to the frontend
- **Double-submit protection** — sessions can only be submitted once
- **Results screen** — animated score ring, per-question breakdown, rank
- **Leaderboard** — top 20 players ranked by score, then time taken
- **Persistent storage** via local `data.json`

---

## 🔌 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/health` | Server health check |
| `GET` | `/api/questions` | Fetch all 10 questions (no answers) |
| `POST` | `/api/start` | Start a new session `{ "name": "Alice" }` |
| `POST` | `/api/submit` | Submit answers `{ "session_id": "...", "answers": { "1": 2, ... } }` |
| `GET` | `/api/leaderboard` | Top 20 players |

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Backend | Python 3, Flask, Flask-CORS |
| Frontend | Vanilla HTML/CSS/JS |
| Storage | JSON file (no database needed) |
| Fonts | Plus Jakarta Sans, DM Mono (Google Fonts) |

---

## 📦 Requirements

- Python 3.8+
- `flask`
- `flask-cors`

Install with:
```bash
pip install flask flask-cors
```

---

## 🧪 Running Tests

The backend includes a built-in validation suite. Run from the `backend/` directory:

```bash
python -c "
from app import app, QUIZ_QUESTIONS
c = app.test_client()
r = c.get('/api/health')
print('Status:', r.get_json())
"
```

---

## 📝 Notes

- All quiz data is stored in `backend/data.json` — delete it to reset the leaderboard.
- The leaderboard keeps a maximum of 100 all-time entries.
- Player names are capped at 30 characters.
