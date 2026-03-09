import os
import hashlib
import shutil
import logging
from pathlib import Path
from typing import Optional, Dict
from uuid import uuid4

from app.config import get_settings

logger = logging.getLogger(__name__)
settings = get_settings()

class StorageService:
    """Handle file storage (local, S3, MinIO)"""
    
    def __init__(self):
        self.storage_type = settings.STORAGE_TYPE
        
        if self.storage_type == "local":
            # Create storage directory
            Path(settings.LOCAL_STORAGE_PATH).mkdir(parents=True, exist_ok=True)
        
        elif self.storage_type == "s3":
            import boto3
            self.s3_client = boto3.client(
                's3',
                aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
                aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
                region_name=settings.S3_REGION
            )
        
        elif self.storage_type == "minio":
            from minio import Minio
            self.minio_client = Minio(
                settings.MINIO_ENDPOINT,
                access_key=settings.MINIO_ACCESS_KEY,
                secret_key=settings.MINIO_SECRET_KEY,
                secure=False
            )
            # Create bucket if not exists
            if not self.minio_client.bucket_exists(settings.MINIO_BUCKET_NAME):
                self.minio_client.make_bucket(settings.MINIO_BUCKET_NAME)
    
    def calculate_file_hash(self, file_path: str) -> str:
        """Calculate SHA-256 hash of file"""
        sha256_hash = hashlib.sha256()
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256_hash.update(byte_block)
        return sha256_hash.hexdigest()
    
    async def save_file(self, file_content: bytes, filename: str, user_id: str) -> Dict:
        """Save uploaded file"""
        
        # Generate unique filename
        file_ext = Path(filename).suffix
        unique_name = f"{uuid4()}{file_ext}"
        
        if self.storage_type == "local":
            # Save to local storage - Flattened for shared volume compatibility
            storage_dir = Path(settings.LOCAL_STORAGE_PATH)
            storage_dir.mkdir(parents=True, exist_ok=True)
            
            file_path = storage_dir / unique_name
            
            with open(file_path, 'wb') as f:
                f.write(file_content)
            
            file_hash = self.calculate_file_hash(str(file_path))
            
            return {
                'success': True,
                'file_path': str(file_path),
                'file_size': len(file_content),
                'file_hash': file_hash
            }
        
        elif self.storage_type == "s3":
            # Upload to S3
            key = f"{user_id}/{unique_name}"
            
            self.s3_client.put_object(
                Bucket=settings.S3_BUCKET_NAME,
                Key=key,
                Body=file_content
            )
            
            return {
                'success': True,
                'file_path': key,
                'file_size': len(file_content),
                'file_hash': hashlib.sha256(file_content).hexdigest()
            }
        
        elif self.storage_type == "minio":
            # Upload to MinIO
            from io import BytesIO
            
            key = f"{user_id}/{unique_name}"
            
            self.minio_client.put_object(
                settings.MINIO_BUCKET_NAME,
                key,
                BytesIO(file_content),
                length=len(file_content)
            )
            
            return {
                'success': True,
                'file_path': key,
                'file_size': len(file_content),
                'file_hash': hashlib.sha256(file_content).hexdigest()
            }
    
    def get_file_path(self, stored_path: str) -> str:
        """Get actual local file path for reading, downloading if necessary"""
        if self.storage_type == "local":
            return stored_path
        
        # For remote storage, download to temp location
        import tempfile
        temp_dir = Path(tempfile.gettempdir()) / "doc-processing"
        temp_dir.mkdir(parents=True, exist_ok=True)
        
        local_path = temp_dir / Path(stored_path).name
        
        try:
            if self.storage_type == "s3":
                self.s3_client.download_file(
                    settings.S3_BUCKET_NAME,
                    stored_path,
                    str(local_path)
                )
            elif self.storage_type == "minio":
                self.minio_client.fget_object(
                    settings.MINIO_BUCKET_NAME,
                    stored_path,
                    str(local_path)
                )
            return str(local_path)
        except Exception as e:
            logger.error(f"Failed to download file from {self.storage_type}: {str(e)}")
            return ""
    
    async def delete_file(self, file_path: str) -> bool:
        """Delete file from storage"""
        try:
            if self.storage_type == "local":
                if os.path.exists(file_path):
                    os.remove(file_path)
            
            elif self.storage_type == "s3":
                self.s3_client.delete_object(
                    Bucket=settings.S3_BUCKET_NAME,
                    Key=file_path
                )
            
            elif self.storage_type == "minio":
                self.minio_client.remove_object(
                    settings.MINIO_BUCKET_NAME,
                    file_path
                )
            
            return True
        
        except Exception as e:
            logger.error(f"Failed to delete file: {str(e)}")
            return False