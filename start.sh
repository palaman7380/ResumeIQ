#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"
BACKEND="$ROOT/backend"
FRONTEND="$ROOT/frontend"
if [ ! -d "$BACKEND/venv" ]; then
  python3 -m venv "$BACKEND/venv"
fi
source "$BACKEND/venv/bin/activate"
python -m pip install --upgrade pip
python -m pip install -r "$BACKEND/requirements.txt"
if [ ! -f "$BACKEND/.env" ]; then
  cp "$BACKEND/.env.example" "$BACKEND/.env"
  echo "Created backend/.env. Add your Gemini API key, then run ./start.sh again."
  open "$BACKEND/.env" 2>/dev/null || true
  exit 0
fi
cd "$BACKEND"
python manage.py migrate
python manage.py check
( cd "$FRONTEND" && python3 -m http.server 5500 ) & FRONT_PID=$!
python manage.py runserver 127.0.0.1:8000 & DJANGO_PID=$!
cleanup(){ kill "$FRONT_PID" "$DJANGO_PID" 2>/dev/null || true; }
trap cleanup EXIT INT TERM
sleep 2
open "http://127.0.0.1:5500/index.html" 2>/dev/null || true
wait "$DJANGO_PID"
