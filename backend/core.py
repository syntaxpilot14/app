import cv2
import numpy as np
import torch
from typing import List, Tuple, Optional
import logging

logger = logging.getLogger(__name__)

class Core:
    """Core face swapping utilities and algorithms"""
    
    @staticmethod
    def align_face(image: np.ndarray, landmarks: np.ndarray, target_size: Tuple[int, int] = (112, 112)) -> Tuple[np.ndarray, np.ndarray]:
        """Align face using landmarks"""
        
        # Define reference landmarks for alignment
        reference_landmarks = np.array([
            [30.2946, 51.6963],  # left eye
            [65.5318, 51.5014],  # right eye
            [48.0252, 71.7366],  # nose tip
            [33.5493, 92.3655],  # left mouth corner
            [62.7299, 92.2041]   # right mouth corner
        ], dtype=np.float32)
        
        # Scale reference landmarks to target size
        reference_landmarks[:, 0] *= target_size[0] / 96
        reference_landmarks[:, 1] *= target_size[1] / 112
        
        # Calculate transformation matrix
        transformation_matrix = cv2.estimateAffinePartial2D(
            landmarks.astype(np.float32),
            reference_landmarks
        )[0]
        
        # Apply transformation
        aligned_face = cv2.warpAffine(
            image,
            transformation_matrix,
            target_size,
            flags=cv2.INTER_LINEAR
        )
        
        return aligned_face, transformation_matrix
    
    @staticmethod
    def blend_faces(
        target_image: np.ndarray,
        swapped_face: np.ndarray,
        target_landmarks: np.ndarray,
        blend_ratio: float = 0.8
    ) -> np.ndarray:
        """Blend swapped face into target image seamlessly"""
        
        try:
            # Create face mask
            mask = Core.create_face_mask(target_image.shape[:2], target_landmarks)
            
            # Apply Gaussian blur to mask for smooth blending
            mask_blurred = cv2.GaussianBlur(mask, (21, 21), 11)
            mask_normalized = mask_blurred.astype(np.float32) / 255.0
            
            # Expand mask to 3 channels
            mask_3d = np.stack([mask_normalized] * 3, axis=2)
            
            # Color correction
            swapped_face_corrected = Core.color_correct_face(
                swapped_face, 
                target_image, 
                target_landmarks
            )
            
            # Blend images
            result = target_image.astype(np.float32)
            face_region = swapped_face_corrected.astype(np.float32)
            
            blended = (
                result * (1 - mask_3d * blend_ratio) + 
                face_region * mask_3d * blend_ratio
            )
            
            return blended.astype(np.uint8)
            
        except Exception as e:
            logger.error(f"Face blending failed: {e}")
            return target_image
    
    @staticmethod
    def create_face_mask(image_shape: Tuple[int, int], landmarks: np.ndarray) -> np.ndarray:
        """Create a mask for face region based on landmarks"""
        mask = np.zeros(image_shape, dtype=np.uint8)
        
        # Create convex hull from landmarks
        hull = cv2.convexHull(landmarks.astype(np.int32))
        cv2.fillPoly(mask, [hull], 255)
        
        return mask
    
    @staticmethod
    def color_correct_face(
        source_face: np.ndarray,
        target_image: np.ndarray,
        target_landmarks: np.ndarray
    ) -> np.ndarray:
        """Apply color correction to match target image lighting"""
        
        try:
            # Extract target face region for color reference
            bbox = cv2.boundingRect(target_landmarks.astype(np.int32))
            x, y, w, h = bbox
            target_face_region = target_image[y:y+h, x:x+w]
            
            # Calculate color statistics
            source_mean = np.mean(source_face, axis=(0, 1))
            target_mean = np.mean(target_face_region, axis=(0, 1))
            
            source_std = np.std(source_face, axis=(0, 1))
            target_std = np.std(target_face_region, axis=(0, 1))
            
            # Apply color transfer
            corrected_face = source_face.astype(np.float32)
            
            for i in range(3):  # For each color channel
                corrected_face[:, :, i] = (
                    (corrected_face[:, :, i] - source_mean[i]) * 
                    (target_std[i] / source_std[i]) + 
                    target_mean[i]
                )
            
            # Clip values to valid range
            corrected_face = np.clip(corrected_face, 0, 255)
            
            return corrected_face.astype(np.uint8)
            
        except Exception as e:
            logger.error(f"Color correction failed: {e}")
            return source_face
    
    @staticmethod
    def enhance_quality(image: np.ndarray) -> np.ndarray:
        """Apply quality enhancement to the final result"""
        try:
            # Apply bilateral filter for noise reduction while preserving edges
            enhanced = cv2.bilateralFilter(image, 9, 75, 75)
            
            # Sharpen slightly
            kernel = np.array([[-1,-1,-1], [-1,9,-1], [-1,-1,-1]])
            sharpened = cv2.filter2D(enhanced, -1, kernel)
            
            # Blend original and sharpened
            result = cv2.addWeighted(enhanced, 0.7, sharpened, 0.3, 0)
            
            return result
            
        except Exception as e:
            logger.error(f"Quality enhancement failed: {e}")
            return image
    
    @staticmethod
    def batch_process_frames(
        frames: List[np.ndarray],
        processing_function,
        batch_size: int = 8
    ) -> List[np.ndarray]:
        """Process frames in batches for GPU efficiency"""
        processed_frames = []
        
        for i in range(0, len(frames), batch_size):
            batch = frames[i:i+batch_size]
            
            try:
                # Process batch
                batch_results = processing_function(batch)
                processed_frames.extend(batch_results)
                
            except Exception as e:
                logger.error(f"Batch processing failed: {e}")
                # Fallback to original frames
                processed_frames.extend(batch)
        
        return processed_frames