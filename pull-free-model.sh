#!/usr/bin/env bash
set -euo pipefail
if ! command -v ollama >/dev/null 2>&1; then
  echo "Install Ollama from https://ollama.com/download first."
  exit 1
fi
if ! ollama list >/dev/null 2>&1; then
  echo "Start Ollama in a separate terminal: OLLAMA_NO_CLOUD=1 OLLAMA_HOST=127.0.0.1:11434 ollama serve"
  exit 1
fi
echo "Downloading the local Qwen3 4B model; approximately 2.5 GB."
ollama pull qwen3:4b
ollama list
echo "Set model qwen3:4b in Django Admin → Chatbot → AI assistant settings."
