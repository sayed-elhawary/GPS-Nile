// backend/models/DriverFollowUp.js
const mongoose = require('mongoose');

const driverFollowUpSchema = new mongoose.Schema({
  code: {
    type: String,
    required: [true, 'الكود مطلوب'],
    trim: true
  },
  carType: {
    type: String,
    required: [true, 'نوع السيارة مطلوب'],
    trim: true
  },
  management: {
    type: String,
    default: '',
    trim: true
  },
  plateNumber: {
    type: String,
    required: [true, 'رقم اللوحة مطلوب'],
    trim: true
  },
  driverName: {
    type: String,
    default: '',
    trim: true
  },
  phoneNumber: {
    type: String,
    default: '',
    trim: true
  },
  notes: {
    type: String,
    default: ''
  },
  carCategory: {
    type: String,
    enum: ['ملاكي', 'نقل', 'أجرة', 'ميني باص', 'أخرى'],
    default: 'ملاكي'
  },
  status: {
    type: String,
    enum: ['نشطة', 'تحت الصيانة', 'موقوفة', 'مباعة', 'بدون سائق'],
    default: 'نشطة'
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

driverFollowUpSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('DriverFollowUp', driverFollowUpSchema);