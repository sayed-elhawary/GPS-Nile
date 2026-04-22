// backend/routes/securityStaff.js
const express = require('express');
const SecurityStaff = require('../models/SecurityStaff');
const Employee = require('../models/Employee');
const router = express.Router();

// ====================== GET جميع أفراد الأمن ======================
router.get('/', async (req, res) => {
  try {
    const staff = await SecurityStaff.find().sort({ createdAt: -1 });
    res.json(staff);
  } catch (err) {
    console.error('Error fetching security staff:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب البيانات' });
  }
});

// ====================== POST إضافة فرد أمن جديد ======================
router.post('/', async (req, res) => {
  try {
    const { employeeCode, employeeName, appointmentDate, location, phoneNumber } = req.body;
    
    // التحقق من وجود الكود في جدول الموظفين
    const existingEmployee = await Employee.findOne({ employeeCode });
    if (!existingEmployee) {
      return res.status(404).json({
        success: false,
        message: 'كود الموظف غير موجود في قاعدة بيانات الموظفين'
      });
    }
    
    // التحقق من عدم وجود نفس الكود في جدول أفراد الأمن
    const existingStaff = await SecurityStaff.findOne({ employeeCode });
    if (existingStaff) {
      return res.status(409).json({
        success: false,
        message: 'هذا الموظف مسجل بالفعل في قسم الأمن'
      });
    }
    
    const newStaff = new SecurityStaff({
      employeeCode,
      employeeName: existingEmployee.employeeName, // نأخذ الاسم من جدول الموظفين
      appointmentDate,
      location,
      phoneNumber
    });
    
    await newStaff.save();
    res.status(201).json(newStaff);
  } catch (err) {
    console.error('Error creating security staff:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الإضافة' });
  }
});

// ====================== PUT تعديل فرد أمن ======================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { employeeCode, appointmentDate, location, phoneNumber } = req.body;
    
    const existingStaff = await SecurityStaff.findById(id);
    if (!existingStaff) {
      return res.status(404).json({ message: 'غير موجود' });
    }
    
    // إذا تم تغيير الكود، تحقق من وجوده في جدول الموظفين
    let employeeName = existingStaff.employeeName;
    if (employeeCode && employeeCode !== existingStaff.employeeCode) {
      const employee = await Employee.findOne({ employeeCode });
      if (!employee) {
        return res.status(404).json({
          success: false,
          message: 'كود الموظف غير موجود في قاعدة بيانات الموظفين'
        });
      }
      employeeName = employee.employeeName;
    }
    
    const updatedStaff = await SecurityStaff.findByIdAndUpdate(
      id,
      {
        employeeCode: employeeCode || existingStaff.employeeCode,
        employeeName,
        appointmentDate: appointmentDate || existingStaff.appointmentDate,
        location: location || existingStaff.location,
        phoneNumber: phoneNumber || existingStaff.phoneNumber,
        updatedAt: Date.now()
      },
      { new: true }
    );
    
    res.json(updatedStaff);
  } catch (err) {
    console.error('Error updating security staff:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء التعديل' });
  }
});

// ====================== DELETE حذف فرد أمن ======================
router.delete('/:id', async (req, res) => {
  try {
    const deleted = await SecurityStaff.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({ message: 'غير موجود' });
    }
    res.json({ message: 'تم الحذف بنجاح' });
  } catch (err) {
    console.error('Error deleting security staff:', err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});

module.exports = router;