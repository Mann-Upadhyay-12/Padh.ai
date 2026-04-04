const express = require('express');
const axios = require('axios');
const router = express.Router();
const multer = require('multer');
const FormData = require('form-data');
const { authorizeRoles } = require('../middleware/auth');

const fs = require('fs');
const path = require('path');

const DOCUMENT_PROCESSING_SERVICE_URL = process.env.DOCUMENT_PROCESSING_SERVICE_URL;
const PDF_HOSTING_SERVICE_URL = process.env.PDF_HOSTING_SERVICE_URL;

// Configure disk storage for large files
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    const uploadDir = '/tmp/uploads/';
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }
    cb(null, uploadDir);
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({ storage: storage });

router.post('/upload', authorizeRoles('admin', 'teacher', 'student'), upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: 'No file uploaded' });
    }

    console.log(`Proxying upload for ${req.file.originalname} (${req.file.size} bytes)`);
    const formData = new FormData();
    formData.append('file', fs.createReadStream(req.file.path), {
      filename: req.file.originalname,
      contentType: req.file.mimetype,
    });
    
    // Forward all form fields
    for (const key in req.body) {
      formData.append(key, req.body[key]);
    }

    const response = await axios.post(`${DOCUMENT_PROCESSING_SERVICE_URL}/api/v1/documents/upload`, formData, {
      headers: {
        ...formData.getHeaders(),
        'Authorization': req.headers['authorization']
      },
      timeout: 600000, // 10 minutes timeout for large files
    });
    
    // Clean up temporary file
    fs.unlinkSync(req.file.path);
    
    res.json(response.data);
  } catch (error) {
    // Clean up temporary file on error
    if (req.file && req.file.path && fs.existsSync(req.file.path)) {
      try {
        fs.unlinkSync(req.file.path);
      } catch (unlinkError) {
        console.error('Failed to delete temp file:', unlinkError.message);
      }
    }
    
    console.error('--- UPLOAD PROXY ERROR ---');
    console.error('Message:', error.message);
    if (error.response) {
      console.error('Response status:', error.response.status);
      console.error('Response data:', JSON.stringify(error.response.data));
    } else if (error.request) {
      console.error('No response received from downstream service');
    }
    console.error('---------------------------');
    
    const status = error.response?.status || 500;
    const data = error.response?.data || { message: 'An error occurred during upload: ' + error.message };
    res.status(status).json(data);
  }
});

router.get('/download/:documentId', async (req, res) => {
  try {
    let documentId = req.params.documentId;
    // Strip any file extension (.pdf, .mp4, etc)
    const lastDotIndex = documentId.lastIndexOf('.');
    if (lastDotIndex !== -1) {
      documentId = documentId.substring(0, lastDotIndex);
    }
    
    const response = await axios.get(`${DOCUMENT_PROCESSING_SERVICE_URL}/api/v1/documents/${documentId}/download`, {
      responseType: 'stream'
    });
    
    res.setHeader('Content-Type', response.headers['content-type']);
    res.setHeader('Content-Disposition', response.headers['content-disposition']);
    response.data.pipe(res);
  } catch (error) {
    console.error('Download proxy error:', error.message);
    res.status(error.response?.status || 500).json({ message: 'Failed to download document' });
  }
});

router.post('/chat', async (req, res) => {
  try {
    const { message, documentId, sessionId } = req.body;
    
    // Transform request for new AI backend schema
    const backendRequest = {
      user_query: message,
      context: {
        document_segments: [], // Empty for now or fetch from session-service
        chat_history: []       // Empty for now
      }
    };

    const BACKEND_SERVICE_URL = process.env.BACKEND_SERVICE_URL || 'http://127.0.0.1:8000';
    const response = await axios.post(`${BACKEND_SERVICE_URL}/api/v1/ai/chat`, backendRequest, {
        headers: {
            'x-user-id': req.headers['x-user-id'],
            'x-user-role': req.headers['x-user-role']
        },
        timeout: 300000
    });
    
    // Return adapted response
    res.json(response.data);
  } catch (error) {
    console.error('Chat proxy error:', error.message);
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
