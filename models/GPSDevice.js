const mongoose = require('mongoose');

const gpsDeviceSchema = new mongoose.Schema({
  serial: { 
    type: String, 
    required: true, 
    unique: true 
  },
  addedAt: { 
    type: Date, 
    default: Date.now 
  },
  used: { 
    type: Boolean, 
    default: false 
  },
  usedAt: Date,
  quantity: { type: Number, default: 1 }   // لو عايز تدعم كميات
});

module.exports = mongoose.model('GPSDevice', gpsDeviceSchema);