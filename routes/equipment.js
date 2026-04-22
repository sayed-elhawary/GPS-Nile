// routes/equipmentSims.js
const express = require('express');
const EquipmentSim = require('../models/EquipmentSim');
const router = express.Router();

// GET all equipment sims
router.get('/', async (req, res) => {
  try {
    const { equipmentName } = req.query;
    let query = {};

    if (equipmentName && equipmentName.trim() !== '') {
      query.equipmentName = equipmentName.trim();
      console.log(`🔍 بحث دقيق عن: "${equipmentName}"`);
    }

    const equipmentSims = await EquipmentSim.find(query)
      .sort({ createdAt: -1 })
      .lean();

    console.log(`✅ تم جلب ${equipmentSims.length} سجل ${equipmentName ? '(بالبحث)' : '(كل السجلات)'}`);
    res.json(equipmentSims);
  } catch (err) {
    console.error('❌ خطأ في جلب البيانات:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب البيانات',
      error: err.message
    });
  }
});

// POST new equipment sim - معالجة محسنة
router.post('/', async (req, res) => {
  try {
    const body = { ...req.body };

    // تنظيف التواريخ
    const cleanDate = (value) => {
      if (!value || String(value).trim() === '') return null;
      let str = String(value).trim();
      str = str.replace(/^0(\d{1,2})\//, '$1/');
      str = str.split(' ')[0].trim();
      const date = new Date(str);
      return isNaN(date.getTime()) ? null : date;
    };

    body.packageRenewalDate = cleanDate(body.packageRenewalDate);
    body.subscriptionRenewalDate = cleanDate(body.subscriptionRenewalDate);

    // تنظيف الحقول النصية
    const fieldsToClean = ['location', 'deviceType', 'simType', 'deviceSerial', 'simNumber', 'simSerial', 'notes'];
    fieldsToClean.forEach(field => {
      if (body[field] !== undefined) {
        body[field] = String(body[field]).trim() || '';
      }
    });

    // التحقق من اسم المعدة
    if (!body.equipmentName || String(body.equipmentName).trim() === '' || 
        String(body.equipmentName).trim() === 'غير مسمى') {
      return res.status(422).json({
        message: 'اسم المعدة مطلوب',
        error: 'equipmentName is required'
      });
    }

    const newItem = new EquipmentSim(body);

    // التحقق من Validation
    const validationError = newItem.validateSync();
    if (validationError) {
      console.warn('⚠️ Validation failed for item:', body.equipmentName, validationError.message);
      return res.status(422).json({
        message: 'بعض الحقول غير صالحة',
        errors: validationError.errors,
        skipped: true
      });
    }

    await newItem.save();
    console.log('✅ تم إضافة سجل جديد:', newItem.equipmentName);

    res.status(201).json({
      message: 'تم إضافة شريحة المعدة بنجاح',
      equipmentSim: newItem
    });

  } catch (err) {
    console.error('❌ خطأ في الإضافة:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الإضافة',
      error: err.message
    });
  }
});

// PUT update
router.put('/:id', async (req, res) => {
  try {
    const body = { ...req.body };

    const cleanDate = (value) => {
      if (!value || String(value).trim() === '') return null;
      const date = new Date(value);
      return isNaN(date.getTime()) ? null : date;
    };

    body.packageRenewalDate = cleanDate(body.packageRenewalDate);
    body.subscriptionRenewalDate = cleanDate(body.subscriptionRenewalDate);

    const updated = await EquipmentSim.findByIdAndUpdate(
      req.params.id,
      body,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }

    console.log('✅ تم تحديث سجل:', updated.equipmentName);
    res.json({
      message: 'تم التعديل بنجاح',
      equipmentSim: updated
    });
  } catch (err) {
    console.error('❌ خطأ في التعديل:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء التعديل',
      error: err.message
    });
  }
});

// Delete all
router.delete('/all', async (req, res) => {
  console.log('=== طلب حذف جميع السجلات وصل ===');
  try {
    const result = await EquipmentSim.deleteMany({});
    console.log(`✅ تم حذف ${result.deletedCount} سجل بنجاح`);
    res.json({
      message: 'تم حذف جميع السجلات بنجاح',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error('❌ خطأ في حذف جميع السجلات:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء حذف جميع السجلات',
      error: err.message
    });
  }
});

// Delete single
router.delete('/:id', async (req, res) => {
  try {
    if (req.params.id === 'all' || req.params.id.toLowerCase() === 'all') {
      return res.status(400).json({ message: 'استخدم /all لحذف جميع السجلات' });
    }

    const deleted = await EquipmentSim.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'السجل غير موجود' });
    }

    console.log('✅ تم حذف سجل فردي:', deleted.equipmentName);
    res.json({
      message: 'تم الحذف بنجاح',
      deletedId: req.params.id
    });
  } catch (err) {
    console.error('❌ خطأ في الحذف:', err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الحذف',
      error: err.message
    });
  }
});

module.exports = router;