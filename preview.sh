#!/usr/bin/env bash
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
echo "Lancement du serveur HTTP pour le dossier dist sur http://localhost:3000..."
python3 -m http.server 3000 --directory "$PROJECT_ROOT/apps/web/dist"
