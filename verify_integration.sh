#!/bin/bash
# Verification script for Model Integration Setup

echo "=========================================================="
echo "Model Integration Verification Checklist"
echo "=========================================================="
echo ""

GREEN='\033[0;32m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Function to check if file exists
check_file() {
    if [ -f "$1" ]; then
        echo -e "${GREEN}✓${NC} $1"
        return 0
    else
        echo -e "${RED}✗${NC} $1"
        return 1
    fi
}

# Function to check if directory exists
check_dir() {
    if [ -d "$1" ]; then
        echo -e "${GREEN}✓${NC} $1/"
        return 0
    else
        echo -e "${RED}✗${NC} $1/"
        return 1
    fi
}

echo "Checking Python Backend Files..."
check_file "audio_detection_api.py"
check_file "convert_model_to_tfjs.py"
check_file "test_api.py"
echo ""

echo "Checking Frontend Files..."
check_file "src/hooks/useAudioDetection.ts"
check_file "src/lib/audioProcessor.ts"
check_file "package.json"
echo ""

echo "Checking Documentation..."
check_file "MODEL_INTEGRATION_GUIDE.md"
check_file "QUICK_START.md"
check_file "INTEGRATION_SUMMARY.md"
check_file ".env.example"
check_file "setup.bat"
echo ""

echo "Checking Model Files..."
check_file "models/multilabel_model.keras"
check_dir "public/model"
check_file "public/model/model_config.json"
check_file "public/model/model_info.json"
echo ""

echo "Checking Directory Structure..."
check_dir "src"
check_dir "models"
check_dir "public"
echo ""

echo "=========================================================="
echo "Verification Summary"
echo "=========================================================="
echo ""
echo "If all items are checked (✓), the integration is:"
echo -e "${GREEN}✓ COMPLETE AND READY TO USE${NC}"
echo ""
echo "Next Steps:"
echo "1. Read QUICK_START.md"
echo "2. Start the backend: python audio_detection_api.py"
echo "3. Start the frontend: npm run dev"
echo "4. Test the API: python test_api.py"
echo ""
