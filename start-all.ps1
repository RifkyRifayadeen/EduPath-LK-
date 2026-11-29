$ErrorActionPreference = "Stop"
$root = $PSScriptRoot

Write-Host "Starting EduPath LK - backend, AI engine, and frontend..." -ForegroundColor Cyan

Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; npm start"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\ai-engine'; python app.py"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root'; npm run dev"

Write-Host "Three windows opened: backend (4000), AI engine (5001), frontend (5173/5175)." -ForegroundColor Green
Write-Host "Open the frontend URL shown in its window once it's ready." -ForegroundColor Green
