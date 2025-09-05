import { ApiService } from './ApiService';

interface ProcessingCallbacks {
  onUploadProgress?: (progress: number) => void;
  onProcessingProgress?: (progress: number) => void;
}

interface ProcessingResult {
  videoUrl?: string;
  jobId: string;
}

export class ProcessingService {
  static async processVideo(
    image: { uri: string; type?: string; name?: string},
    video: { uri: string; type?: string; name?: string},
    callbacks: ProcessingCallbacks = {}
  ): Promise<ProcessingResult> {
    const { onUploadProgress, onProcessingProgress } = callbacks;

    try {
      // Upload files
      const formData = new FormData();
      formData.append("face_image", {
        uri: image.uri,
        type: image.type || "image/jpeg",
        name: image.name || "face.jpg",
      } as any);

      formData.append("target_video",{
        uri: video.uri,
        type: video.type || "video/mp4",
        name: video.name || "video.mp4",
      } as any);
      
      // Simulate upload progress
      if (onUploadProgress) {
        for (let i = 0; i <= 100; i += 10) {
          onUploadProgress(i);
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }

      // Start processing
      const result = await ApiService.processVideo(formData);
      
      // Poll for processing status
      return await this.pollProcessingStatus(result.jobId, onProcessingProgress);
    } catch (error) {
      throw new Error('Processing failed');
    }
  }

  private static async pollProcessingStatus(
    jobId: string,
    onProgress?: (progress: number) => void
  ): Promise<ProcessingResult> {
    let progress = 0;
    
    while (progress < 100) {
      try {
        const status = await ApiService.getProcessingStatus(jobId);
        
        if (status.status === 'completed') {
          if (onProgress) onProgress(100);
          return {
            videoUrl: status.videoUrl || "",
            jobId: jobId,
          };
        }
        
        if (status.status === 'failed') {
          throw new Error('Processing failed on server');
        }
        
        progress = status.progress || 0;
        if (onProgress) onProgress(progress);
        
        // Wait before next poll
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (error) {
        throw new Error('Failed to get processing status');
      }
    }

    throw new Error('Processing timeout');
  }
}