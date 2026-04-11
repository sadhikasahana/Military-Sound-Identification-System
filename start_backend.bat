@echo off
REM Start Backend API Server
REM This script starts the FastAPI backend for audio detection

echo ============================================================
echo  Military Sound Identification System - Backend Server
echo ============================================================
echo.

REM Check if Python is installed
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo Error: Python is not installed or not in PATH
    echo Please install Python 3.8+ and add it to PATH
    pause
    exit /b 1
)

echo [1/4] Checking Python installation...
python --version

echo.
echo [2/4] Checking dependencies...
pip list | findstr fastapi >nul 2>&1
if %errorlevel% neq 0 (
    echo.
    echo Installing required packages...
    pip install -r requirements.txt
    if %errorlevel% neq 0 (
        echo Error: Failed to install requirements
        pause
        exit /b 1
    )
    echo Dependencies installed!
) else (
    echo Dependencies already installed
)

echo.
echo [3/4] Checking model file...
if exist "models\multilabel_model.keras" (
    echo Model found: models\multilabel_model.keras
) else (
    echo Warning: Model file not found at models\multilabel_model.keras
    echo Please ensure the model file is in the correct location
)

echo.
echo [4/4] Starting FastAPI Server...
echo.
echo ============================================================
echo  Server will be available at: http://0.0.0.0:8000
echo  API Docs: http://localhost:8000/docs
echo  Press CTRL+C to stop the server
echo ============================================================
echo.

python audio_detection_api.py

pause
