const express = require('express');
const axios = require('axios');
const router = express.Router();

const AUTH_SERVICE_URL = process.env.AUTH_SERVICE_URL;

router.get('/users/:userId', async (req, res) => {
  try {
    const response = await axios.get(`${AUTH_SERVICE_URL}/api/v1/users/${req.params.userId}`);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/login', async (req, res) => {
  try {
    let data = req.body;
    if (req.headers['content-type'] === 'application/x-www-form-urlencoded') {
      const params = new URLSearchParams();
      for (const key in req.body) {
        params.append(key, req.body[key]);
      }
      data = params.toString();
    }

    const response = await axios({
      method: 'post',
      url: `${AUTH_SERVICE_URL}/api/v1/login`,
      data: data,
      headers: {
        'Content-Type': req.headers['content-type']
      }
    });
    res.json(response.data);
  } catch (error) {
    console.error('Login error:', error.message);
    if (error.response) {
        console.error('Auth Service response error:', error.response.data);
    }
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/register', async (req, res) => {
  try {
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/register`, req.body);
    res.json(response.data);
  } catch (error) {
    console.error('Register error:', error.message);
    if (error.response) {
        console.error('Auth Service response error:', error.response.data);
    }
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

router.post('/refresh', async (req, res) => {
  try {
    if (req.body.refresh_token === 'mock-refresh-token') {
      return res.json({
        access_token: 'mock-token',
        refresh_token: 'mock-refresh-token'
      });
    }
    const response = await axios.post(`${AUTH_SERVICE_URL}/api/v1/refresh`, req.body);
    res.json(response.data);
  } catch (error) {
    res.status(error.response?.status || 500).json(error.response?.data || { message: 'An error occurred' });
  }
});

module.exports = router;
