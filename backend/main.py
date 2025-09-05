from fastapi import FastAPI, File, UploadFile, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
import uvicorn
import os
import uuid
from datetime import datetime
import logging
import torch
import cv2
import numpy as np

# Import your existing face swapping modules
from face_swapper import FaceSwapper
from predictor import Predictor
from core import Core

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="FaceSwap AI API", version="1.0.0")

# Configure CORS for mobile app
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Configure for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global variables
GPU_AVAILABLE = torch.cuda.is_available()
face_swapper = None
processing_jobs = {}

# Initialize face swapper on startup
@app.on_event("startup")
async def startup_event():
    global face_swapper
    
    try:
        if GPU_AVAILABLE:
            logger.info("🚀 GPU mode enabled - CUDA available")
            device = "cuda"
        else:
            logger.info("⚠️  CPU mode - GPU not available")
            device = "cpu"
        
        face_swapper = FaceSwapper(device=device)
        logger.info("Face swapper initialized successfully")
        
        os.makedirs("output", exist_ok=True)
        os.makedirs("temp", exist_ok=True)
        
    except Exception as e:
        logger.error(f"Failed to initialize face swapper: {e}")
        raise

class ProcessingJob:
    def __init__(self, job_id: str):
        self.job_id = job_id
        self.status = "queued"
        self.progress = 0
        self.created_at = datetime.now()
        self.video_url = None
        self.error = None

@app.get("/")
async def root():
    return {"message": "FaceSwap AI API", "version": "1.0.0"}

@app.get("/status")
async def get_server_status():
    return {
        "status": "running",
        "mode": "GPU" if GPU_AVAILABLE else "CPU",
        "version": "1.0.0",
        "gpu_available": GPU_AVAILABLE,
        "device_count": torch.cuda.device_count() if GPU_AVAILABLE else 0
    }

@app.post("/process")
async def process_video(
    background_tasks: BackgroundTasks,
    face_image: UploadFile = File(...),
    target_video: UploadFile = File(...)
):
    """Process face swapping for uploaded image and video"""
    
    if not face_image.content_type.startswith('image/'):
        raise HTTPException(status_code=400, detail="Face file must be an image")
    
    if not target_video.content_type.startswith('video/'):
        raise HTTPException(status_code=400, detail="Target file must be a video")
    
    job_id = str(uuid.uuid4())
    
    job = ProcessingJob(job_id)
    processing_jobs[job_id] = job
    
    face_image_path = f"temp/face_{job_id}.jpg"
    target_video_path = f"temp/target_{job_id}.mp4"
    
    with open(face_image_path, "wb") as f:
        content = await face_image.read()
        f.write(content)
    
    with open(target_video_path, "wb") as f:
        content = await target_video.read()
        f.write(content)
    
    background_tasks.add_task(
        process_face_swap_async, 
        job_id, 
        face_image_path, 
        target_video_path
    )
    
    return {"jobId": job_id, "status": "queued"}

@app.get("/status/{job_id}")
async def get_processing_status(job_id: str):
    if job_id not in processing_jobs:
        raise HTTPException(status_code=404, detail="Job not found")
    
    job = processing_jobs[job_id]
    
    response = {
        "jobId": job.job_id,
        "status": job.status,
        "progress": job.progress,
    }
    
    if job.video_url:
        response["videoUrl"] = job.video_url
    
    if job.error:
        response["error"] = job.error
    
    return response

@app.get("/download/{filename}")
async def download_video(filename: str):
    file_path = f"output/{filename}"
    
    if not os.path.exists(file_path):
        raise HTTPException(status_code=404, detail="File not found")
    
    return FileResponse(
        file_path,
        media_type="video/mp4",
        filename=filename
    )

async def process_face_swap_async(job_id: str, face_image_path: str, target_video_path: str):
    """Background task for face swapping processing"""
    global face_swapper
    
    job = processing_jobs[job_id]
    
    try:
        job.status = "processing"
        
        # Load face image
        face_image = cv2.imread(face_image_path)
        if face_image is None:
            raise Exception("Failed to load face image")
        
        # Extract source features once (⚡ Changes Made)
        source_faces = face_swapper.detect_faces(face_image)
        if not source_faces:
            raise Exception("No face detected in source image")
        source_face = source_faces[0]
        source_features = face_swapper.extract_face_features(face_image, source_face)  # [1,512]
        
        # Open video
        cap = cv2.VideoCapture(target_video_path)
        if not cap.isOpened():
            raise Exception("Failed to open target video")
        
        fps = int(cap.get(cv2.CAP_PROP_FPS))
        width = int(cap.get(cv2.CAP_PROP_FRAME_WIDTH))
        height = int(cap.get(cv2.CAP_PROP_FRAME_HEIGHT))
        total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
        
        output_filename = f"faceswap_{job_id}.mp4"
        output_path = f"output/{output_filename}"
        
        fourcc = cv2.VideoWriter_fourcc(*'mp4v')
        out = cv2.VideoWriter(output_path, fourcc, fps, (width, height))
        
        frame_count = 0
        batch_size = 8 if GPU_AVAILABLE else 1
        frames_batch = []
        
        while True:
            ret, frame = cap.read()
            if not ret:
                break
            
            frames_batch.append(frame)
            
            if len(frames_batch) == batch_size or frame_count == total_frames - 1:
                try:
                    processed_frames = face_swapper.process_frames_batch(
                        source_features,   # ⚡ Changes Made
                        frames_batch
                    )
                    
                    for processed_frame in processed_frames:
                        out.write(processed_frame)
                    
                except Exception as e:
                    logger.error(f"Frame processing error: {e}")
                    for frame in frames_batch:
                        out.write(frame)
                
                frames_batch = []
            
            frame_count += 1
            progress = int((frame_count / total_frames) * 100)
            job.progress = progress
            
            if progress % 10 == 0:
                logger.info(f"Job {job_id}: {progress}% complete")
        
        cap.release()
        out.release()
        
        job.video_url = f"/download/{output_filename}"
        job.status = "completed"
        job.progress = 100
        
        logger.info(f"Job {job_id} completed successfully")
        
    except Exception as e:
        logger.error(f"Job {job_id} failed: {e}")
        job.status = "failed"
        job.error = str(e)
    
    finally:
        try:
            if os.path.exists(face_image_path):
                os.remove(face_image_path)
            if os.path.exists(target_video_path):
                os.remove(target_video_path)
        except Exception as e:
            logger.error(f"Cleanup error: {e}")

if __name__ == "__main__":
    uvicorn.run(
        "main:app", 
        host="0.0.0.0", 
        port=8000, 
        reload=True,
        log_level="info"
    )
