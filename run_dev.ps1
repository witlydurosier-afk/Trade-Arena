# Script de lancement VANTEX (Environnement de Développement)

Write-Host "==========================================================" -ForegroundColor Red
Write-Host "         VANTEX - Compete. Trade. Win.                   " -ForegroundColor White
Write-Host "==========================================================" -ForegroundColor Red

# 1. Démarrage de l'API FastAPI Backend
Write-Host "[1/2] Lancement du Backend FastAPI sur http://localhost:8000..." -ForegroundColor Yellow
$env:PYTHONPATH="apps/api"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; `$env:PYTHONPATH='apps/api'; apps/api/venv/Scripts/uvicorn app.main:app --reload --port 8000"

# 2. Démarrage du Frontend React Vite
Write-Host "[2/2] Lancement du Frontend React sur http://localhost:3000..." -ForegroundColor Yellow
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot/apps/web'; npm run dev"

Write-Host "VANTEX est en cours d'exécution !" -ForegroundColor Green
Write-Host "Frontend : http://localhost:3000" -ForegroundColor Cyan
Write-Host "Backend API & Swagger Docs : http://localhost:8000/docs" -ForegroundColor Cyan
