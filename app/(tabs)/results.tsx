import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  TouchableOpacity,
  Alert 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Play, Download, Trash2 } from 'lucide-react-native';
import { MediaService } from '@/services/MediaService';
import VideoPlayer from '@/components/VideoPlayer';

interface ProcessedVideo {
  id: string;
  url: string;
  thumbnail: string;
  createdAt: string;
  size: number;
}

export default function ResultsScreen() {
  const [videos, setVideos] = useState<ProcessedVideo[]>([]);
  const [selectedVideo, setSelectedVideo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadProcessedVideos();
  }, []);

  const loadProcessedVideos = async () => {
    try {
      // In a real app, this would fetch from your backend
      const mockVideos: ProcessedVideo[] = [
        {
          id: '1',
          url: 'https://sample-videos.com/zip/10/mp4/SampleVideo_1280x720_1mb.mp4',
          thumbnail: 'https://images.pexels.com/photos/1239291/pexels-photo-1239291.jpeg?auto=compress&cs=tinysrgb&w=300',
          createdAt: new Date().toISOString(),
          size: 1024 * 1024, // 1MB
        },
      ];
      setVideos(mockVideos);
    } catch (error) {
      Alert.alert('Error', 'Failed to load videos');
    } finally {
      setLoading(false);
    }
  };

  const playVideo = (videoUrl: string) => {
    setSelectedVideo(videoUrl);
  };

  const downloadVideo = async (videoUrl: string) => {
    try {
      await MediaService.downloadVideo(videoUrl);
      Alert.alert('Success', 'Video downloaded to gallery!');
    } catch (error) {
      Alert.alert('Error', 'Failed to download video');
    }
  };

  const deleteVideo = (videoId: string) => {
    Alert.alert(
      'Delete Video',
      'Are you sure you want to delete this video?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            setVideos(videos.filter(v => v.id !== videoId));
          },
        },
      ]
    );
  };

  const formatFileSize = (bytes: number) => {
    const mb = bytes / (1024 * 1024);
    return `${mb.toFixed(1)} MB`;
  };

  const renderVideoItem = ({ item }: { item: ProcessedVideo }) => (
    <View style={styles.videoCard}>
      <View style={styles.videoInfo}>
        <Text style={styles.videoTitle}>Video {item.id}</Text>
        <Text style={styles.videoDate}>
          {new Date(item.createdAt).toLocaleDateString()}
        </Text>
        <Text style={styles.videoSize}>{formatFileSize(item.size)}</Text>
      </View>
      
      <View style={styles.videoActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => playVideo(item.url)}>
          <Play size={20} color="#3B82F6" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => downloadVideo(item.url)}>
          <Download size={20} color="#10B981" />
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => deleteVideo(item.id)}>
          <Trash2 size={20} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </View>
  );

  if (loading) {
    return (
      <LinearGradient colors={['#1f2937', '#111827']} style={styles.container}>
        <View style={styles.loadingContainer}>
          <Text style={styles.loadingText}>Loading videos...</Text>
        </View>
      </LinearGradient>
    );
  }

  return (
    <LinearGradient colors={['#1f2937', '#111827']} style={styles.container}>
      <Text style={styles.title}>Processed Videos</Text>
      
      {videos.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Video size={64} color="#6B7280" />
          <Text style={styles.emptyText}>No videos processed yet</Text>
          <Text style={styles.emptySubtext}>
            Go to the Process tab to create your first face swap video
          </Text>
        </View>
      ) : (
        <FlatList
          data={videos}
          renderItem={renderVideoItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
        />
      )}

      {selectedVideo && (
        <VideoPlayer
          videoUrl={selectedVideo}
          visible={!!selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    color: '#9CA3AF',
    fontSize: 16,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    color: '#ffffff',
    fontSize: 18,
    fontWeight: '500',
    marginTop: 16,
  },
  emptySubtext: {
    color: '#9CA3AF',
    fontSize: 14,
    textAlign: 'center',
    marginTop: 8,
    lineHeight: 20,
  },
  listContainer: {
    paddingBottom: 20,
  },
  videoCard: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  videoInfo: {
    flex: 1,
  },
  videoTitle: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  videoDate: {
    color: '#9CA3AF',
    fontSize: 14,
    marginBottom: 2,
  },
  videoSize: {
    color: '#9CA3AF',
    fontSize: 12,
  },
  videoActions: {
    flexDirection: 'row',
    gap: 12,
  },
  actionButton: {
    backgroundColor: '#4B5563',
    borderRadius: 8,
    padding: 8,
  },
});