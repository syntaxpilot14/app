import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import { Platform } from 'react-native';

export class MediaService {
  static async requestPermissions() {
    // Request camera and media library permissions
    const cameraPermission = await ImagePicker.requestCameraPermissionsAsync();
    const mediaLibraryPermission = await MediaLibrary.requestPermissionsAsync();
    
    return {
      camera: cameraPermission.status === 'granted',
      mediaLibrary: mediaLibraryPermission.status === 'granted',
    };
  }

  static async selectImage(): Promise<string | null> {
    const permissions = await this.requestPermissions();
    
    if (!permissions.camera) {
      throw new Error('Camera permission required');
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 1,
    });

    if (result.canceled) {
      return null;
    }

    return result.assets[0].uri;
  }

  static async selectVideo(): Promise<string | null> {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'video/*',
        copyToCacheDirectory: true,
      });

      if (result.canceled) {
        return null;
      }

      return result.assets[0].uri;
    } catch (error) {
      throw new Error('Failed to select video');
    }
  }

  static async downloadVideo(videoUrl: string): Promise<void> {
    const permissions = await this.requestPermissions();
    
    if (!permissions.mediaLibrary) {
      throw new Error('Media library permission required');
    }

    try {
      const filename = `faceswap_${Date.now()}.mp4`;
      const downloadPath = `${FileSystem.documentDirectory}${filename}`;
      
      const downloadResult = await FileSystem.downloadAsync(videoUrl, downloadPath);
      
      if (downloadResult.status === 200) {
        // Save to media library
        await MediaLibrary.saveToLibraryAsync(downloadResult.uri);
      } else {
        throw new Error('Download failed');
      }
    } catch (error) {
      throw new Error('Failed to download video');
    }
  }

  static async uploadFile(
    uri: string, 
    type: 'image' | 'video',
    onProgress?: (progress: number) => void
  ): Promise<FormData> {
    const formData = new FormData();
    
    const fileInfo = await FileSystem.getInfoAsync(uri);
    
    if (Platform.OS === 'web') {
      // Web implementation
      const response = await fetch(uri);
      const blob = await response.blob();
      
      formData.append(type === 'image' ? 'face_image' : 'target_video', blob);
    } else {
      // Native implementation
      formData.append(type === 'image' ? 'face_image' : 'target_video', {
        uri: uri,
        type: type === 'image' ? 'image/jpeg' : 'video/mp4',
        name: type === 'image' ? 'face.jpg' : 'target.mp4',
      } as any);
    }

    return formData;
  }
}