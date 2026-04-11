# Military Sound Identification System - Model Integration Guide

## Overview

The frontend has been successfully integrated with your trained Keras model for real-time audio classification. The system uses a Python backend API for model inference and sends predictions to the React frontend.

## Architecture

```
Microphone Audio Input
        ↓
Browser Audio API (MediaStream)
        ↓
Frontend (React/TypeScript)
        ↓
[HTTP/REST API Call]
        ↓
Python Backend (FastAPI)
        ↓
Keras Model (Inference)
        ↓
JSON Response (Predictions)
        ↓
Frontend UI Update
```

## Components

### 1. Frontend (React)

- **File**: `src/hooks/useAudioDetection.ts`
- **Functionality**:
  - Captures audio from microphone using Web Audio API
  - Sends audio to backend API for processing
  - Displays predictions with threat levels
  - Real-time amplitude analysis

### 2. Backend API (Python/FastAPI)

- **File**: `audio_detection_api.py`
- **Endpoints**:
  - `GET /health` - Check API status
  - `GET /config` - Get model configuration
  - `POST /predict` - Predict class from single audio file
  - `POST /predict_batch` - Predict from multiple files

### 3. Model

- **Type**: Keras deep learning model (Conv2D + Bidirectional GRU)
- **Input**: Mel-spectrogram (128x259x1)
- **Output**: 4-class classification (drone, gunshot, jetplane, vehicle)
- **Location**: `models/multilabel_model.keras`

## Prerequisites

### Python Requirements

```
tensorflow >= 2.13
librosa >= 0.10
fastapi >= 0.104
uvicorn >= 0.24
python-multipart >= 0.0.6
numpy >= 1.24
scipy >= 1.11
```

### Node/Frontend Requirements

```
React 18+
TypeScript 4.5+
TensorFlow.js (included for future browser-side inference)
```

## Setup Instructions

### 1. Install Python Backend Dependencies

```bash
pip install tensorflow librosa fastapi uvicorn python-multipart
```

Or using the prepared installation:

```bash
pip install fastapi uvicorn[standard] python-multipart
```

(TensorFlow and librosa should already be installed from your model training)

### 2. Start the Backend API

Open a terminal and run:

```bash
cd s:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System

# Start the API server on port 8000
python audio_detection_api.py

# Or specify a custom port:
python audio_detection_api.py 8001
```

You should see output like:

```
INFO:     Uvicorn running on http://0.0.0.0:8000 (Press CTRL+C to quit)
```

### 3. Configure Frontend API Endpoint

The frontend defaults to `http://localhost:8000`. To change this:

**Option A: Environment Variable**
Create a `.env` file in your project root:

```
VITE_API_ENDPOINT=http://localhost:8000
```

**Option B: Modify the hook**
Edit `src/hooks/useAudioDetection.ts`:

```typescript
const API_ENDPOINT = "http://your-api-url:8000";
```

### 4. Start the Frontend Development Server

In another terminal:

```bash
cd s:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System

npm run dev
```

The frontend will start on `http://localhost:5173`

## Usage

1. Open the frontend in your browser
2. Click "Start Listening"
3. Grant microphone permissions when prompted
4. Speak or play audio sounds
5. The system will capture audio periodically and send it to the backend for classification
6. Results appear in the detection log with:
   - Sound type (drone, gunshot, jetplane, vehicle)
   - Confidence score
   - Estimated distance
   - Threat level (low, medium, high, critical)

## API Usage Examples

### Check API Health

```bash
curl http://localhost:8000/health
```

### Get Model Configuration

```bash
curl http://localhost:8000/config
```

### Make a Prediction

```bash
curl -X POST -F "file=@audio.wav" http://localhost:8000/predict
```

### Python Example

```python
import requests

files = {'file': open('audio.wav', 'rb')}
response = requests.post('http://localhost:8000/predict', files=files)
print(response.json())
```

### JavaScript/Fetch Example

```javascript
const formData = new FormData();
formData.append("file", audioBlob, "audio.wav");

const response = await fetch("http://localhost:8000/predict", {
  method: "POST",
  body: formData,
});

const result = await response.json();
console.log(result);
```

## Response Format

### Success Response

```json
{
  "success": true,
  "top_prediction": {
    "class": "gunshot",
    "confidence": 0.95
  },
  "all_predictions": [
    { "class": "gunshot", "confidence": 0.95 },
    { "class": "drone", "confidence": 0.03 },
    { "class": "vehicle", "confidence": 0.01 },
    { "class": "jetplane", "confidence": 0.01 }
  ],
  "audio_info": {
    "duration_seconds": 6.0,
    "sample_rate": 22050
  }
}
```

## Model Details

### Input Specifications

- **Sample Rate**: 22,050 Hz
- **Duration**: 6 seconds
- **Audio Format**: Mono WAV
- **Preprocessing**: Mel-spectrogram with normalization

### Post-Processing

- Mel-spectrogram: 128 mel bands
- FFT Size: 2048
- Hop Length: 512
- Normalization: Mean = -57.35743, Std = 22.001173

### Classes and Threat Levels

- **Drone**: Low-Medium threat (presence detection)
- **Gunshot**: Critical threat (confidence > 70%)
- **Jetplane**: Medium-High threat (loud aircraft)
- **Vehicle**: Low-Medium threat (ground movement)

## Deployment

### Production Setup with Gunicorn

```bash
pip install gunicorn

gunicorn -w 4 -b 0.0.0.0:8000 --timeout 120 audio_detection_api:app
```

### Docker Setup (Optional)

Create a `Dockerfile`:

```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY audio_detection_api.py .
CMD ["uvicorn", "audio_detection_api:app", "--host", "0.0.0.0", "--port", "8000"]
```

### CORS Configuration

For production, update CORS settings in `audio_detection_api.py`:

```python
app.add_middleware(
    CORSMiddleware,
    allow_origins=["https://yourdomain.com"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)
```

## Troubleshooting

### API Connection Error

- Ensure the backend is running on the correct port
- Check firewall settings
- Verify `VITE_API_ENDPOINT` environment variable

### CORS Error

- The API includes CORS headers for development
- For production, configure proper `allow_origins`

### Model Not Loading

- Ensure `models/multilabel_model.keras` exists
- Check Python path and TensorFlow installation
- Run `convert_model_to_tfjs.py` to prepare model files

### Slow Predictions

- Increase the time interval between predictions (currently 1 second)
- Consider implementing batch processing
- Profile with `@app.middleware` timing

### Audio Quality Issues

- Check microphone permissions
- Verify sample rate is 22,050 Hz
- Ensure audio duration is at least 6 seconds

## Performance Optimization

### Frontend

- Reduce detection frequency (change interval in `useAudioDetection.ts`)
- Implement audio buffering
- Use Web Workers for heavy processing

### Backend

- Enable GPU support (if available)
- Implement request queuing
- Add caching for repeated predictions
- Use batch processing for multiple files

## Future Enhancements

1. **Browser-side Inference**: Convert model to ONNX format for client-side prediction
2. **Real-time Streaming**: WebSocket support for continuous audio
3. **Model Quantization**: Reduce model size for faster inference
4. **Ensemble Methods**: Combine multiple models for improved accuracy
5. **Uncertainty Estimation**: Add confidence calibration

## Files Generated

- `audio_detection_api.py` - FastAPI backend server
- `convert_model_to_tfjs.py` - Model conversion script
- `src/hooks/useAudioDetection.ts` - Updated React hook with API integration
- `src/lib/audioProcessor.ts` - Audio processing utilities (for future use)
- `public/model/` - Model configuration files

## Support

For issues or questions:

1. Check the troubleshooting section above
2. Review API logs and console errors
3. Verify model file integrity
4. Test API endpoints with curl or Postman

## References

- [TensorFlow.js Documentation](https://www.tensorflow.org/js)
- [FastAPI Documentation](https://fastapi.tiangolo.com)
- [Librosa Documentation](https://librosa.org)
- [Web Audio API](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API)
