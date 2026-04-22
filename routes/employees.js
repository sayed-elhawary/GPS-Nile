// backend/routes/employees.js
const express = require('express');
const Employee = require('../models/Employee');
const router = express.Router();

// ====================== جلب موظف بواسطة الكود ======================
router.get('/by-code/:employeeCode', async (req, res) => {
  try {
    const { employeeCode } = req.params;
    const employee = await Employee.findOne({ employeeCode: employeeCode.trim() });
    
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'لم يتم العثور على موظف بهذا الكود'
      });
    }
    
    res.json({
      success: true,
      data: {
        employeeCode: employee.employeeCode,
        employeeName: employee.employeeName
      }
    });
  } catch (err) {
    console.error('Error fetching employee by code:', err);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات الموظف'
    });
  }
});

module.exports = router;