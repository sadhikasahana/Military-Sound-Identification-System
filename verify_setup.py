"""
Comprehensive system verification and setup script
Checks all components and dependencies for the Audio Detection System
"""

import sys
import subprocess
import os
from pathlib import Path
import time

def print_header(text):
    """Print a formatted header"""
    print("\n" + "="*60)
    print(f"  {text}")
    print("="*60)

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

def check_python():
    """Check Python installation"""
    print_header("Checking Python Installation")
    try:
        version = sys.version
        print_success(f"Python found: {version.split()[0]}")
        return True
    except Exception as e:
        print_error(f"Python check failed: {e}")
        return False

def check_dependencies():
    """Check if all Python dependencies are installed"""
    print_header("Checking Python Dependencies")
    
    required_packages = [
        'fastapi',
        'uvicorn',
        'tensorflow',
        'numpy',
        'librosa',
        'scipy',
        'python-multipart'
    ]
    
    missing = []
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
            print_success(f"{package}")
        except ImportError:
            print_error(f"{package} - NOT INSTALLED")
            missing.append(package)
    
    if missing:
        print_warning(f"Missing {len(missing)} packages. Install with:")
        print(f"  pip install -r requirements.txt")
        return False
    
    print_success("All dependencies installed!")
    return True

def check_model_file():
    """Check if model file exists"""
    print_header("Checking Model File")
    
    paths = [
        r'S:\sem8\Final_Year_Major_Project\Military-Sound-Identification-System\models\multilabel_model.keras',
        'models/multilabel_model.keras',
        'multilabel_model.keras'
    ]
    
    for path in paths:
        if os.path.exists(path):
            size_mb = os.path.getsize(path) / (1024 * 1024)
            print_success(f"Found: {path} ({size_mb:.1f} MB)")
            return True
    
    print_error("Model file not found in expected locations:")
    for path in paths:
        print(f"  - {path}")
    return False

def check_node_and_npm():
    """Check Node.js and npm installation"""
    print_header("Checking Node.js and npm")
    
    try:
        node_version = subprocess.check_output(['node', '--version'], text=True).strip()
        print_success(f"Node.js: {node_version}")
    except Exception as e:
        print_error(f"Node.js not found: {e}")
        return False
    
    try:
        npm_version = subprocess.check_output(['npm', '--version'], text=True).strip()
        print_success(f"npm: {npm_version}")
    except Exception as e:
        print_error(f"npm not found: {e}")
        return False
    
    return True

def check_node_modules():
    """Check if node_modules exists"""
    print_header("Checking npm Packages")
    
    if os.path.isdir('node_modules'):
        package_count = len(os.listdir('node_modules'))
        print_success(f"node_modules found ({package_count} packages)")
        return True
    else:
        print_warning("node_modules not found. Run: npm install")
        return False

def check_env_file():
    """Check if .env file exists"""
    print_header("Checking Environment Configuration")
    
    if os.path.exists('.env'):
        print_success(".env file found")
        with open('.env', 'r') as f:
            lines = f.readlines()
            for line in lines:
                if line.strip() and not line.startswith('#'):
                    print(f"  {line.strip()}")
        return True
    elif os.path.exists('.env.example'):
        print_warning(".env file not found, but .env.example exists")
        print("Run: copy .env.example .env")
        return False
    else:
        print_error(".env file not found")
        return False

def test_api_health():
    """Test if API is running"""
    print_header("Testing API Health")
    
    try:
        import requests
    except ImportError:
        print_warning("requests library not installed, skipping API test")
        return False
    
    try:
        response = requests.get('http://localhost:8000/health', timeout=3)
        if response.status_code == 200:
            print_success("API is running and healthy")
            data = response.json()
            print(f"  Model loaded: {data.get('model_loaded')}")
            print(f"  Classes: {data.get('classes')}")
            return True
        else:
            print_error(f"API returned status {response.status_code}")
            return False
    except requests.ConnectionError:
        print_warning("API is not running at http://localhost:8000")
        print("  Start the backend with: python audio_detection_api.py")
        return False
    except Exception as e:
        print_warning(f"Could not test API: {e}")
        return False

def main():
    """Run all checks"""
    print_header("Audio Detection System - Verification Tool")
    print_info("This tool will verify all system components and dependencies")
    
    checks = [
        ("Python Installation", check_python),
        ("Python Dependencies", check_dependencies),
        ("Model File", check_model_file),
        ("Node.js/npm", check_node_and_npm),
        ("npm Packages", check_node_modules),
        ("Environment Configuration", check_env_file),
        ("API Health (optional)", test_api_health),
    ]
    
    results = {}
    for check_name, check_func in checks:
        try:
            results[check_name] = check_func()
        except Exception as e:
            print_error(f"Error in {check_name}: {e}")
            results[check_name] = False
    
    # Summary
    print_header("Summary")
    passed = sum(1 for v in results.values() if v)
    total = len(results)
    
    print(f"\nPassed: {passed}/{total}")
    
    for check_name, status in results.items():
        status_str = "✓" if status else "✗"
        print(f"  {status_str} {check_name}")
    
    if passed == total:
        print_success("All checks passed! System is ready.")
        print("\nNext steps:")
        print("  1. Terminal 1: python audio_detection_api.py")
        print("  2. Terminal 2: npm run dev")
        print("  3. Open http://localhost:5173 in your browser")
    else:
        print_warning(f"{total - passed} checks failed. Please fix the issues above.")
    
    print()

if __name__ == '__main__':
    main()
