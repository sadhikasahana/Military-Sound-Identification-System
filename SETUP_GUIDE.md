# Audio Detection System - Complete Setup & Troubleshooting Guide

## Overview

This guide will help you set up and run the Military Sound Identification System with the integrated multilabel_model.keras.

## Quick Start (5 Minutes)

### Step 1: Install Dependencies

**Backend (Python):**

```bash
pip install -r requirements.txt
```

**Frontend (Node.js):**

```bash
npm install
```

### Step 2: Verify Setup

Run the verification tool to check all components:

```bash
python verify_setup.py
```

This will check:

- ✓ Python installation
- ✓ All required packages
- ✓ Model file location
- ✓ Node.js and npm
- ✓ Environment configuration
- ✓ API connectivity (if running)

### Step 3: Start the System

**Terminal 1 - Backend API:**

```bash
python audio_detection_api.py
```

Expected output:

```
============================================================
Starting Audio Detection API Server
============================================================
INFO:     Uvicorn running on http://0.0.0.0:8000
✓ Server startup successful - Model loaded
```

**Terminal 2 - Frontend:**

```bash
npm run dev
```

Expected output:

```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

### Step 4: Open in Browser

Go to: **http://localhost:5173**

Click "START LISTENING" and grant microphone access.

---

## Troubleshooting

### Problem 1: "Cannot connect to API"

**Symptoms:**

- Frontend shows: "Cannot connect to API at http://localhost:8000"
- Red error message in browser

**Solutions:**

1. **Backend not running:**
   - Make sure Terminal 1 is running `python audio_detection_api.py`
   - Check for error messages in the terminal

2. **Wrong API endpoint:**
   - Check `.env` file has: `VITE_API_ENDPOINT=http://localhost:8000`
   - Restart frontend if you changed `.env`

3. **Port 8000 in use:**
   - Run on different port: `python audio_detection_api.py 8001`
   - Update `.env`: `VITE_API_ENDPOINT=http://localhost:8001`

4. **Firewall/network issue:**
   - Try accessing http://localhost:8000/health directly in browser
   - Should see JSON response with status

---

### Problem 2: "Model not loaded"

**Symptoms:**

- Backend logs show: "Error: Model not loaded"
- API endpoint shows `model_loaded: false`

**Solutions:**

1. **Model file missing:**
   - Check if `models/multilabel_model.keras` exists
   - Run: `dir models\`
   - If missing, restore from `public/model.weights.h5` or rebuild

2. **Wrong model path:**
   - Edit `audio_detection_api.py` line ~40
   - Update MODEL_PATH to correct location
   - Ensure path uses forward slashes or double backslashes

3. **TensorFlow not installed:**
   - Run: `pip install -r requirements.txt`
   - Or specifically: `pip install tensorflow==2.15.0`

4. **Model file corrupted:**
   - Delete `.keras` file and rebuild from training data
   - Or restore from backup

---

### Problem 3: "No audio output / No detections"

**Symptoms:**

- Click "Start Listening" but no detections appear
- Waveform shows data but no predictions

**Solutions:**

1. **Microphone not permitted:**
   - Check browser permission for microphone
   - Look for permission popup
   - Check browser settings (Privacy → Microphone)

2. **Audio format issue:**
   - Check JavaScript console for errors (F12)
   - Look for: "Error processing audio" messages
   - Verify librosa can load WAV files

3. **Confidence too low:**
   - Model requires >30% confidence (see `.env`: VITE_MIN_CONFIDENCE_THRESHOLD)
   - Test with clear audio samples (gunshot, drone, etc.)
   - Check predictions in API response

4. **Model accuracy issue:**
   - Model may need retraining with your audio
   - Check `models/training_history.json` for metrics
   - Run test: `python test_api.py`

---

### Problem 4: "ModuleNotFoundError: No module named..."

**Symptoms:**

- Python error when running API
- Example: `ModuleNotFoundError: No module named 'fastapi'`

**Solutions:**

1. **Install all dependencies:**

   ```bash
   pip install -r requirements.txt
   ```

2. **Check Python version:**

   ```bash
   python --version
   # Should be 3.8 or higher
   ```

3. **Use virtual environment (recommended):**
   ```bash
   python -m venv venv
   venv\Scripts\activate  # Windows
   # or: source venv/bin/activate  # Linux/Mac
   pip install -r requirements.txt
   python audio_detection_api.py
   ```

---

### Problem 5: "npm: command not found"

**Symptoms:**

- Terminal error: `npm: command not found` or `'npm' is not recognized`

**Solutions:**

1. **Install Node.js:**
   - Download from https://nodejs.org/ (LTS version)
   - Install and restart terminal

2. **Add to PATH:**
   - Windows: Reinstall Node.js and select "Add to PATH"
   - Linux/Mac: Check `~/.bashrc` or `~/.zshrc`

3. **Verify installation:**
   ```bash
   node --version
   npm --version
   ```

---

## Testing the Complete System

### Automated Test

```bash
python test_api.py
```

This will:

- ✓ Test `/health` endpoint
- ✓ Test `/config` endpoint
- ✓ Create and test with sample audio
- ✓ Display prediction results

### Manual Test with cURL (Windows PowerShell)

```powershell
# Check API health
Invoke-WebRequest http://localhost:8000/health | ConvertFrom-Json

# Get config
Invoke-WebRequest http://localhost:8000/config | ConvertFrom-Json

# Send audio file (requires test_audio.wav)
$form = @{
    file = Get-Item 'test_audio.wav'
}
Invoke-WebRequest -Uri http://localhost:8000/predict -Form $form
```

### Manual Test with cURL (Linux/Mac)

```bash
# Check API health
curl http://localhost:8000/health

# Get config
curl http://localhost:8000/config

# Send audio file
curl -X POST -F "file=@test_audio.wav" http://localhost:8000/predict
```

---

## Advanced Configuration

### Change Detection Sensitivity

Edit `.env`:

```env
# Lower value = more detections (more false positives)
# Higher value = fewer detections (fewer false positives)
VITE_MIN_CONFIDENCE_THRESHOLD=0.3  # Range: 0.0 - 1.0
```

### Change API Port

Run backend on different port:

```bash
python audio_detection_api.py 9000
```

Update `.env`:

```env
VITE_API_ENDPOINT=http://localhost:9000
```

### Enable Debug Logging

Edit `audio_detection_api.py`, change line ~18:

```python
logging.basicConfig(level=logging.DEBUG)  # More detailed logs
```

### Use Different Model

Edit `audio_detection_api.py`, line ~40:

```python
MODEL_PATH = r'path/to/your/model.keras'
```

---

## Performance Optimization

### Reduce Inference Latency

Edit `src/hooks/useAudioDetection.ts`, line ~260:

```typescript
// Lower number = faster inference but less audio data
recordingIntervalRef.current = setInterval(runInference, 500); // Instead of 1000ms
```

### Reduce Memory Usage

Edit `audio_detection_api.py`, line ~49:

```python
DURATION = 3  # Instead of 6 seconds (lighter processing)
```

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Web Browser                              │
│  ┌────────────────────────────────────────────────────────┐ │
│  │         React Frontend (Vite + TypeScript)             │ │
│  │  - Microphone Input (Web Audio API)                    │ │
│  │  - Audio Waveform Display                              │ │
│  │  - Detection Log & Radar                               │ │
│  └───────────────────────┬────────────────────────────────┘ │
└────────────────────────┬─────────────────────────────────────┘
                         │ HTTP Requests
                         ▼
┌─────────────────────────────────────────────────────────────┐
│         FastAPI Backend (Python)                            │
│  ┌────────────────────────────────────────────────────────┐ │
│  │  /health      - Check API status                       │ │
│  │  /config      - Get model configuration                │ │
│  │  /predict     - Single audio file inference            │ │
│  │  /predict_batch - Multiple files inference             │ │
│  └────────────────┬─────────────────────────────────────┘ │
│                   │                                        │
│  ┌────────────────▼─────────────────────────────────────┐ │
│  │        Audio Processing (librosa)                    │ │
│  │  - WAV decode                                        │ │
│  │  - Mel spectrogram computation                       │ │
│  │  - Normalization                                     │ │
│  └────────────────┬─────────────────────────────────────┘ │
│                   │                                        │
│  ┌────────────────▼─────────────────────────────────────┐ │
│  │     TensorFlow Model Inference                       │ │
│  │  - Load multilabel_model.keras                       │ │
│  │  - Predict: drone, gunshot, jetplane, vehicle       │ │
│  │  - Return confidence scores                          │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
                         ▲
                         │ Model File
┌─────────────────────┬──┴───────────────────────────────────┐
│  models/multilabel_model.keras (trained on audio data)     │
└──────────────────────────────────────────────────────────────┘
```

---

## File Structure

```
.
├── audio_detection_api.py       # Backend FastAPI server
├── requirements.txt              # Python dependencies
├── .env                          # Environment configuration
├── verify_setup.py              # System verification tool
├── start_backend.bat            # Windows: Start backend
├── start_frontend.bat           # Windows: Start frontend
├── test_api.py                  # API testing script
├── models/
│   └── multilabel_model.keras   # Trained Keras model
├── public/
│   └── model.weights.h5         # Model weights backup
└── src/
    ├── hooks/
    │   └── useAudioDetection.ts # React hook for audio capture
    ├── lib/
    │   ├── audioProcessor.ts    # Audio processing utilities
    │   └── utils.ts             # General utilities
    └── pages/
        └── Index.tsx            # Main application component
```

---

## Getting Help

### Check Logs

**Backend logs:**

- Look at terminal running `python audio_detection_api.py`
- Search for ERROR or WARNING messages
- Enable DEBUG mode for more details

**Frontend logs:**

- Open browser DevTools (F12)
- Check Console tab for JavaScript errors
- Check Network tab for failed requests

### Common Issues

| Issue              | Check              | Fix                                   |
| ------------------ | ------------------ | ------------------------------------- |
| API not responding | Terminal running?  | `python audio_detection_api.py`       |
| Model not found    | File exists?       | Check `models/multilabel_model.keras` |
| No npm packages    | Run `npm install`  | `npm install`                         |
| Wrong port         | Check `.env`       | Update `VITE_API_ENDPOINT`            |
| Microphone blocked | Browser permission | Check browser settings                |

---

## System Requirements

| Component  | Requirement                          |
| ---------- | ------------------------------------ |
| Python     | 3.8+                                 |
| Node.js    | 16+                                  |
| RAM        | 4GB minimum (8GB recommended)        |
| GPU        | Optional (CUDA for faster inference) |
| Disk       | 500MB minimum                        |
| Microphone | Yes (for audio capture)              |

---

## Next Steps

1. ✅ Run `python verify_setup.py`
2. ✅ Start backend: `python audio_detection_api.py`
3. ✅ Start frontend: `npm run dev`
4. ✅ Open http://localhost:5173
5. ✅ Click "START LISTENING"
6. ✅ Make sounds to test detection

---

## Additional Resources

- **FastAPI Docs:** http://localhost:8000/docs (when backend is running)
- **Swagger UI:** http://localhost:8000/redoc
- **Vite Docs:** https://vitejs.dev/
- **TensorFlow Docs:** https://tensorflow.org/

---

**Last Updated:** 2024
**Version:** 1.0.0
