const express = require('express');
const router = express.Router();
const GPSDevice = require('../models/GPSDevice');

// إضافة أجهزة جديدة
router.post('/add', async (req, res) => {
  try {
    const { serial, quantity = 1 } = req.body;
    // لو عايز تضيف أكتر من واحد بنفس البادئة، ممكن تعدل اللوجيك
    const device = new GPSDevice({ serial, quantity });
    await device.save();
    res.json({ success: true, message: 'تمت الإضافة' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// استخدام جهاز (تحديث الحالة)
router.post('/use', async (req, res) => {
  try {
    const { serial } = req.body;
    const device = await GPSDevice.findOne({ serial, used: false });
    if (!device) return res.status(404).json({ message: 'الجهاز غير موجود أو مستخدم بالفعل' });

    device.used = true;
    device.usedAt = Date.now();
    await device.save();

    res.json({ success: true, message: 'تم تسجيل الاستخدام' });
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

// جلب كل البيانات + الرصيد
router.get('/', async (req, res) => {
  try {
    const devices = await GPSDevice.find();
    const total = await GPSDevice.countDocuments();
    const used = await GPSDevice.countDocuments({ used: true });

    res.json({
      devices,
      total,
      used,
      remaining: total - used
    });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;