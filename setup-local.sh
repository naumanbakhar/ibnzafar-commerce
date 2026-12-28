#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r backend/requirements.txt
python backend/init_local_env.py
cd backend
python manage.py migrate
python manage.py seed_demo
python manage.py seed_assistant
echo 'Choose your administrator email, username and password.'
python manage.py createsuperuser
echo 'Visit http://127.0.0.1:8000/ and http://127.0.0.1:8000/admin/'
echo 'For general AI questions: install Ollama and pull qwen3:4b (see AI-ASSISTANT.md). Catalog fallback is available without it.'
python manage.py runserver
