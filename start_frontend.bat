@echo off
REM Start Frontend Development Server
REM This script starts the Vite React frontend

echo ============================================================
echo  Military Sound Identification System - Frontend
echo ============================================================
echo.

REM Check if Node.js is installed
node --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js 16+ from https://nodejs.org/
    pause
    exit /b 1
)

echo [1/3] Checking Node.js installation...
node --version

echo.
echo [2/3] Checking npm packages...
if not exist "node_modules" (
    echo Installing npm packages...
    npm install
    if %errorlevel% neq 0 (
        echo Error: Failed to install npm packages
        pause
        exit /b 1
    )
) else (
    echo npm packages already installed
)

echo.
echo [3/3] Starting Vite Development Server...
echo.
echo ============================================================
echo  Frontend will be available at: http://localhost:5173
echo  Press CTRL+C to stop the server
echo ============================================================
echo.

npm run dev

pause
