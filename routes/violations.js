// ../backend/routes/violations.js
const express = require('express');
const router = express.Router();
const Violation = require('../models/Violation');
const multer = require('multer');
const Deduction = require('../models/Deduction');
const path = require('path');

// إعداد Multer لرفع صور متعددة
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, 'uploads/violations/');
  },
  filename: (req, file, cb) => {
    cb(null, Date.now() + '-' + file.originalname);
  }
});

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // max 5MB per image
  fileFilter: (req, file, cb) => {
    const filetypes = /jpeg|jpg|png|webp/;
    const extname = filetypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = filetypes.test(file.mimetype);
    if (mimetype && extname) {
      return cb(null, true);
    }
    cb(new Error('فقط صور (jpg, jpeg, png, webp) مسموحة'));
  }
});

// ====================== GET كل المخالفات ======================
router.get('/', async (req, res) => {
  try {
    const violations = await Violation.find().sort({ violationDate: -1, createdAt: -1 });
    res.json(violations);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب المخالفات' });
  }
});

// ====================== POST إضافة مخالفة جديدة ======================
router.post('/', upload.array('images', 10), async (req, res) => {
  try {
    const { employeeCode, employeeName, carCode, violationDate, violationType, amount } = req.body;

    if (!employeeCode || !carCode || !violationDate || !violationType || !amount) {
      return res.status(400).json({ message: 'جميع الحقول المطلوبة يجب ملؤها' });
    }

    const imagePaths = req.files ? req.files.map(file => `/uploads/violations/${file.filename}`) : [];

    const newViolation = new Violation({
      employeeCode: employeeCode.trim(),
      employeeName: employeeName ? employeeName.trim() : '',
      carCode: carCode.trim(),
      violationDate,
      violationType: violationType.trim(),
      amount: Number(amount),
      images: imagePaths
    });

    await newViolation.save();

    res.status(201).json({
      message: 'تم إضافة المخالفة بنجاح',
      violation: newViolation
    });
  } catch (err) {
    console.error('Add violation error:', err);
    if (err.name === 'ValidationError') {
      return res.status(400).json({ message: 'بيانات غير صالحة' });
    }
    res.status(500).json({
      message: 'حدث خطأ أثناء إضافة المخالفة',
      error: err.message
    });
  }
});

// ====================== PUT تعديل مخالفة ======================
router.put('/:id', upload.array('images', 10), async (req, res) => {
  try {
    const { employeeCode, employeeName, carCode, violationDate, violationType, amount } = req.body;

    const updateData = {
      employeeCode: employeeCode?.trim(),
      employeeName: employeeName?.trim(),
      carCode: carCode?.trim(),
      violationDate,
      violationType: violationType?.trim(),
      amount: Number(amount)
    };

    if (req.files && req.files.length > 0) {
      updateData.images = req.files.map(file => `/uploads/violations/${file.filename}`);
    }

    const updated = await Violation.findByIdAndUpdate(
      req.params.id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'المخالفة غير موجودة' });
    }

    res.json({
      message: 'تم تعديل المخالفة بنجاح',
      violation: updated
    });
  } catch (err) {
    console.error('Update violation error:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء التعديل' });
  }
});

// ====================== DELETE حذف مخالفة ======================
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await Violation.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'المخالفة غير موجودة' });
    }
    res.json({ message: 'تم حذف المخالفة بنجاح' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});



// ====================== DEDUCTIONS (خصومات) ======================
router.get('/deductions', async (req, res) => {
  try {
    const deductions = await Deduction.find().sort({ deductionDate: -1, createdAt: -1 });
    res.json(deductions);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب الخصومات' });
  }
});

router.post('/deductions', async (req, res) => {
  try {
    const { employeeCode, employeeName, deductionDate, amount, notes } = req.body;
    if (!employeeCode || !deductionDate || !amount) {
      return res.status(400).json({ message: 'البيانات المطلوبة غير مكتملة' });
    }
    const newDeduction = new Deduction({
      employeeCode: employeeCode.trim(),
      employeeName: employeeName ? employeeName.trim() : '',
      deductionDate,
      amount: Number(amount),
      notes: notes ? notes.trim() : ''
    });
    await newDeduction.save();
    res.status(201).json({ message: 'تم إضافة الخصم بنجاح', deduction: newDeduction });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء إضافة الخصم' });
  }
});

router.delete('/deductions/:id', async (req, res) => {
  try {
    const deleted = await Deduction.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ message: 'الخصم غير موجود' });
    res.json({ message: 'تم حذف الخصم بنجاح' });
  } catch (err) {
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});
module.exports = router;
