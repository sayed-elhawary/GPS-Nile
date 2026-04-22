// backend/models/MaintenanceReport.js
const mongoose = require('mongoose');

const maintenanceReportSchema = new mongoose.Schema({
  equipmentCode: {
    type: String,
    required: [true, 'كود المعدة مطلوب'],
    trim: true
  },
  station: {
    type: String,
    required: [true, 'المحطة التابع لها مطلوبة'],
    trim: true
  },
  deviceStatus: {
    type: String,
    required: [true, 'موقف الجهاز مطلوب'],
    enum: [
      'يعمل / الجهاز بالمعدة',
      'لا يعمل / الجهاز بالمعدة',
      'يعمل / الجهاز خارج المعدة',
      'لا يعمل / الجهاز خارج المعدة'
    ],
    default: 'يعمل / الجهاز بالمعدة'
  },
  stopReason: {
    type: String,
    required: [true, 'سبب الإيقاف مطلوب'],
    trim: true
  },
  maintenanceType: {
    type: String,
    required: [true, 'نوع الصيانة مطلوب'],
    trim: true
  },
  location: {
    type: String,
    required: [true, 'الموقع مطلوب'],
    trim: true
  },
  stopDuration: {
    type: String,
    required: [true, 'مدة الإيقاف مطلوبة'],
    trim: true
  },
  notes: {
    type: String,
    default: ''
  },
  reportDate: {
    type: Date,
    default: Date.now
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

maintenanceReportSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('MaintenanceReport', maintenanceReportSchema);