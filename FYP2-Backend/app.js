const express = require('express');
const cors = require('cors');
const morgan = require('morgan');
const mongoose = require('mongoose');
const { notFound, errorHandler } = require('./middleware/errorMiddleware');
const { isModelReady } = require('./services/mlService');

const app = express();

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Backend is running',
    db: mongoose.connection.readyState === 1 ? 'connected' : 'disconnected',
    modelReady: isModelReady(),
  });
});

app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/regions', require('./routes/regionRoutes'));
app.use('/api/dashboard', require('./routes/dashboardRoutes'));
app.use('/api/models', require('./routes/modelRoutes'));
app.use('/api/predictions', require('./routes/predictionRoutes'));
app.use('/api/alerts', require('./routes/alertRoutes'));
app.use('/api/outlook', require('./routes/outlookRoutes'));
app.use('/api/settings', require('./routes/settingRoutes'));
app.use('/api/analysis', require('./routes/analysisRoutes'));

app.use(notFound);
app.use(errorHandler);

module.exports = app;
