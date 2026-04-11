@echo off
REM Setup script for Military Sound Identification System with Model Integration
REM This script sets up both frontend and backend

echo.
echo ========================================================
echo Military Sound Identification System - Setup
echo ========================================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if errorlevel 1 (
    echo Error: Python is not installed or not in PATH
    echo Please install Python 3.8+ from https://www.python.org/
    pause
    exit /b 1
)

REM Check if Node.js is installed
node --version >nul 2>&1
if errorlevel 1 (
    echo Error: Node.js is not installed or not in PATH
    echo Please install Node.js from https://nodejs.org/
    pause
    exit /b 1
)

echo ✓ Python and Node.js found
echo.

REM Get the directory where this script is located
set SCRIPT_DIR=%~dp0

echo Installing Python dependencies...
echo.

REM Install Python packages
python -m pip install --upgrade pip
python -m pip install fastapi uvicorn python-multipart

if errorlevel 1 (
    echo Error: Failed to install Python packages
    pause
    exit /b 1
)

echo ✓ Python dependencies installed
echo.

echo Installing Node.js dependencies...
echo.

REM Install npm packages
call npm install

if errorlevel 1 (
    echo Error: Failed to install Node.js packages
    pause
    exit /b 1
)

echo ✓ Node.js dependencies installed
echo.

REM Create .env file if it doesn't exist
if not exist ".env" (
    echo Creating .env file from example...
    copy ".env.example" ".env"
    echo ✓ Created .env file
    echo   Edit it to configure API endpoint and other settings
)

echo.
echo ========================================================
echo Setup Complete!
echo ========================================================
echo.
echo Next steps:
echo.
echo 1. Start the Backend API:
echo    python audio_detection_api.py
echo.
echo 2. In a separate terminal, start the Frontend:
echo    npm run dev
echo.
echo 3. Open your browser to http://localhost:5173
echo.
echo For detailed setup instructions, see:
echo    MODEL_INTEGRATION_GUIDE.md
echo.

pause
