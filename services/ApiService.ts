const API_BASE_URL = __DEV__ 
  ? 'http://192.168.0.104:8000' 
  : 'https://your-production-api.com';

interface ServerStatus {
  status: string;
  mode: 'GPU' | 'CPU';
  version: string;
}

interface ProcessingJobResponse {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
}

interface ProcessingStatusResponse {
  jobId: string;
  status: 'queued' | 'processing' | 'completed' | 'failed';
  progress?: number;
  videoUrl?: string;
  error?: string;
}

export class ApiService {
  private static authToken: string | null = null;

  static setAuthToken(token: string) {
    this.authToken = token;
  }

  private static getHeaders() {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.authToken) {
      headers['Authorization'] = `Bearer ${this.authToken}`;
    }

    return headers;
  }

  static async getServerStatus(): Promise<ServerStatus> {
    const response = await fetch(`${API_BASE_URL}/status`, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to get server status');
    }

    return response.json();
  }

  static async processVideo(formData: FormData): Promise<ProcessingJobResponse>{
    const response = await fetch(`${API_BASE_URL}/process`,{
      method: 'POST',
      body: formData,
      headers: {
        ...(this.authToken ? { 'Authorization': 'Bearer ${this.authToken}' } : {}),
      },
    });

    if (!response.ok) {
      throw new Error('Failed to start processing');
    }

    return response.json();
  }

  static async getProcessingStatus(jobId: string): Promise<ProcessingStatusResponse> {
    const response = await fetch(`${API_BASE_URL}/status/${jobId}`, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to get processing status');
    }

    return response.json();
  }

  static async downloadVideo(videoUrl: string): Promise<Blob> {
    const response = await fetch(videoUrl, {
      headers: this.getHeaders(),
    });

    if (!response.ok) {
      throw new Error('Failed to download video');
    }

    return response.blob();
  }
}