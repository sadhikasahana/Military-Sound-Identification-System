"""
FastAPI backend for audio model predictions
This server handles audio processing and model inference
"""

from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
import tensorflow as tf
import numpy as np
import io
import librosa
import json
from typing import Dict, List, Optional
import uvicorn
import logging
import os
from pathlib import Path

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# Initialize FastAPI
app = FastAPI(
    title="Audio Detection API",
    description="Military Sound Identification System - Audio Detection Backend",
    version="1.0.0"
)

# Add CORS middleware to allow requests from frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configuration
# Support both absolute paths and relative paths
MODEL_PATH = os.getenv(
    'MODEL_PATH',
    r'S:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System\models\multilabel_model.keras'
)

# Try alternative path if model not found
ALTERNATIVE_MODEL_PATH = 'models/multilabel_model.keras'

CLASSES = ['drone', 'gunshot', 'jetplane', 'vehicle']

# Audio processing configuration
SR = 22050
DURATION = 6
SAMPLES = SR * DURATION
N_MELS = 128
N_FFT = 2048
HOP_LENGTH = 512
NORM_MEAN = -57.35743
NORM_STD = 22.001173

# Global model
model: Optional[tf.keras.Model] = None
model_loaded = False
model_error: Optional[str] = None

def find_model_path() -> Optional[str]:
    """Find the model file in various possible locations"""
    paths_to_try = [
        MODEL_PATH,
        ALTERNATIVE_MODEL_PATH,
        'public/model.keras',
        'models/multilabel_model.keras'
    ]
    
    for path in paths_to_try:
        if os.path.exists(path):
            logger.info(f"Found model at: {path}")
            return path
    
    return None

def load_model():
    """Load the Keras model"""
    global model, model_loaded, model_error
    try:
        # Find model path
        actual_model_path = find_model_path()
        
        if not actual_model_path:
            error_msg = f"Model not found. Tried paths: {[MODEL_PATH, ALTERNATIVE_MODEL_PATH]}"
            logger.error(error_msg)
            model_error = error_msg
            return None
        
        logger.info(f"Loading model from {actual_model_path}")
        model = tf.keras.models.load_model(actual_model_path, compile=False)
        
        # Log model info
        logger.info(f"Model loaded successfully")
        logger.info(f"Model input shape: {model.input_shape}")
        logger.info(f"Model output shape: {model.output_shape}")
        
        model_loaded = True
        model_error = None
        return model
    except Exception as e:
        error_msg = f"Failed to load model: {str(e)}"
        logger.error(error_msg)
        model_error = error_msg
        model_loaded = False
        return None

def compute_mel_spectrogram(audio: np.ndarray, sr: int = SR) -> np.ndarray:
    """Compute mel spectrogram from audio"""
    try:
        # Compute mel spectrogram
        mel_spec = librosa.feature.melspectrogram(
            y=audio,
            sr=sr,
            n_mels=N_MELS,
            n_fft=N_FFT,
            hop_length=HOP_LENGTH,
            fmin=20,
            fmax=sr // 2
        )
        
        # Convert to dB scale
        mel_spec_db = librosa.power_to_db(mel_spec, ref=np.max)
        
        return mel_spec_db
    except Exception as e:
        logger.error(f"Error computing mel spectrogram: {e}")
        raise

def preprocess_audio(audio_data: bytes) -> Dict:
    """Preprocess audio file"""
    try:
        # Load audio from bytes
        audio_io = io.BytesIO(audio_data)
        
        # Try to load with librosa
        try:
            audio, sr = librosa.load(audio_io, sr=SR, duration=DURATION, mono=True)
        except Exception as e:
            logger.warning(f"Standard librosa load failed: {e}, retrying...")
            audio_io.seek(0)  # Reset stream
            audio, sr = librosa.load(audio_io, sr=SR, mono=True)
        
        logger.debug(f"Loaded audio: shape={audio.shape}, sr={sr}")
        
        # Pad or trim to fixed length
        if len(audio) < SAMPLES:
            audio = np.pad(audio, (0, SAMPLES - len(audio)), mode='constant')
            logger.debug(f"Padded audio to length: {len(audio)}")
        else:
            audio = audio[:SAMPLES]
            logger.debug(f"Trimmed audio to length: {len(audio)}")
        
        # Compute mel spectrogram
        mel_spec = compute_mel_spectrogram(audio, sr)
        logger.debug(f"Mel spectrogram shape: {mel_spec.shape}")
        
        # Normalize
        mel_spec_normalized = (mel_spec - NORM_MEAN) / NORM_STD
        
        # Add channel dimension and batch dimension
        # Shape: (1, n_mels, n_frames, 1)
        mel_spec_input = np.expand_dims(np.expand_dims(mel_spec_normalized, axis=0), axis=-1)
        logger.debug(f"Final input shape: {mel_spec_input.shape}")
        
        return {
            'mel_spec': mel_spec_input,
            'audio_length': len(audio),
            'original_shape': mel_spec.shape,
            'sample_rate': sr
        }
    except Exception as e:
        error_msg = f"Error preprocessing audio: {str(e)}"
        logger.error(error_msg)
        raise ValueError(error_msg)

@app.on_event("startup")
async def startup_event():
    """Load model on startup"""
    logger.info("=" * 60)
    logger.info("Starting Audio Detection API Server")
    logger.info("=" * 60)
    load_model()
    if model_loaded:
        logger.info("✓ Server startup successful - Model loaded")
    else:
        logger.warning("⚠ Server startup incomplete - Model failed to load")
        logger.warning(f"Error: {model_error}")

@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "model_loaded": model_loaded,
        "model_error": model_error,
        "classes": CLASSES,
        "audio_config": {
            "sample_rate": SR,
            "duration": DURATION,
            "n_mels": N_MELS
        }
    }

@app.get("/")
async def root():
    """Root endpoint with API information"""
    return {
        "name": "Audio Detection API",
        "version": "1.0.0",
        "status": "running",
        "endpoints": {
            "health": "/health",
            "config": "/config",
            "predict": "/predict",
            "predict_batch": "/predict_batch"
        },
        "model_loaded": model_loaded
    }

@app.get("/config")
async def get_config():
    """Get model configuration"""
    return {
        "classes": CLASSES,
        "sample_rate": SR,
        "duration": DURATION,
        "n_mels": N_MELS,
        "n_fft": N_FFT,
        "hop_length": HOP_LENGTH,
        "normalization": {
            "mean": NORM_MEAN,
            "std": NORM_STD
        }
    }

@app.post("/predict")
async def predict(file: UploadFile = File(...)):
    """
    Predict sound class from audio file
    
    Args:
        file: Audio file (.wav, .mp3, etc.)
    
    Returns:
        Predictions with class probabilities
    """
    if not model_loaded or model is None:
        raise HTTPException(
            status_code=503, 
            detail=f"Model not loaded. Error: {model_error}"
        )
    
    try:
        if not file.filename:
            raise ValueError("File must have a filename")
        
        logger.debug(f"Processing file: {file.filename}")
        
        # Read audio file
        audio_data = await file.read()
        
        if len(audio_data) == 0:
            raise ValueError("Uploaded file is empty")
        
        logger.debug(f"File size: {len(audio_data)} bytes")
        
        # Preprocess audio
        processed = preprocess_audio(audio_data)
        mel_spec_input = processed['mel_spec']
        
        logger.debug(f"Running inference on shape: {mel_spec_input.shape}")
        
        # Run inference
        predictions = model.predict(mel_spec_input, verbose=0)
        
        # Get top predictions
        confidences = predictions[0].tolist()
        top_idx = np.argmax(confidences)
        top_class = CLASSES[top_idx]
        top_confidence = confidences[top_idx]
        
        logger.info(f"Prediction for {file.filename}: {top_class} ({top_confidence:.4f})")
        
        # Sort all predictions
        all_predictions = [
            {
                "class": CLASSES[i],
                "confidence": float(confidences[i])
            }
            for i in range(len(CLASSES))
        ]
        all_predictions.sort(key=lambda x: x["confidence"], reverse=True)
        
        return {
            "success": True,
            "filename": file.filename,
            "top_prediction": {
                "class": top_class,
                "confidence": float(top_confidence)
            },
            "all_predictions": all_predictions,
            "audio_info": {
                "duration_seconds": processed['audio_length'] / SR,
                "sample_rate": processed['sample_rate'],
                "mel_shape": list(processed['original_shape'])
            }
        }
    except ValueError as e:
        logger.warning(f"Validation error: {e}")
        raise HTTPException(status_code=400, detail=f"Invalid input: {str(e)}")
    except Exception as e:
        logger.error(f"Prediction error: {e}")
        raise HTTPException(status_code=400, detail=f"Prediction failed: {str(e)}")

@app.post("/predict_batch")
async def predict_batch(files: List[UploadFile] = File(...)):
    """
    Predict sound classes from multiple audio files
    """
    if not model_loaded or model is None:
        raise HTTPException(
            status_code=503, 
            detail=f"Model not loaded. Error: {model_error}"
        )
    
    results = []
    for file in files:
        try:
            audio_data = await file.read()
            processed = preprocess_audio(audio_data)
            predictions = model.predict(processed['mel_spec'], verbose=0)
            
            confidences = predictions[0].tolist()
            top_idx = np.argmax(confidences)
            
            results.append({
                "filename": file.filename,
                "success": True,
                "class": CLASSES[top_idx],
                "confidence": float(confidences[top_idx]),
                "all_predictions": [
                    {"class": CLASSES[i], "confidence": float(confidences[i])}
                    for i in range(len(CLASSES))
                ]
            })
            logger.info(f"Batch prediction for {file.filename}: {CLASSES[top_idx]}")
        except Exception as e:
            logger.error(f"Error processing {file.filename}: {e}")
            results.append({
                "filename": file.filename,
                "success": False,
                "error": str(e)
            })
    
    return {"results": results, "total": len(files), "successful": sum(1 for r in results if r.get("success", False))}

if __name__ == "__main__":
    import sys
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8000
    
    logger.info(f"Starting server on port {port}")
    logger.info(f"Model path: {MODEL_PATH}")
    logger.info(f"Alternative path: {ALTERNATIVE_MODEL_PATH}")
    
    uvicorn.run(
        app, 
        host="0.0.0.0", 
        port=port, 
        log_level="info"
    )
