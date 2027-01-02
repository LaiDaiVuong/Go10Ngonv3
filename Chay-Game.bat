@echo off
setlocal
cd /d "%~dp0" || exit /b 1
curl.exe --noproxy "*" -fsS --max-time 2 http://localhost:3000/README.md 2>nul | findstr /L /C:"Chay-Game.bat" >nul
if not errorlevel 1 (
  echo Go10Ngon dang chay tren http://localhost:3000/
  start "" "http://localhost:3000/"
  exit /b 0
)
where npm.cmd >nul 2>&1
if errorlevel 1 (
  echo Can cai Node.js kem npm de chay game.
  pause
  exit /b 1
)
if not exist "node_modules\.bin\vite.cmd" (
  call npm.cmd ci --no-audit --no-fund
  if errorlevel 1 (
    echo Khong cai duoc thu vien. Hay kiem tra ket noi mang.
    pause
    exit /b 1
  )
)
echo Go10Ngon - http://localhost:3000/
echo Giu cua so nay khi choi. Nhan Ctrl+C de dung.
call npm.cmd run dev -- --host localhost --port 3000 --strictPort --open
if errorlevel 1 (
  echo Neu cong 3000 dang ban, kiem tra http://localhost:3000/ truoc khi chay lai.
  pause
  exit /b 1
)
