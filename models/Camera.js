// backend/models/Camera.js
const mongoose = require('mongoose');

const cameraSchema = new mongoose.Schema({
  // ===== الحقول الأساسية =====
  location: { 
    type: String, 
    required: true,
    trim: true 
  },
  
  // ===== أنواع الكاميرات (حقول منفصلة لكل نوع) =====
  cameraType_mm: {
    type: Number,
    default: 0,
    min: 0
  },
  cameraType_4m: {
    type: Number,
    default: 0,
    min: 0
  },
  cameraType_5m: {
    type: Number,
    default: 0,
    min: 0
  },
  cameraType_6m: {
    type: Number,
    default: 0,
    min: 0
  },
  
  // ===== إجمالي الكاميرات (يتم حسابه تلقائياً) =====
  numCameras: { 
    type: Number, 
    default: 0,
    min: 0
  },
  
  // ===== حقول الاستبريزر (منفصلة كـ text) =====
  stabilizer: {
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== USB (حقل منفصل) =====
  usb: {
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== انفرتر (حقل منفصل) =====
  inverter: {
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== نوع الروتر =====
  routerType: { 
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== نوع الشاشة =====
  screenType: {
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== السويتش كام فولت =====
  switchVoltage: {
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== السويتش كام مخرج (8-16-24) =====
  switchPorts: {
    type: String,
    enum: ['8', '16', '24', ''],
    default: ''
  },
  
  // ===== رقم الشريحة =====
  simNumber: { 
    type: String, 
    required: true,
    trim: true 
  },
  
  // ===== سيريال الشريحة =====
  simSerial: { 
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== تاريخ تجديد الباقة =====
  renewalDate: {
    type: Date,
    required: false
  },
  
  // ===== ملاحظات =====
  notes: { 
    type: String,
    trim: true,
    default: ''
  },
  
  // ===== تاريخ الإنشاء =====
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Middleware: حساب إجمالي الكاميرات تلقائياً قبل الحفظ
cameraSchema.pre('save', function(next) {
  const mm = this.cameraType_mm || 0;
  const m4 = this.cameraType_4m || 0;
  const m5 = this.cameraType_5m || 0;
  const m6 = this.cameraType_6m || 0;
  this.numCameras = mm + m4 + m5 + m6;
  next();
});

// Middleware: حساب إجمالي الكاميرات تلقائياً قبل التحديث
cameraSchema.pre('findOneAndUpdate', function(next) {
  const update = this.getUpdate();
  if (update.cameraType_mm !== undefined || update.cameraType_4m !== undefined || 
      update.cameraType_5m !== undefined || update.cameraType_6m !== undefined) {
    const mm = update.cameraType_mm || 0;
    const m4 = update.cameraType_4m || 0;
    const m5 = update.cameraType_5m || 0;
    const m6 = update.cameraType_6m || 0;
    update.numCameras = mm + m4 + m5 + m6;
  }
  next();
});

module.exports = mongoose.model('Camera', cameraSchema);