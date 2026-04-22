// backend/index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const dotenv = require('dotenv');

// ====================== Load Environment Variables ======================
const envPath = path.join(__dirname, '.env');

console.log('🔍 Loading .env file from:', envPath);
console.log('📁 .env file exists?', fs.existsSync(envPath));

dotenv.config({ path: envPath });

console.log('🔍 MONGO_URI loaded:', process.env.MONGO_URI ? '✅ Found' : '❌ UNDEFINED!');
console.log('🔍 JWT_SECRET loaded:', process.env.JWT_SECRET ? '✅ Found' : '❌ UNDEFINED!');
console.log('🔍 NODE_ENV:', process.env.NODE_ENV || 'Not set');

// ====================== Express App ======================
const app = express();

// ====================== CORS Configuration (محسن للـ Electron) ======================
app.use(cors({
  origin: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
  credentials: true,
  optionsSuccessStatus: 204
}));

// Handle Preflight requests
app.options('*', (req, res) => {
  res.header('Access-Control-Allow-Origin', req.headers.origin || '*');
  res.header('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, PATCH, OPTIONS');
  res.header('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With, Accept');
  res.header('Access-Control-Allow-Credentials', 'true');
  res.status(204).end();
});

// ====================== Middleware ======================
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// ====================== Create uploads directories if not exist ======================
const uploadsDir = path.join(__dirname, 'uploads');
const receiptsDir = path.join(__dirname, 'uploads/receipts');

if (!fs.existsSync(uploadsDir)) {
  fs.mkdirSync(uploadsDir, { recursive: true });
  console.log('📁 Created uploads directory:', uploadsDir);
}

if (!fs.existsSync(receiptsDir)) {
  fs.mkdirSync(receiptsDir, { recursive: true });
  console.log('📁 Created receipts directory:', receiptsDir);
}

// ====================== Static files for uploads ======================
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));
console.log('📁 Static files served from:', path.join(__dirname, 'uploads'));

// ====================== Direct receipt access route ======================
app.get('/receipts/:filename', (req, res) => {
  const filename = req.params.filename;
  const filepath = path.join(__dirname, 'uploads/receipts', filename);
  
  console.log(`🔍 Looking for receipt: ${filename}`);
  console.log(`📁 Full path: ${filepath}`);
  
  if (fs.existsSync(filepath)) {
    console.log(`✅ Sending file: ${filename}`);
    res.sendFile(filepath);
  } else {
    console.log(`❌ File not found: ${filename}`);
    res.status(404).json({ 
      success: false, 
      error: 'File not found',
      filename: filename,
      searchedPath: filepath
    });
  }
});

// ====================== Test route to list all receipts ======================
app.get('/api/list-receipts', (req, res) => {
  const receiptsDir = path.join(__dirname, 'uploads/receipts');
  
  fs.readdir(receiptsDir, (err, files) => {
    if (err) {
      return res.status(500).json({ 
        success: false, 
        error: err.message 
      });
    }
    
    const receiptFiles = files.filter(file => {
      const ext = path.extname(file).toLowerCase();
      return ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(ext);
    });
    
    const receipts = receiptFiles.map(file => ({
      filename: file,
      url: `/uploads/receipts/${file}`,
      directUrl: `/receipts/${file}`,
      fullUrl: `http://localhost:${process.env.PORT || 5000}/receipts/${file}`
    }));
    
    res.json({
      success: true,
      count: receipts.length,
      receipts: receipts,
      directory: receiptsDir
    });
  });
});

// ====================== Routes ======================
app.use('/api/auth', require('./routes/auth'));
app.use('/api/cameras', require('./routes/cameras'));
app.use('/api/violations', require('./routes/violations'));
app.use('/api/client-data', require('./routes/clientData'));
app.use('/api/equipment-sims', require('./routes/equipment'));
app.use('/api/documents', require('./routes/documents'));
app.use('/api/housing', require('./routes/housing'));
app.use('/api/security-staff', require('./routes/securityStaff'));
app.use('/api/gps-stock', require('./routes/gpsStock'));
app.use('/api/pr-accounts', require('./routes/prAccounts'));
app.use('/api/company-equipment', require('./routes/companyEquipment'));
// أضف هذا مع باقي الـ routes
const employeesRoutes = require('./routes/employees');
app.use('/api/employees', employeesRoutes);

// أضف مع باقي الـ routes
const maintenanceReportsRoutes = require('./routes/maintenanceReports');
app.use('/api/maintenance-reports', maintenanceReportsRoutes);
// أضف مع باقي الـ routes
const driverFollowUpRoutes = require('./routes/driverFollowUp');
app.use('/api/driver-followup', driverFollowUpRoutes);

// ====================== Test Route ======================
app.get('/', (req, res) => {
  res.json({
    success: true,
    message: '✅ NileMix Backend is running successfully!',
    environment: process.env.NODE_ENV || 'production',
    port: process.env.PORT || 5000,
    mongoStatus: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    time: new Date().toISOString(),
    uploads: {
      directory: uploadsDir,
      receipts: receiptsDir,
      staticUrl: '/uploads/receipts/',
      directUrl: '/receipts/'
    }
  });
});

// ====================== 404 Handler ======================
app.use((req, res) => {
  console.log(`❌ Route not found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: 'Route not found',
    requestedUrl: req.originalUrl
  });
});

// ====================== Error Handler ======================
app.use((err, req, res, next) => {
  console.error('❌ Server Error:', err);
  
  if (err.code === 'LIMIT_FILE_SIZE') {
    return res.status(400).json({ 
      success: false,
      message: 'حجم الملف كبير جداً. الحد الأقصى 5MB' 
    });
  }
  
  if (err.message === 'Only image files are allowed (jpeg, jpg, png, gif, webp)') {
    return res.status(400).json({ 
      success: false,
      message: err.message 
    });
  }
  
  res.status(500).json({
    success: false,
    message: 'حدث خطأ في الخادم',
    error: process.env.NODE_ENV === 'development' ? err.message : undefined
  });
});

// ====================== MongoDB Connection ======================
if (!process.env.MONGO_URI) {
  console.error('❌ CRITICAL ERROR: MONGO_URI is missing in .env file!');
} else {
  console.log('🔄 Attempting to connect to MongoDB...');
  mongoose.connect(process.env.MONGO_URI, {
    useNewUrlParser: true,
    useUnifiedTopology: true,
    serverSelectionTimeoutMS: 15000,
    socketTimeoutMS: 45000,
  })
    .then(() => console.log('✅ MongoDB Connected Successfully'))
    .catch(err => {
      console.error('❌ MongoDB Connection Error:', err.message);
      if (err.message.includes('ECONNREFUSED')) {
        console.error('💡 Make sure MongoDB service is running on your computer');
      }
    });
}

// ====================== Start Server ======================
const PORT = process.env.PORT || 5000;

app.listen(PORT, '0.0.0.0', () => {
  console.log('=======================================');
  console.log('🚀 NileMix Backend Started Successfully');
  console.log('=======================================');
  console.log(`🌐 Port          : ${PORT}`);
  console.log(`🌐 Local URL     : http://localhost:${PORT}`);
  console.log(`🌐 Network URL   : http://192.168.127.141:${PORT}`);
  console.log(`📁 Uploads dir   : ${uploadsDir}`);
  console.log(`📁 Receipts dir  : ${receiptsDir}`);
  console.log(`🖼️  Receipts URL  : http://localhost:${PORT}/uploads/receipts/`);
  console.log(`🖼️  Direct URL    : http://localhost:${PORT}/receipts/`);
  console.log('✅ Ready for Electron Frontend');
  console.log('=======================================');
});

module.exports = app;