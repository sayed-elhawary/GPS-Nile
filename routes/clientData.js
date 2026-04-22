// routes/clientData.js
const express = require('express');
const Employee = require('../models/Employee');

const router = express.Router();

// جلب جميع الموظفين
router.get('/employees', async (req, res) => {
  try {
    const { employeeCode } = req.query;
    let query = {};
    if (employeeCode && employeeCode.trim() !== '') {
      query.employeeCode = employeeCode.trim();
    }
    const employees = await Employee.find(query).sort({ createdAt: -1 });
    res.json(employees);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء جلب بيانات الموظفين' });
  }
});

// رفع موظفين دفعة واحدة
router.post('/bulk', async (req, res) => {
  try {
    const { employees } = req.body;
    if (!employees || !Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({ message: 'يجب إرسال مصفوفة موظفين' });
    }
    const result = await Employee.insertMany(employees, { ordered: false });
    res.status(201).json({
      message: `تم حفظ ${result.length} موظف بنجاح`,
      count: result.length
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء حفظ بيانات الموظفين' });
  }
});

// حذف جميع الموظفين
router.delete('/employees', async (req, res) => {
  try {
    const result = await Employee.deleteMany({});
    res.json({
      message: 'تم حذف جميع بيانات الموظفين بنجاح',
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'حدث خطأ أثناء الحذف' });
  }
});

module.exports = router;