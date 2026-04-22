// backend/routes/maintenanceReports.js
const express = require('express');
const MaintenanceReport = require('../models/MaintenanceReport');
const router = express.Router();

// ====================== GET جميع تقارير الصيانة ======================
router.get('/', async (req, res) => {
  try {
    const reports = await MaintenanceReport.find().sort({ createdAt: -1 });
    res.json(reports);
  } catch (err) {
    console.error('Error fetching maintenance reports:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب تقارير الصيانة' 
    });
  }
});

// ====================== GET تقرير واحد ======================
router.get('/:id', async (req, res) => {
  try {
    const report = await MaintenanceReport.findById(req.params.id);
    if (!report) {
      return res.status(404).json({ 
        success: false,
        message: 'التقرير غير موجود' 
      });
    }
    res.json(report);
  } catch (err) {
    console.error('Error fetching maintenance report:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب التقرير' 
    });
  }
});

// ====================== POST إضافة تقرير جديد ======================
router.post('/', async (req, res) => {
  try {
    const {
      equipmentCode,
      station,
      deviceStatus,
      stopReason,
      maintenanceType,
      location,
      stopDuration,
      notes
    } = req.body;

    // التحقق من الحقول المطلوبة
    if (!equipmentCode || !station || !deviceStatus || !stopReason || !maintenanceType || !location || !stopDuration) {
      return res.status(400).json({
        success: false,
        message: 'جميع الحقول المطلوبة يجب ملؤها'
      });
    }

    const newReport = new MaintenanceReport({
      equipmentCode,
      station,
      deviceStatus,
      stopReason,
      maintenanceType,
      location,
      stopDuration,
      notes: notes || ''
    });

    await newReport.save();

    res.status(201).json({
      success: true,
      message: 'تم إضافة التقرير بنجاح',
      data: newReport
    });
  } catch (err) {
    console.error('Error creating maintenance report:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء إضافة التقرير: ' + err.message
    });
  }
});

// ====================== PUT تعديل تقرير ======================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = { ...req.body, updatedAt: Date.now() };

    const updatedReport = await MaintenanceReport.findByIdAndUpdate(
      id,
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedReport) {
      return res.status(404).json({ 
        success: false,
        message: 'التقرير غير موجود' 
      });
    }

    res.json({
      success: true,
      message: 'تم تعديل التقرير بنجاح',
      data: updatedReport
    });
  } catch (err) {
    console.error('Error updating maintenance report:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء تعديل التقرير: ' + err.message
    });
  }
});

// ====================== DELETE حذف تقرير ======================
router.delete('/:id', async (req, res) => {
  try {
    const deletedReport = await MaintenanceReport.findByIdAndDelete(req.params.id);
    
    if (!deletedReport) {
      return res.status(404).json({ 
        success: false,
        message: 'التقرير غير موجود' 
      });
    }
    
    res.json({
      success: true,
      message: 'تم حذف التقرير بنجاح'
    });
  } catch (err) {
    console.error('Error deleting maintenance report:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء حذف التقرير: ' + err.message
    });
  }
});

module.exports = router;