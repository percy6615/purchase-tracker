// src/index.js — 家庭管理平台主伺服器
require('dotenv').config();
const express = require('express');
const cors    = require('cors');
const morgan  = require('morgan');

// 採購模組
const authRoutes      = require('./routes/auth');
const itemsRoutes     = require('./routes/items');
const purchasesRoutes = require('./routes/purchases');
const analyticsRoutes = require('./routes/analytics');
const invoiceRoutes   = require('./routes/invoice');

// 聯絡簿模組
const studentsRoutes  = require('./routes/students');
const logsRoutes      = require('./routes/logs');
const tasksRoutes     = require('./routes/tasks');
const ocrRoutes       = require('./routes/ocr');
const schoolAnalytics = require('./routes/schoolAnalytics');

const app  = express();
const PORT = process.env.PORT || 4000;

app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:3000' }));
app.use(express.json({ limit: '20mb' }));  // 加大 limit 支援 base64 圖片
app.use(morgan('dev'));

// ── 採購模組 ──────────────────────────────────────────────────────
app.use('/api/auth',      authRoutes);
app.use('/api/items',     itemsRoutes);
app.use('/api/purchases', purchasesRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/invoice',   invoiceRoutes);

// ── 聯絡簿模組 ────────────────────────────────────────────────────
app.use('/api/students',       studentsRoutes);
app.use('/api/logs',           logsRoutes);
app.use('/api/tasks',          tasksRoutes);
app.use('/api/ocr',            ocrRoutes);
app.use('/api/school-analytics', schoolAnalytics);

app.get('/api/health', (_, res) => res.json({ status: 'ok', version: '2.0', timestamp: new Date() }));

app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(err.statusCode || 500).json({ error: err.message || '伺服器錯誤' });
});

app.listen(PORT, () => console.log(`🚀 家庭管理平台 API on http://localhost:${PORT}`));
