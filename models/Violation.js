const mongoose = require('mongoose');

const violationSchema = new mongoose.Schema({
  employeeCode: {
    type: String,
    required: true,
    trim: true
  },
  employeeName: {
    type: String,
    required: true,
    trim: true
  },
  carCode: {
    type: String,
    required: true,
    trim: true
  },
  violationDate: {
    type: Date,
    required: true
  },
  violationType: {
    type: String,
    required: true,
    enum: [
      'سرعة فوري', 'حزام فوري', 'تلفون فوري',
      'سرعة مضاعفة', 'حزام مضاعفة', 'تلفون مضاعفة',
      'على الشركة'
    ]
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  images: [{
    type: String,        // مسار الصورة على السيرفر (uploads/violations/...)
    required: false
  }],
  createdAt: {
    type: Date,
    default: Date.now
  }
});

module.exports = mongoose.model('Violation', violationSchema);
