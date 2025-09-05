import cv2
import numpy as np
import torch
import onnxruntime as ort
from typing import List
import logging

logger = logging.getLogger(__name__)

class FaceSwapper:
    def __init__(self, device: str = "cuda"):
        self.device = device
        
        # Initialize ONNX Runtime with GPU support if available
        if device == "cuda" and torch.cuda.is_available():
            try:
                self.session = ort.InferenceSession(
                    "models/inswapper_128.onnx",  # ⚡ Changes Made: updated model path
                    providers=['CUDAExecutionProvider', 'CPUExecutionProvider']
                )
                logger.info("ONNX Runtime initialized with CUDA support")
            except Exception as e:
                logger.warning(f"Failed to initialize CUDA, falling back to CPU: {e}")
                self.session = ort.InferenceSession(
                    "models/inswapper_128.onnx",
                    providers=['CPUExecutionProvider']
                )
        else:
            self.session = ort.InferenceSession(
                "models/inswapper_128.onnx",
                providers=['CPUExecutionProvider']
            )
            logger.info("ONNX Runtime initialized with CPU support")
    
    def detect_faces(self, image: np.ndarray) -> List[dict]:
        """Detect faces in image"""
        # ⚡ Placeholder face detection (replace with proper detector if available)
        h, w = image.shape[:2]
        return [{
            'bbox': [w//4, h//4, w//2, h//2],  # x, y, width, height
        }]
    
    def extract_face_features(self, image: np.ndarray, face_info: dict) -> np.ndarray:
        """Extract source features from the face image"""
        x, y, w, h = face_info['bbox']
        
        # Crop and preprocess face (112x112 expected for feature extraction)
        face_crop = image[y:y+h, x:x+w]
        face_resized = cv2.resize(face_crop, (112, 112))
        face_normalized = face_resized.astype(np.float32) / 255.0
        face_input = np.transpose(face_normalized, (2, 0, 1))
        face_batch = np.expand_dims(face_input, axis=0)  # [1,3,112,112]
        
        # ⚡ Normally you'd run through a face encoder here to get [1,512]
        # For now, simulate feature extraction as a flat vector
        face_features = np.random.rand(1, 512).astype(np.float32)  # ⚡ Stub replacement
        return face_features
    
    def preprocess_target(self, face_crop: np.ndarray) -> np.ndarray:
        """Preprocess target face for ONNX model"""
        target_resized = cv2.resize(face_crop, (128, 128))
        target_normalized = target_resized.astype(np.float32) / 255.0
        target_input = np.transpose(target_normalized, (2, 0, 1))
        target_batch = np.expand_dims(target_input, axis=0)  # [1,3,128,128]
        return target_batch
    
    def swap_face(self, source_features: np.ndarray, target_image: np.ndarray) -> np.ndarray:
        """Perform face swapping"""
        try:
            target_faces = self.detect_faces(target_image)
            if not target_faces:
                logger.warning("No target faces detected, returning original image")
                return target_image
            
            target_face = target_faces[0]
            x, y, w, h = target_face['bbox']
            target_crop = target_image[y:y+h, x:x+w]
            target_batch = self.preprocess_target(target_crop)  # [1,3,128,128]

            # ⚡ Run ONNX model with both inputs
            inputs = {
                "source": source_features.astype(np.float32),
                "target": target_batch.astype(np.float32)
            }
            outputs = self.session.run(None, inputs)

            # ⚡ Postprocess output
            swapped_face = outputs[0][0].transpose(1, 2, 0) * 255.0
            swapped_face = swapped_face.astype(np.uint8)
            swapped_face = cv2.resize(swapped_face, (w, h))

            # ⚡ Blend into original frame
            result_image = target_image.copy()
            result_image[y:y+h, x:x+w] = swapped_face

            return result_image
        
        except Exception as e:
            logger.error(f"Face swapping failed: {e}")
            return target_image
    
    def process_frames_batch(
        self, 
        source_features: np.ndarray,   # ⚡ Changes Made: now takes precomputed features
        frames: List[np.ndarray]
    ) -> List[np.ndarray]:
        """Process multiple frames"""
        processed_frames = []
        
        for frame in frames:
            try:
                processed_frame = self.swap_face(source_features, frame)
                processed_frames.append(processed_frame)
            except Exception as e:
                logger.error(f"Frame processing error: {e}")
                processed_frames.append(frame)  # Fallback to original
        
        return processed_frames
