import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Alert,
  ScrollView,
  ActivityIndicator
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Video, Upload, Play } from 'lucide-react-native';
import { ApiService } from '@/services/ApiService';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import ProgressBar from '@/components/ProgressBar';
import { ProcessingService } from '@/services/ProcessingService';

export default function ProcessScreen() {
  const [sourceImage, setSourceImage] = useState<any | null>(null);
  const [targetVideo, setTargetVideo] = useState<any | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [processingProgress, setProcessingProgress] = useState(0);
  const [resultVideoUrl, setResultVideoUrl] = useState<string | null>(null);

  const selectImage = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 1,
      });
      if (!result.canceled) {
        const file = result.assets[0];
        setSourceImage({
          uri: file.uri,
          type: file.type ?? 'image/jpeg',
          name: 'face.jpg',
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select image');
    }
  };

  const selectVideo = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'video/*',
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const asset = result.assets[0];
        setTargetVideo({
          uri: asset.uri,
          type: asset.mimeType ?? 'video/mp4',
          name: asset.name ?? 'video.mp4',
        });
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to select video');
    }
  };

  const processVideo = async () => {
    if (!sourceImage || !targetVideo) {
      Alert.alert('Error', 'Please select both image and video');
      return;
    }

    setIsProcessing(true);
    setUploadProgress(0);
    setProcessingProgress(0);

    try {
      const result = await ProcessingService.processVideo(
        sourceImage, 
        targetVideo);
      const jobId = result.jobId;
      console.log("Processing started, jobId:", jobId);

      let isCompleted = false;
      while(!isCompleted){
        const status = await ApiService.getProcessingStatus(jobId);

        if(status.status === "completed" && status.videoUrl){
          setResultVideoUrl(status.videoUrl); 
          isCompleted = true;
          Alert.alert('Success', 'Video processing started!');
        }else if(status.status === "failed"){
          isCompleted = true;
          Alert.alert('Error', status.error || 'Video Processing is Failed');
        }
        await new Promise((resolve) => setTimeout(resolve, 3000)); 
      }
    
      
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'Failed to process video. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const downloadVideo = async () => {
    if (!resultVideoUrl) return;
    
    try {
       const blob = await ApiService.downloadVideo(resultVideoUrl);
      console.log("Downloaded video blob:", blob);
      Alert.alert('Success', 'Video downloaded (you can now save/play it)');
    } catch (error) {
      Alert.alert('Error', 'Failed to download video');
    } 
  };

  return (
    <LinearGradient colors={['#1f2937', '#111827']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Face Swap Processing</Text>

        <View style={styles.selectionContainer}>
          <TouchableOpacity 
            style={styles.selectionCard} 
            onPress={selectImage}
            disabled={isProcessing}>
            {sourceImage ? (
              <Image source={{ uri: sourceImage.uri }} style={styles.previewImage} />
            ) : (
              <>
                <Camera size={40} color="#3B82F6" />
                <Text style={styles.selectionText}>Select Face Image</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.selectionCard} 
            onPress={selectVideo}
            disabled={isProcessing}>
            <Video size={40} color="#3B82F6" />
            <Text style={styles.selectionText}>
              {targetVideo ? 'Video Selected' : 'Select Target Video'}
            </Text>
          </TouchableOpacity>
        </View>

        {isProcessing && (
          <View style={styles.progressContainer}>
            <Text style={styles.progressLabel}>
              {uploadProgress < 100 ? 'Uploading...' : 'Processing...'}
            </Text>
            <ProgressBar 
              progress={uploadProgress < 100 ? uploadProgress : processingProgress} 
            />
            <Text style={styles.progressText}>
              {uploadProgress < 100 ? `${uploadProgress}%` : `${processingProgress}%`}
            </Text>
          </View>
        )}

        <TouchableOpacity 
          style={[styles.processButton, { opacity: isProcessing ? 0.6 : 1 }]}
          onPress={processVideo}
          disabled={isProcessing || !sourceImage || !targetVideo}>
          <LinearGradient
            colors={['#3B82F6', '#2563EB']}
            style={styles.processGradient}>
            {isProcessing ? (
              <ActivityIndicator color="#ffffff" />
            ) : (
              <>
                <Upload size={20} color="#ffffff" />
                <Text style={styles.processText}>Process Video</Text>
              </>
            )}
          </LinearGradient>
        </TouchableOpacity>

        {resultVideoUrl && (
          <View style={styles.resultContainer}>
            <TouchableOpacity 
              style={styles.downloadButton}
              onPress={downloadVideo}>
              <Play size={20} color="#10B981" />
              <Text style={styles.downloadText}>Download Result</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingTop: 60,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#ffffff',
    textAlign: 'center',
    marginBottom: 30,
  },
  selectionContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 30,
  },
  selectionCard: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 20,
    width: '48%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#4B5563',
  },
  previewImage: {
    width: '100%',
    height: '100%',
    borderRadius: 8,
  },
  selectionText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 8,
    textAlign: 'center',
  },
  progressContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
  },
  progressLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
    textAlign: 'center',
  },
  progressText: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
  },
  processButton: {
    marginBottom: 20,
  },
  processGradient: {
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  processText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  resultContainer: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 20,
    alignItems: 'center',
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#059669',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 24,
  },
  downloadText: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
});