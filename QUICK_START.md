# Quick Start Guide - Model Integration

## In 3 Minutes

### Terminal 1: Start the Backend API

```bash
cd s:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System
python audio_detection_api.py
```

Expected output:

```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

### Terminal 2: Start the Frontend

```bash
cd s:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System
npm run dev
```

Expected output:

```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
```

### Open in Browser

Go to: **http://localhost:5173**

Click "Start Listening" and grant microphone access.

---

## What Just Happened?

1. ✅ Backend API loaded your trained Keras model
2. ✅ Frontend connects to the API
3. ✅ Audio is captured from your microphone
4. ✅ Every second, audio is sent to the API for classification
5. ✅ Results appear in the detection log

---

## Test the API

In a 3rd terminal:

```bash
cd s:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System
python test_api.py
```

---

## Model Makes Predictions On

- **Drone** - Detected by audio spectral patterns
- **Gunshot** - High-frequency impulse sounds
- **Jetplane** - Sustained high-frequency engine noise
- **Vehicle** - Low-frequency rumbling

---

## Architecture

```
Microphone → Browser Audio API → FastAPI Backend → Keras Model → JSON Response → UI Display
```

---

## Configuration

Edit `.env` to change the API endpoint:

```
VITE_API_ENDPOINT=http://localhost:8000
```

---

## Full Setup

Run the automated setup (Windows):

```bash
setup.bat
```

---

## Next Steps

- Review `MODEL_INTEGRATION_GUIDE.md` for detailed info
- Check `audio_detection_api.py` for API endpoints
- Examine `src/hooks/useAudioDetection.ts` for frontend integration

---

## Troubleshooting

**API won't start?**

- Python not found: Install Python 3.8+
- TensorFlow issues: `pip install tensorflow librosa`

**Frontend shows error?**

- API not running: Start backend first
- Wrong port: Check `VITE_API_ENDPOINT` in `.env`

**Microphone access denied?**

- Check browser permissions
- Try a different browser
- Ensure HTTPS in production

---

## Key Files

| File                             | Purpose                        |
| -------------------------------- | ------------------------------ |
| `audio_detection_api.py`         | Backend server with model      |
| `src/hooks/useAudioDetection.ts` | Frontend audio/API integration |
| `test_api.py`                    | API test suite                 |
| `MODEL_INTEGRATION_GUIDE.md`     | Full documentation             |

---

**You're all set! Enjoy your integrated audio detection system.** 🎵🔊
