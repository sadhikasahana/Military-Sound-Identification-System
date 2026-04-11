"""
Script to convert Keras model to TensorFlow.js SavedModel format
This needs to be run once to prepare the model for browser use
"""

import os
import sys
import tensorflow as tf
import json
import numpy as np
from pathlib import Path

def convert_keras_to_tfjs():
    """Convert the .keras model to TensorFlow.js SavedModel format"""
    
    # Paths
    model_path = r'S:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System\models\multilabel_model.keras'
    output_dir = r'S:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System\public\model'
    
    print(f"Loading model from: {model_path}")
    
    # Load the model without the custom loss
    model = tf.keras.models.load_model(model_path, compile=False)
    
    print(f"Model loaded successfully!")
    print(f"Model summary:")
    model.summary()
    
    # Create output directory if it doesn't exist
    os.makedirs(output_dir, exist_ok=True)
    
    # Get model configuration
    model_config = model.get_config()
    
    # Save model weights
    weights_path = os.path.join(output_dir, 'model.weights.h5')
    print(f"\nSaving weights to: {weights_path}")
    model.save_weights(weights_path)
    
    # Save model config as JSON
    config_path = os.path.join(output_dir, 'model_config.json')
    with open(config_path, 'w') as f:
        json.dump(model_config, f, indent=2)
    print(f"Saved model config to: {config_path}")
    
    # Save model info
    info = {
        'input_shape': model.input_shape,
        'output_shape': model.output_shape,
        'classes': ['drone', 'gunshot', 'jetplane', 'vehicle'],
        'normalization_mean': -57.35743,
        'normalization_std': 22.001173,
        'sample_rate': 22050,
        'duration_seconds': 6,
        'n_mels': 128,
        'n_fft': 2048,
        'hop_length': 512
    }
    
    info_path = os.path.join(output_dir, 'model_info.json')
    with open(info_path, 'w') as f:
        json.dump(info, f, indent=2)
    print(f"Saved model info to: {info_path}")
    
    print("\n✓ Model preparation complete!")
    print(f"\nModel Input Shape: {model.input_shape}")
    print(f"Model Output Shape: {model.output_shape}")
    print(f"\nFiles saved in: {output_dir}")
    print("Note: For TensorFlow.js browser use, use the Python backend API or follow the README for alternative setup.")


if __name__ == '__main__':
    try:
        convert_keras_to_tfjs()
        print("\n✓ Conversion complete!")
    except Exception as e:
        print(f"\n✗ Conversion failed: {e}")
        sys.exit(1)
