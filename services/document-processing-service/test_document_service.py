import pytest
from httpx import AsyncClient, ASGITransport
from app.main import app

@pytest.mark.asyncio
async def test_health_check():
    """Test health check endpoint"""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        response = await client.get("/health")
        assert response.status_code == 200
        assert response.json()["status"] == "healthy"

@pytest.mark.asyncio
async def test_upload_document():
    """Test document upload"""
    async with AsyncClient(transport=ASGITransport(app=app), base_url="http://test") as client:
        # Create test file
        files = {
            "file": ("test.txt", b"This is test content", "text/plain")
        }
        data = {
            "user_id": "123e4567-e89b-12d3-a456-426614174000",
            "title": "Test Document",
            "is_public": "false"
        }
        
        response = await client.post(
            "/api/v1/documents/upload",
            files=files,
            data=data
        )
        
        assert response.status_code == 201
        assert "document_id" in response.json()
