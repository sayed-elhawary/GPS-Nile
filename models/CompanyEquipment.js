const mongoose = require('mongoose');

const companyEquipmentSchema = new mongoose.Schema({
  serialNumber: {
    type: String,
    default: ''
  },
  vehicleType: {
    type: String,
    required: true,
    default: 'خلاط خرسانة'
  },
  carCode: {
    type: String,
    required: true,
    trim: true,
    unique: true  // ⚠️ أضف هذا - مهم جداً
  },
  carNumber: {
    type: String,
    default: ''
  },
  engineNumber: {
    type: String,
    default: ''
  },
  chassisNumber: {
    type: String,
    default: ''
  },
  licenseExpiryDate: {
    type: Date,
    default: null
  },
  purchaseDate: {
    type: Date,
    default: null
  },
  taxExpiryDate: {
    type: Date,
    default: null
  },
  insuranceExpiryDate: {
    type: Date,
    default: null
  },
  insuranceCompany: {
    type: String,
    default: ''
  },
  permitLicense: {
    type: String,
    default: ''
  },
  notes: {
    type: String,
    default: ''
  },
  createdBy: {
    type: String,
    required: true
  }
}, {
  timestamps: true  // ⚠️ استخدم هذا بدلاً من createdAt/updatedAt اليدوية
});

// لا تحتاج pre('save') لأن timestamps:true تفعل ذلك تلقائياً

module.exports = mongoose.model('CompanyEquipment', companyEquipmentSchema);