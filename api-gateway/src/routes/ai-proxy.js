const express = require('express');
const axios = require('axios');
const router = express.Router();

const BACKEND_SERVICE_URL = process.env.BACKEND_SERVICE_URL || 'http://127.0.0.1:8000';

// Universal proxy for all /api/v1/ai endpoints
router.all('/*', async (req, res) => {
  try {
    const targetUrl = `${BACKEND_SERVICE_URL}/api/v1/ai${req.path}`;
    const proxyHeaders = { ...req.headers };
    delete proxyHeaders.host;
    delete proxyHeaders['content-length'];

    console.log(`Proxying AI request: ${req.method} ${targetUrl}`);

    const response = await axios({
      method: req.method,
      url: targetUrl,
      data: req.body,
      params: req.query,
      headers: proxyHeaders,
      timeout: 300000 // 5 minutes for Ollama
    });

    res.status(response.status).json(response.data);
  } catch (error) {
    console.error('AI Proxy Error:', error.message);
    if (error.response) {
      res.status(error.response.status).json(error.response.data);
    } else {
      res.status(500).json({ message: 'AI Backend unreachable', error: error.message });
    }
  }
});

module.exports = router;
