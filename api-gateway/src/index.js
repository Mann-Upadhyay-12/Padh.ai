const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
require('dotenv').config();

const app = express();


app.use(helmet());
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

app.get('/health', (req, res) => {
  res.json({ status: 'healthy', service: 'API Gateway' });
});

const routes = require('./routes');
app.use('/api', routes);

const fs = require('fs');
const path = require('path');
const UPLOAD_DIR = '/tmp/uploads/';

const cleanupOldUploads = () => {
  if (!fs.existsSync(UPLOAD_DIR)) return;

  fs.readdir(UPLOAD_DIR, (err, files) => {
    if (err) return;

    const now = Date.now();
    const oneHour = 60 * 60 * 1000;

    files.forEach(file => {
      const filePath = path.join(UPLOAD_DIR, file);
      fs.stat(filePath, (err, stats) => {
        if (err) return;
        if (now - stats.mtimeMs > oneHour) {
          fs.unlink(filePath, () => {});
        }
      });
    });
  });
};

setInterval(cleanupOldUploads, 60 * 60 * 1000);

const PORT = process.env.PORT || 5000;
app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 API Gateway running on port ${PORT}`);
});
