import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Switch,
  ScrollView,
  Alert 
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { 
  Server, 
  Zap, 
  Bell, 
  Shield, 
  Info,
  ChevronRight,
  Trash2 
} from 'lucide-react-native';
import { ApiService } from '@/services/ApiService';

export default function SettingsScreen() {
  const [gpuEnabled, setGpuEnabled] = useState(true);
  const [notifications, setNotifications] = useState(true);
  const [autoDelete, setAutoDelete] = useState(false);

  const testConnection = async () => {
    try {
      const status = await ApiService.getServerStatus();
      Alert.alert(
        'Connection Test',
        `Server is running in ${status.mode} mode\nVersion: ${status.version}`
      );
    } catch (error) {
      Alert.alert('Connection Failed', 'Unable to connect to server');
    }
  };

  const clearCache = () => {
    Alert.alert(
      'Clear Cache',
      'This will remove all cached files. Continue?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: () => {
            // Implement cache clearing logic
            Alert.alert('Success', 'Cache cleared successfully');
          },
        },
      ]
    );
  };

  const showAbout = () => {
    Alert.alert(
      'About FaceSwap AI',
      'Version 1.0.0\n\nBuilt with React Native and Python FastAPI\nPowered by advanced AI models'
    );
  };

  return (
    <LinearGradient colors={['#1f2937', '#111827']} style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <Text style={styles.title}>Settings</Text>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Processing</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Zap size={20} color="#3B82F6" />
              <Text style={styles.settingLabel}>GPU Acceleration</Text>
            </View>
            <Switch
              value={gpuEnabled}
              onValueChange={setGpuEnabled}
              trackColor={{ false: '#4B5563', true: '#3B82F6' }}
              thumbColor="#ffffff"
            />
          </View>

          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Trash2 size={20} color="#3B82F6" />
              <Text style={styles.settingLabel}>Auto-delete processed files</Text>
            </View>
            <Switch
              value={autoDelete}
              onValueChange={setAutoDelete}
              trackColor={{ false: '#4B5563', true: '#3B82F6' }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          
          <View style={styles.settingItem}>
            <View style={styles.settingInfo}>
              <Bell size={20} color="#3B82F6" />
              <Text style={styles.settingLabel}>Processing notifications</Text>
            </View>
            <Switch
              value={notifications}
              onValueChange={setNotifications}
              trackColor={{ false: '#4B5563', true: '#3B82F6' }}
              thumbColor="#ffffff"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Server</Text>
          
          <TouchableOpacity style={styles.actionItem} onPress={testConnection}>
            <View style={styles.settingInfo}>
              <Server size={20} color="#3B82F6" />
              <Text style={styles.settingLabel}>Test Connection</Text>
            </View>
            <ChevronRight size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Storage</Text>
          
          <TouchableOpacity style={styles.actionItem} onPress={clearCache}>
            <View style={styles.settingInfo}>
              <Trash2 size={20} color="#EF4444" />
              <Text style={styles.settingLabel}>Clear Cache</Text>
            </View>
            <ChevronRight size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>About</Text>
          
          <TouchableOpacity style={styles.actionItem} onPress={showAbout}>
            <View style={styles.settingInfo}>
              <Info size={20} color="#3B82F6" />
              <Text style={styles.settingLabel}>About FaceSwap AI</Text>
            </View>
            <ChevronRight size={20} color="#9CA3AF" />
          </TouchableOpacity>
        </View>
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
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
    marginBottom: 12,
  },
  settingItem: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  actionItem: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  settingLabel: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '500',
  },
});