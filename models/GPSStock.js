const mongoose = require('mongoose');

const gpsStockSchema = new mongoose.Schema({
  type: { 
    type: String, 
    enum: ['add', 'use'], 
    required: true 
  },
  quantity: { 
    type: Number, 
    required: true, 
    min: 1 
  },
  deviceCode: { 
    type: String, 
    trim: true 
  }, // كود المعدة
  serial: { 
    type: String, 
    trim: true 
  }, // سيريال الجهاز
  notes: { 
    type: String, 
    trim: true 
  }, // ملاحظات أو مكان الاستخدام
  installDate: { 
    type: Date 
  }, // تاريخ التركيب (للصرف)
  status: { 
    type: String, 
    enum: ['شغال', 'تالف', 'صيانة'], 
    default: 'شغال' 
  },
  createdAt: { 
    type: Date, 
    default: Date.now 
  }
});

// Virtual لعرض التاريخ بشكل جميل
gpsStockSchema.virtual('date').get(function() {
  return this.createdAt;
});

module.exports = mongoose.model('GPSStock', gpsStockSchema);