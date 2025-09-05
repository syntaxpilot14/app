import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Camera, Video, Zap, Shield } from 'lucide-react-native';
import { Link } from 'expo-router';

export default function HomeScreen() {
  return (
    <LinearGradient
      colors={['#1f2937', '#111827']}
      style={styles.container}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.header}>
          <Text style={styles.title}>FaceSwap AI</Text>
          <Text style={styles.subtitle}>
            Professional face swapping with GPU acceleration
          </Text>
        </View>

        <View style={styles.featuresContainer}>
          <View style={styles.featureCard}>
            <Camera size={32} color="#3B82F6" />
            <Text style={styles.featureTitle}>High Quality</Text>
            <Text style={styles.featureDescription}>
              Advanced AI models for realistic face swapping
            </Text>
          </View>

          <View style={styles.featureCard}>
            <Video size={32} color="#3B82F6" />
            <Text style={styles.featureTitle}>Video Support</Text>
            <Text style={styles.featureDescription}>
              Process entire videos frame by frame
            </Text>
          </View>

          <View style={styles.featureCard}>
            <Zap size={32} color="#3B82F6" />
            <Text style={styles.featureTitle}>GPU Accelerated</Text>
            <Text style={styles.featureDescription}>
              Lightning fast processing with GPU optimization
            </Text>
          </View>

          <View style={styles.featureCard}>
            <Shield size={32} color="#3B82F6" />
            <Text style={styles.featureTitle}>Secure</Text>
            <Text style={styles.featureDescription}>
              Your files are processed securely and deleted after use
            </Text>
          </View>
        </View>

        <Link href="/process" asChild>
          <TouchableOpacity style={styles.ctaButton}>
            <LinearGradient
              colors={['#3B82F6', '#2563EB']}
              style={styles.ctaGradient}>
              <Text style={styles.ctaText}>Start Face Swapping</Text>
            </LinearGradient>
          </TouchableOpacity>
        </Link>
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
  header: {
    alignItems: 'center',
    marginBottom: 40,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#ffffff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 24,
  },
  featuresContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginBottom: 40,
  },
  featureCard: {
    backgroundColor: '#374151',
    borderRadius: 12,
    padding: 20,
    width: '48%',
    marginBottom: 16,
    alignItems: 'center',
  },
  featureTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
    marginTop: 12,
    marginBottom: 8,
  },
  featureDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
  },
  ctaButton: {
    marginTop: 20,
  },
  ctaGradient: {
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 32,
    alignItems: 'center',
  },
  ctaText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#ffffff',
  },
});