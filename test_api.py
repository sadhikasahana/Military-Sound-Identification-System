"""
Test script to verify the audio detection API
This script performs comprehensive testing of all API endpoints
"""

import requests
import numpy as np
from scipy.io import wavfile
import sys
import time
from pathlib import Path

def print_header(text):
    """Print a formatted header"""
    print("\n" + "="*70)
    print(f"  {text}")
    print("="*70)

def print_success(text):
    """Print success message"""
    print(f"✓ {text}")

def print_error(text):
    """Print error message"""
    print(f"✗ {text}")

def print_warning(text):
    """Print warning message"""  
    print(f"⚠ {text}")

def print_info(text):
    """Print info message"""
    print(f"ℹ {text}")

def create_test_audio(filename: str = 'test_audio.wav', duration: float = 3.0, frequency: float = 440.0):
    """Create a simple test audio file"""
    sample_rate = 22050
    samples = int(sample_rate * duration)
    t = np.linspace(0, duration, samples)
    
    # Generate a sine wave at 440 Hz
    audio = np.sin(2 * np.pi * frequency * t).astype(np.float32)
    
    # Convert to int16
    audio_int16 = (audio * 32767).astype(np.int16)
    
    wavfile.write(filename, sample_rate, audio_int16)
    print_success(f"Created test audio: {filename} ({duration}s)")
    return filename

def test_root_endpoint(api_url: str) -> bool:
    """Test the root endpoint"""
    print_info("Testing root endpoint...")
    try:
        response = requests.get(f"{api_url}/", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print_success(f"API responded with: {data.get('name')}")
            print_info(f"  Status: {data.get('status')}")
            print_info(f"  Version: {data.get('version')}")
            print_info(f"  Model loaded: {data.get('model_loaded')}")
            return True
        else:
            print_error(f"Root endpoint returned {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Cannot reach API: {e}")
        return False

def test_health_endpoint(api_url: str) -> bool:
    """Test the /health endpoint"""
    print_info("Testing /health endpoint...")
    try:
        response = requests.get(f"{api_url}/health", timeout=5)
        if response.status_code == 200:
            data = response.json()
            print_success("API is healthy")
            
            if not data.get('model_loaded'):
                print_error(f"Model not loaded: {data.get('model_error', 'Unknown error')}")
                return False
            
            print_success("Model is loaded")
            print_info(f"  Classes: {data.get('classes')}")
            return True
        else:
            print_error(f"Health check returned {response.status_code}")
            return False
    except requests.ConnectionError as e:
        print_error(f"Cannot connect to API at {api_url}")
        print_error(f"Make sure the backend is running: python audio_detection_api.py")
        return False
    except Exception as e:
        print_error(f"Health check failed: {e}")
        return False

def test_config_endpoint(api_url: str) -> bool:
    """Test the /config endpoint"""
    print_info("Testing /config endpoint...")
    try:
        response = requests.get(f"{api_url}/config", timeout=5)
        if response.status_code == 200:
            config = response.json()
            print_success("Config retrieved successfully")
            print_info(f"  Classes: {config.get('classes')}")
            print_info(f"  Sample Rate: {config.get('sample_rate')} Hz")
            print_info(f"  Duration: {config.get('duration')} seconds")
            print_info(f"  Mel Bins: {config.get('n_mels')}")
            return True
        else:
            print_error(f"Config retrieval failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Error getting config: {e}")
        return False

def test_predict_endpoint(api_url: str, audio_file: str) -> bool:
    """Test the /predict endpoint"""
    print_info(f"Testing /predict endpoint with {audio_file}...")
    try:
        if not Path(audio_file).exists():
            print_warning(f"Audio file not found: {audio_file}")
            print_info("Creating test audio...")
            create_test_audio(audio_file)
        
        with open(audio_file, 'rb') as f:
            files = {'file': f}
            response = requests.post(f"{api_url}/predict", files=files, timeout=10)
        
        if response.status_code == 200:
            result = response.json()
            print_success("Prediction successful")
            
            if result.get('success'):
                pred = result['top_prediction']
                print_success(f"Top Prediction: {pred['class'].upper()}")
                print_info(f"  Confidence: {pred['confidence']:.4f} ({pred['confidence']*100:.1f}%)")
                print_info(f"  File: {result.get('filename')}")
                
                print_info("All predictions:")
                for p in result['all_predictions']:
                    print_info(f"    - {p['class']}: {p['confidence']:.4f}")
                
                if 'audio_info' in result:
                    info = result['audio_info']
                    print_info(f"  Audio: {info.get('duration_seconds'):.1f}s @ {info.get('sample_rate')} Hz")
                
                return True
            else:
                print_error(f"Prediction returned error: {result}")
                return False
        else:
            print_error(f"Prediction request failed: {response.status_code}")
            print_error(f"Response: {response.text}")
            return False
    except Exception as e:
        print_error(f"Error during prediction: {e}")
        return False

def test_predict_batch_endpoint(api_url: str) -> bool:
    """Test the /predict_batch endpoint"""
    print_info("Testing /predict_batch endpoint...")
    try:
        # Create multiple test files
        audio_files = []
        for i in range(2):
            filename = f'test_batch_{i}.wav'
            create_test_audio(filename, duration=2.0, frequency=440 + i*100)
            audio_files.append(filename)
        
        # Prepare files for batch prediction
        files = []
        for audio_file in audio_files:
            files.append(('files', open(audio_file, 'rb')))
        
        response = requests.post(f"{api_url}/predict_batch", files=files, timeout=15)
        
        # Close files
        for _, f in files:
            f.close()
        
        if response.status_code == 200:
            result = response.json()
            print_success("Batch prediction successful")
            print_info(f"  Total files: {result.get('total')}")
            print_info(f"  Successful: {result.get('successful')}")
            
            for item in result['results']:
                if item.get('success'):
                    print_success(f"  {item['filename']}: {item['class']}")
                else:
                    print_error(f"  {item['filename']}: {item.get('error')}")
            
            # Cleanup
            for audio_file in audio_files:
                Path(audio_file).unlink()
            
            return True
        else:
            print_error(f"Batch prediction failed: {response.status_code}")
            return False
    except Exception as e:
        print_error(f"Error during batch prediction: {e}")
        return False

def main():
    """Run all tests"""
    print_header("Audio Detection API - Comprehensive Test Suite")
    
    api_url = "http://localhost:8000"
    
    if len(sys.argv) > 1:
        api_url = sys.argv[1]
    
    print_info(f"Testing API at: {api_url}")
    print_info(f"Timestamp: {time.strftime('%Y-%m-%d %H:%M:%S')}")
    
    # List of tests
    tests = [
        ("Root Endpoint", lambda: test_root_endpoint(api_url)),
        ("Health Endpoint", lambda: test_health_endpoint(api_url)),
        ("Config Endpoint", lambda: test_config_endpoint(api_url)),
        ("Predict Endpoint", lambda: test_predict_endpoint(api_url, 'test_audio.wav')),
        ("Batch Predict Endpoint", lambda: test_predict_batch_endpoint(api_url)),
    ]
    
    results = {}
    for test_name, test_func in tests:
        print_header(f"Testing {test_name}")
        try:
            results[test_name] = test_func()
        except Exception as e:
            print_error(f"Unexpected error: {e}")
            results[test_name] = False
    
    # Summary
    print_header("Test Summary")
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    print(f"\nResults: {passed}/{total} tests passed\n")
    
    for test_name, status in results.items():
        status_str = "✓ PASS" if status else "✗ FAIL"
        print(f"  {status_str}: {test_name}")
    
    print()
    
    if passed == total:
        print_success("All tests passed! System is ready for use.")
        print("\nNext steps:")
        print("  1. Open http://localhost:5173 in your browser")
        print("  2. Click 'START LISTENING'")
        print("  3. Make sounds to test detection")
    else:
        unpassed = total - passed
        print_error(f"{unpassed} test(s) failed. Check errors above.")
        if not results.get("Health Endpoint"):
            print_warning("\nMake sure the backend is running:")
            print("  python audio_detection_api.py")
    
    print()

if __name__ == '__main__':
    main()

            print(f"  Classes: {config['classes']}")
            print(f"  Sample Rate: {config['sample_rate']} Hz")
            print(f"  Duration: {config['duration']} seconds")
            return True
        else:
            print(f"✗ Config retrieval failed: {response.status_code}")
            return False
    except Exception as e:
        print(f"✗ Error getting config: {e}")
        return False

def test_predict_endpoint(api_url: str, audio_file: str):
    """Test the /predict endpoint"""
    print(f"\n[Testing] /predict endpoint with {audio_file}...")
    try:
        with open(audio_file, 'rb') as f:
            files = {'file': f}
            response = requests.post(f"{api_url}/predict", files=files)
        
        if response.status_code == 200:
            result = response.json()
            print("✓ Prediction successful")
            if result.get('success'):
                pred = result['top_prediction']
                print(f"  Predicted Class: {pred['class']}")
                print(f"  Confidence: {pred['confidence']:.4f}")
                print(f"  All Predictions:")
                for p in result['all_predictions']:
                    print(f"    - {p['class']}: {p['confidence']:.4f}")
                return True
            else:
                print(f"✗ Prediction failed: {result}")
                return False
        else:
            print(f"✗ Prediction request failed: {response.status_code}")
            print(f"  Response: {response.text}")
            return False
    except Exception as e:
        print(f"✗ Error during prediction: {e}")
        return False

def main():
    """Run all tests"""
    api_url = "http://localhost:8000"
    
    if len(sys.argv) > 1:
        api_url = sys.argv[1]
    
    print("=" * 60)
    print("Audio Detection API Test Suite")
    print("=" * 60)
    print(f"\nAPI URL: {api_url}")
    print("\nStarting tests...\n")
    
    # Test 1: Health check
    health_ok = test_health_endpoint(api_url)
    
    if not health_ok:
        print("\n✗ API is not running. Please start the API first:")
        print("  python audio_detection_api.py")
        return
    
    time.sleep(1)
    
    # Test 2: Config
    config_ok = test_config_endpoint(api_url)
    
    time.sleep(1)
    
    # Test 3: Prediction with test audio
    test_audio_file = create_test_audio()
    
    time.sleep(1)
    
    predict_ok = test_predict_endpoint(api_url, test_audio_file)
    
    # Summary
    print("\n" + "=" * 60)
    print("Test Summary")
    print("=" * 60)
    print(f"✓ Health Check: {'PASS' if health_ok else 'FAIL'}")
    print(f"✓ Config Endpoint: {'PASS' if config_ok else 'FAIL'}")
    print(f"✓ Predict Endpoint: {'PASS' if predict_ok else 'FAIL'}")
    
    if health_ok and config_ok and predict_ok:
        print("\n✓ All tests passed! API is working correctly.")
    else:
        print("\n✗ Some tests failed. Check the output above.")

if __name__ == "__main__":
    main()
