# FaceSwap AI - Deployment Guide

This guide covers deployment for both the React Native mobile app and Python FastAPI backend.

## Mobile App Deployment

### Option 1: Expo to Bare React Native (Recommended for Production)

#### Step 1: Prebuild to Bare Workflow
```bash
# Install EAS CLI
npm install -g @expo/cli

# Generate native code
npx expo prebuild --platform all

# This creates android/ and ios/ directories with native code
```

#### Step 2: Install Native Dependencies
```bash
# Install required native modules
npm install react-native-image-picker@latest
npm install react-native-document-picker@latest
npm install react-native-video@latest
npm install react-native-fs@latest
npm install @react-native-async-storage/async-storage@latest

# Link native dependencies (React Native 0.60+ auto-links)
cd ios && pod install && cd ..
```

#### Step 3: Configure Android

Edit `android/app/build.gradle`:
```gradle
android {
    compileSdkVersion 34
    
    defaultConfig {
        applicationId "com.yourcompany.faceswapai"
        minSdkVersion 23
        targetSdkVersion 34
        versionCode 1
        versionName "1.0.0"
        
        // Large file support
        multiDexEnabled true
    }
    
    // File size limits
    packagingOptions {
        pickFirst '**/libc++_shared.so'
        pickFirst '**/libjsc.so'
    }
}
```

Add to `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.CAMERA" />
<uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" />
<uses-permission android:name="android.permission.INTERNET" />

<application
    android:requestLegacyExternalStorage="true"
    android:usesCleartextTraffic="true">
    <!-- Your activities -->
</application>
```

#### Step 4: Configure iOS

Edit `ios/FaceSwapAI/Info.plist`:
```xml
<key>NSCameraUsageDescription</key>
<string>This app needs camera access to capture photos for face swapping</string>
<key>NSPhotoLibraryUsageDescription</key>
<string>This app needs photo library access to select images and videos</string>
<key>NSMicrophoneUsageDescription</key>
<string>This app needs microphone access for video recording</string>
```

#### Step 5: Build Release Versions

**Android APK:**
```bash
cd android
./gradlew assembleRelease

# APK location: android/app/build/outputs/apk/release/app-release.apk
```

**iOS IPA (requires Xcode and Apple Developer account):**
```bash
cd ios
xcodebuild -workspace FaceSwapAI.xcworkspace -scheme FaceSwapAI -configuration Release -archivePath build/FaceSwapAI.xcarchive archive
xcodebuild -exportArchive -archivePath build/FaceSwapAI.xcarchive -exportPath build/ -exportOptionsPlist ExportOptions.plist
```

### Option 2: Custom Expo Dev Client

#### Step 1: Create Development Build
```bash
# Install EAS CLI
npm install -g eas-cli

# Configure EAS
eas build:configure

# Create development build
eas build --profile development --platform all
```

#### Step 2: Install Dev Client
- Download and install the generated development build on your device
- The custom dev client will include all native dependencies

#### Step 3: Run Development Server
```bash
npx expo start --dev-client
```

## Backend Deployment

### Local Development

#### CPU Mode (Basic Setup)
```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run server
python main.py
```

#### GPU Mode (CUDA Required)
```bash
# Install CUDA 11.8 and cuDNN 8.x
# Download from NVIDIA Developer website

# Install GPU-specific packages
pip install torch torchvision --index-url https://download.pytorch.org/whl/cu118
pip install onnxruntime-gpu

# Verify GPU availability
python -c "import torch; print(f'CUDA available: {torch.cuda.is_available()}')"

# Run with GPU
CUDA_VISIBLE_DEVICES=0 python main.py
```

### Cloud Deployment

#### AWS EC2 GPU Instance

**Instance Types:**
- `g4dn.xlarge` (4 vCPUs, 16GB RAM, T4 GPU) - Cost effective
- `g5.xlarge` (4 vCPUs, 16GB RAM, A10G GPU) - High performance

**Setup Script:**
```bash
#!/bin/bash
# Ubuntu 20.04 with NVIDIA drivers

# Update system
sudo apt update && sudo apt upgrade -y

# Install NVIDIA drivers
sudo apt install nvidia-driver-470 -y

# Install Docker with NVIDIA runtime
curl -fsSL https://get.docker.com -o get-docker.sh
sh get-docker.sh

# Install NVIDIA Container Toolkit
distribution=$(. /etc/os-release;echo $ID$VERSION_ID)
curl -s -L https://nvidia.github.io/nvidia-docker/gpgkey | sudo apt-key add -
curl -s -L https://nvidia.github.io/nvidia-docker/$distribution/nvidia-docker.list | sudo tee /etc/apt/sources.list.d/nvidia-docker.list

sudo apt-get update && sudo apt-get install -y nvidia-docker2
sudo systemctl restart docker

# Clone and run your app
git clone your-repo
cd faceswap-backend
docker build -t faceswap-api .
docker run --gpus all -p 8000:8000 faceswap-api
```

#### Google Cloud Platform

**Instance Setup:**
```bash
# Create GPU instance
gcloud compute instances create faceswap-gpu \
    --zone=us-central1-a \
    --machine-type=n1-standard-4 \
    --accelerator=type=nvidia-tesla-t4,count=1 \
    --image-family=ubuntu-2004-lts \
    --image-project=ubuntu-os-cloud \
    --boot-disk-size=50GB \
    --maintenance-policy=TERMINATE

# SSH into instance
gcloud compute ssh faceswap-gpu --zone=us-central1-a

# Install CUDA and your application
# (same setup script as AWS)
```

#### Azure VM with GPU

**Create VM:**
```bash
az vm create \
  --resource-group myResourceGroup \
  --name faceswap-vm \
  --image UbuntuLTS \
  --size Standard_NC6 \
  --admin-username azureuser \
  --generate-ssh-keys
```

### Docker Deployment

#### Build and Run
```bash
# Build image
docker build -t faceswap-api .

# Run with GPU support
docker run --gpus all -p 8000:8000 -v ./models:/app/models faceswap-api

# Run CPU only
docker run -p 8000:8000 -v ./models:/app/models faceswap-api
```

#### Docker Compose
```yaml
version: '3.8'
services:
  faceswap-api:
    build: .
    ports:
      - "8000:8000"
    volumes:
      - ./models:/app/models
      - ./output:/app/output
    environment:
      - CUDA_VISIBLE_DEVICES=0
    deploy:
      resources:
        reservations:
          devices:
            - driver: nvidia
              count: 1
              capabilities: [gpu]
```

## Production Considerations

### Security
- Use HTTPS in production
- Implement proper authentication
- Validate file uploads
- Set file size limits
- Use environment variables for secrets

### Performance
- Enable GPU when available
- Implement frame batching
- Use async processing
- Add caching for repeated requests
- Monitor memory usage

### Monitoring
- Add health checks
- Implement logging
- Monitor GPU utilization
- Track processing times
- Set up alerts for failures

### Scaling
- Use load balancers for multiple instances
- Implement job queues (Redis/Celery)
- Add horizontal scaling
- Consider serverless GPU options
- Implement CDN for video delivery

## Testing

### Mobile App Testing
```bash
# Run on device
npx expo run:android --device
npx expo run:ios --device

# Run tests
npm test
```

### Backend Testing
```bash
# Unit tests
python -m pytest tests/

# Load testing
pip install locust
locust -f tests/load_test.py --host=http://localhost:8000
```

## Environment Variables

### Mobile App (.env)
```
API_BASE_URL=https://your-api.com
API_KEY=your-api-key
DEBUG=false
```

### Backend (.env)
```
SECRET_KEY=your-secret-key
CUDA_VISIBLE_DEVICES=0
MAX_FILE_SIZE=100MB
AUTO_DELETE_TEMP=true
```

## Troubleshooting

### Common Issues

1. **GPU not detected:**
   - Check NVIDIA drivers: `nvidia-smi`
   - Verify CUDA installation: `nvcc --version`
   - Check PyTorch GPU support: `python -c "import torch; print(torch.cuda.is_available())"`

2. **Large file uploads failing:**
   - Increase server timeout settings
   - Check network connectivity
   - Verify file size limits

3. **Build failures:**
   - Clear cache: `npx expo install --fix`
   - Reset Metro cache: `npx expo start --clear`
   - Clean native builds: `cd android && ./gradlew clean`

4. **Performance issues:**
   - Enable GPU acceleration
   - Reduce batch size for lower memory
   - Optimize video resolution
   - Check available system resources

## Support

For deployment issues:
- Check logs: `docker logs container-id`
- Monitor GPU usage: `nvidia-smi`
- Test API endpoints: `curl http://localhost:8000/status`
- Verify mobile permissions in device settings