from flask import Flask, request, jsonify, send_from_directory
from flask_cors import CORS
import json
import os
import time
import uuid

BASE_DIR = os.path.dirname(__file__)
app = Flask(__name__, static_folder=BASE_DIR, static_url_path='')
CORS(app)

DATA_FILE = os.path.join(BASE_DIR, 'data.json')

QUIZ_QUESTIONS = [
    {
        "id": 1,
        "category": "Science",
        "question": "What is the chemical symbol for Gold?",
        "options": ["Gd", "Au", "Ag", "Go"],
        "answer": 1,
        "points": 10
    },
    {
        "id": 2,
        "category": "Science",
        "question": "How many bones are in the adult human body?",
        "options": ["196", "206", "216", "226"],
        "answer": 1,
        "points": 10
    },
    {
        "id": 3,
        "category": "Geography",
        "question": "Which is the largest ocean on Earth?",
        "options": ["Atlantic", "Indian", "Arctic", "Pacific"],
        "answer": 3,
        "points": 10
    },
    {
        "id": 4,
        "category": "History",
        "question": "In which year did World War II end?",
        "options": ["1943", "1944", "1945", "1946"],
        "answer": 2,
        "points": 10
    },
    {
        "id": 5,
        "category": "Technology",
        "question": "What does CPU stand for?",
        "options": ["Central Processing Unit", "Computer Personal Unit", "Central Program Utility", "Core Processing Unit"],
        "answer": 0,
        "points": 10
    },
    {
        "id": 6,
        "category": "Mathematics",
        "question": "What is the value of π (pi) to 2 decimal places?",
        "options": ["3.12", "3.14", "3.16", "3.18"],
        "answer": 1,
        "points": 10
    },
    {
        "id": 7,
        "category": "Science",
        "question": "Which planet is known as the Red Planet?",
        "options": ["Venus", "Jupiter", "Saturn", "Mars"],
        "answer": 3,
        "points": 10
    },
    {
        "id": 8,
        "category": "Literature",
        "question": "Who wrote 'Romeo and Juliet'?",
        "options": ["Charles Dickens", "William Shakespeare", "Jane Austen", "Mark Twain"],
        "answer": 1,
        "points": 10
    },
    {
        "id": 9,
        "category": "Technology",
        "question": "What does HTML stand for?",
        "options": ["Hyper Text Markup Language", "High Text Machine Language", "Hyper Transfer Markup Language", "Home Tool Markup Language"],
        "answer": 0,
        "points": 10
    },
    {
        "id": 10,
        "category": "Geography",
        "question": "What is the capital of Japan?",
        "options": ["Seoul", "Beijing", "Tokyo", "Bangkok"],
        "answer": 2,
        "points": 10
    }
]

def load_data():
    if os.path.exists(DATA_FILE):
        try:
            with open(DATA_FILE, 'r') as f:
                return json.load(f)
        except:
            pass
    return {"leaderboard": [], "sessions": {}}

def save_data(data):
    with open(DATA_FILE, 'w') as f:
        json.dump(data, f, indent=2)

# Serve frontend
@app.route('/')
def index():
    return send_from_directory(BASE_DIR, 'index.html')

@app.route('/static/<path:path>')
def static_files(path):
    return send_from_directory(BASE_DIR, path)

# API Routes
@app.route('/api/questions', methods=['GET'])
def get_questions():
    questions_safe = []
    for q in QUIZ_QUESTIONS:
        questions_safe.append({
            "id": q["id"],
            "category": q["category"],
            "question": q["question"],
            "options": q["options"],
            "points": q["points"]
        })
    return jsonify({"questions": questions_safe, "total": len(questions_safe)})

@app.route('/api/start', methods=['POST'])
def start_session():
    data = request.get_json()
    name = data.get('name', '').strip()
    if not name:
        return jsonify({"error": "Name is required"}), 400
    if len(name) > 30:
        return jsonify({"error": "Name too long (max 30 chars)"}), 400

    session_id = str(uuid.uuid4())
    store = load_data()
    store["sessions"][session_id] = {
        "name": name,
        "started_at": time.time(),
        "answers": {},
        "completed": False
    }
    save_data(store)
    return jsonify({"session_id": session_id, "name": name, "total_questions": len(QUIZ_QUESTIONS)})

@app.route('/api/submit', methods=['POST'])
def submit_answers():
    data = request.get_json()
    session_id = data.get('session_id')
    answers = data.get('answers', {})

    if not session_id:
        return jsonify({"error": "Session ID required"}), 400

    store = load_data()
    session = store["sessions"].get(session_id)
    if not session:
        return jsonify({"error": "Session not found"}), 404
    if session.get("completed"):
        return jsonify({"error": "Quiz already submitted"}), 400

    score = 0
    results = []
    for q in QUIZ_QUESTIONS:
        qid = str(q["id"])
        user_answer = answers.get(qid)
        correct = q["answer"]
        is_correct = user_answer == correct
        if is_correct:
            score += q["points"]
        results.append({
            "id": q["id"],
            "question": q["question"],
            "your_answer": user_answer,
            "correct_answer": correct,
            "correct_answer_text": q["options"][correct],
            "your_answer_text": q["options"][user_answer] if user_answer is not None else "Not answered",
            "is_correct": is_correct,
            "points": q["points"] if is_correct else 0,
            "category": q["category"]
        })

    time_taken = round(time.time() - session["started_at"])
    session["answers"] = answers
    session["score"] = score
    session["time_taken"] = time_taken
    session["completed"] = True
    session["completed_at"] = time.time()

    # Add to leaderboard
    entry = {
        "name": session["name"],
        "score": score,
        "time_taken": time_taken,
        "total": len(QUIZ_QUESTIONS) * 10,
        "percentage": round((score / (len(QUIZ_QUESTIONS) * 10)) * 100),
        "completed_at": time.time()
    }
    store["leaderboard"].append(entry)
    store["leaderboard"].sort(key=lambda x: (-x["score"], x["time_taken"]))
    store["leaderboard"] = store["leaderboard"][:100]  # Keep top 100

    save_data(store)

    rank = next((i+1 for i, e in enumerate(store["leaderboard"])
                 if e["name"] == session["name"] and e["score"] == score), None)

    return jsonify({
        "score": score,
        "total": len(QUIZ_QUESTIONS) * 10,
        "percentage": round((score / (len(QUIZ_QUESTIONS) * 10)) * 100),
        "time_taken": time_taken,
        "results": results,
        "rank": rank
    })

@app.route('/api/leaderboard', methods=['GET'])
def get_leaderboard():
    store = load_data()
    return jsonify({"leaderboard": store["leaderboard"][:20]})

@app.route('/api/health', methods=['GET'])
def health():
    return jsonify({"status": "ok", "message": "Quiz Platform API running"})

if __name__ == '__main__':
    print("\n🚀 Quiz Platform Backend starting...")
    print("📍 Server: http://localhost:5000")
    print("📋 API Docs: http://localhost:5000/api/health\n")
    app.run(debug=True, host='0.0.0.0', port=5000)
