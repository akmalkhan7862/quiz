#!/bin/bash
echo ""
echo "⚡ QuizSpark — Starting server..."
echo ""

# Kill any existing instance
pkill -f "quiz-platform/backend/app.py" 2>/dev/null

cd "$(dirname "$0")/backend"
python app.py
