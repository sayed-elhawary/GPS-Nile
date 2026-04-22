// backend/routes/driverFollowUp.js
const express = require('express');
const DriverFollowUp = require('../models/DriverFollowUp');
const router = express.Router();

// ====================== GET جميع السائقين ======================
router.get('/', async (req, res) => {
  try {
    const drivers = await DriverFollowUp.find().sort({ code: 1 });
    res.json(drivers);
  } catch (err) {
    console.error('Error fetching drivers:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات السائقين' 
    });
  }
});

// ====================== GET سائق واحد ======================
router.get('/:id', async (req, res) => {
  try {
    const driver = await DriverFollowUp.findById(req.params.id);
    if (!driver) {
      return res.status(404).json({ 
        success: false,
        message: 'السائق غير موجود' 
      });
    }
    res.json(driver);
  } catch (err) {
    console.error('Error fetching driver:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات السائق' 
    });
  }
});

// ====================== POST إضافة سائق جديد ======================
router.post('/', async (req, res) => {
  try {
    const {
      code,
      carType,
      management,
      plateNumber,
      driverName,
      phoneNumber,
      notes,
      carCategory,
      status
    } = req.body;

    if (!code || !carType || !plateNumber) {
      return res.status(400).json({
        success: false,
        message: 'الكود ونوع السيارة ورقم اللوحة حقول مطلوبة'
      });
    }

    // التحقق من عدم وجود كود مكرر
    const existingDriver = await DriverFollowUp.findOne({ code });
    if (existingDriver) {
      return res.status(409).json({
        success: false,
        message: 'هذا الكود موجود بالفعل'
      });
    }

    const newDriver = new DriverFollowUp({
      code,
      carType,
      management: management || '',
      plateNumber,
      driverName: driverName || '',
      phoneNumber: phoneNumber || '',
      notes: notes || '',
      carCategory: carCategory || 'ملاكي',
      status: status || 'نشطة'
    });

    await newDriver.save();

    res.status(201).json({
      success: true,
      message: 'تم إضافة السائق بنجاح',
      data: newDriver
    });
  } catch (err) {
    console.error('Error creating driver:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء إضافة السائق: ' + err.message
    });
  }
});

// ====================== PUT تعديل سائق ======================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: Date.now() };

    // إذا تم تغيير الكود، تحقق من عدم وجود كود مكرر
    if (updateData.code) {
      const existingDriver = await DriverFollowUp.findOne({ 
        code: updateData.code, 
        _id: { $ne: id } 
      });
      if (existingDriver) {
        return res.status(409).json({
          success: false,
          message: 'هذا الكود موجود بالفعل'
        });
      }
    }

    const updatedDriver = await DriverFollowUp.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedDriver) {
      return res.status(404).json({ 
        success: false,
        message: 'السائق غير موجود' 
      });
    }

    res.json({
      success: true,
      message: 'تم تعديل البيانات بنجاح',
      data: updatedDriver
    });
  } catch (err) {
    console.error('Error updating driver:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء تعديل البيانات: ' + err.message
    });
  }
});

// ====================== DELETE حذف سائق ======================
router.delete('/:id', async (req, res) => {
  try {
    const deletedDriver = await DriverFollowUp.findByIdAndDelete(req.params.id);
    
    if (!deletedDriver) {
      return res.status(404).json({ 
        success: false,
        message: 'السائق غير موجود' 
      });
    }
    
    res.json({
      success: true,
      message: 'تم الحذف بنجاح'
    });
  } catch (err) {
    console.error('Error deleting driver:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء الحذف: ' + err.message
    });
  }
});

module.exports = router;