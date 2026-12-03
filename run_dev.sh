#!/usr/bin/env bash

# Script de lancement VANTEX (Environnement de Développement Linux)
echo "=========================================================="
echo "         VANTEX - Compete. Trade. Win.                   "
echo "=========================================================="

# Répertoire racine du projet
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

cleanup() {
  echo ""
  echo "Arrêt des serveurs..."
  if [ -n "$BACKEND_PID" ]; then kill "$BACKEND_PID" 2>/dev/null; fi
  if [ -n "$FRONTEND_PID" ]; then kill "$FRONTEND_PID" 2>/dev/null; fi
  exit 0
}
trap cleanup SIGINT SIGTERM EXIT

# 1. Démarrage de l'API FastAPI Backend (si l'environnement Linux est installé)
if [ -x "$PROJECT_ROOT/apps/api/venv/bin/uvicorn" ]; then
  echo "[1/2] Lancement du Backend FastAPI sur http://localhost:8000..."
  export PYTHONPATH="$PROJECT_ROOT/apps/api"
  "$PROJECT_ROOT/apps/api/venv/bin/uvicorn" app.main:app --reload --port 8000 &
  BACKEND_PID=$!
else
  echo "[1/2] Backend non démarré : l'environnement venv Linux n'est pas encore configuré."
  echo "      Pour l'activer : sudo apt install -y python3.13-venv && rm -rf apps/api/venv && python3 -m venv apps/api/venv && source apps/api/venv/bin/activate && pip install -r apps/api/requirements.txt"
fi

# 2. Démarrage du Frontend
if [ -d "$PROJECT_ROOT/apps/web/node_modules" ]; then
  echo "[2/2] Lancement du Frontend React sur http://localhost:3000..."
  cd "$PROJECT_ROOT/apps/web" && npm run dev -- --port 3000 &
  FRONTEND_PID=$!
else
  echo "[2/2] Frontend : node_modules manquant. Lancement du build existant (dist)..."
  python3 -m http.server 3000 --directory "$PROJECT_ROOT/apps/web/dist" &
  FRONTEND_PID=$!
fi

echo ""
echo "VANTEX est accessible sur :"
echo "- Frontend : http://localhost:3000"
echo "- Backend API & Swagger Docs : http://localhost:8000/docs"
echo ""
echo "Appuyez sur Ctrl+C pour arrêter les serveurs."

wait
