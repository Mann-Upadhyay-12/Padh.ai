const express = require('express');
const axios = require('axios');
const router = express.Router();

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL;

// Helper to get headers for forwarding
const getForwardHeaders = (req) => ({
  'Authorization': req.headers['authorization'],
  'x-user-id': req.headers['x-user-id'],
  'x-user-role': req.headers['x-user-role'],
  'Content-Type': 'application/json'
});

router.get('/courses', async (req, res) => {
  try {
    const response = await axios.get(`${AUTH_SERVICE_URL}/api/v1/content/courses`, {
      params: req.query,
      headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/courses', async (req, res) => {
  try {
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/content/courses`, req.body, {
        params: req.query,
        headers: getForwardHeaders(req)
    });
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.get('/topics/:topicSlug', async (req, res) => {
    try {
      const response = await axios.get(`${AUTH_SERVICE_URL}/api/v1/content/topics/${req.params.topicSlug}`, {
        params: req.query,
        headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      console.error('Topics error:', error.message);
      if (error.response) {
          console.error('Auth Service response error:', error.response.data);
      }
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

router.post('/progress', async (req, res) => {
    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/content/progress`, req.body, {
          headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

router.post('/notes', async (req, res) => {
    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/content/notes`, req.body, {
          headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

router.post('/test/generate', async (req, res) => {
    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/content/test/generate`, req.body, {
          headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

router.post('/test/submit', async (req, res) => {
    try {
      const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/content/test/submit`, req.body, {
          headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

router.get('/courses/:courseId/aids', async (req, res) => {
    try {
      const response = await axios.get(`${AUTH_SERVICE_URL}/api/v1/content/courses/${req.params.courseId}/aids`, {
          headers: getForwardHeaders(req)
      });
      res.json(response.data);
    } catch (error) {
      res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
    }
});

module.exports = router;
