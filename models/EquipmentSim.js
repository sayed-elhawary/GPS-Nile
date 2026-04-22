// models/EquipmentSim.js
const mongoose = require('mongoose');

const equipmentSimSchema = new mongoose.Schema({
  equipmentName: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    trim: true,
    default: ''
  },
  deviceType: {
    type: String,
    trim: true,
    default: ''
  },
  simType: {
    type: String,
    trim: true,
    default: ''
  },
  deviceSerial: {
    type: String,
    trim: true,
    default: ''
  },
  simNumber: {
    type: String,
    trim: true,
    default: ''        // ← مهم: غير مطلوب
  },
  simSerial: {
    type: String,
    trim: true,
    default: ''
  },
  packageRenewalDate: {
    type: Date,
    default: null
  },
  subscriptionRenewalDate: {
    type: Date,
    default: null
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes
equipmentSimSchema.index({ equipmentName: 1 });
equipmentSimSchema.index({ simNumber: 1 });
equipmentSimSchema.index({ simSerial: 1 });

// Middleware
equipmentSimSchema.pre('save', function (next) {
  if (this.equipmentName) this.equipmentName = this.equipmentName.trim();
  if (this.simNumber) this.simNumber = this.simNumber.trim();
  if (this.simSerial) this.simSerial = this.simSerial.trim();
  next();
});

// حل OverwriteModelError
const modelName = 'EquipmentSim';
module.exports = mongoose.models[modelName] 
  ? mongoose.models[modelName] 
  : mongoose.model(modelName, equipmentSimSchema);