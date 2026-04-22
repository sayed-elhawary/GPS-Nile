// routes/auth.js
// خاص بالـ Auth + Clients + Employees + Cameras
// ================================================

const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const Client = require('../models/Client');
const Employee = require('../models/Employee');
const Camera = require('../models/Camera');

const router = express.Router();

// ====================== LOGIN ROUTE ======================
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({
        message: 'البريد الإلكتروني وكلمة المرور مطلوبان'
      });
    }

    const user = await User.findOne({ email });

    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(400).json({
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    // إنشاء التوكن مع إضافة الـ role
    const token = jwt.sign(
      { 
        id: user._id,
        role: user.role 
      },
      process.env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        email: user.email,
        role: user.role
      },
      message: 'تم تسجيل الدخول بنجاح'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'خطأ في السيرفر' });
  }
});

// ====================== CAMERA ROUTES ======================
router.get('/cameras', async (req, res) => {
  try {
    const cameras = await Camera.find().sort({ createdAt: -1 });
    res.json(cameras);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب بيانات الكاميرات'
    });
  }
});

router.post('/cameras', async (req, res) => {
  try {
    const newCamera = new Camera(req.body);
    await newCamera.save();
  
    res.status(201).json({
      message: 'تم الإضافة بنجاح',
      camera: newCamera
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الإضافة'
    });
  }
});

router.put('/cameras/:id', async (req, res) => {
  try {
    const updated = await Camera.findByIdAndUpdate(
      req.params.id,
      req.body,
      { new: true, runValidators: true }
    );
    if (!updated) {
      return res.status(404).json({
        message: 'الكاميرا غير موجودة'
      });
    }
    res.json({
      message: 'تم التعديل بنجاح',
      camera: updated
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء التعديل'
    });
  }
});

router.delete('/cameras/:id', async (req, res) => {
  try {
    const deleted = await Camera.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        message: 'الكاميرا غير موجودة'
      });
    }
    res.json({
      message: 'تم الحذف بنجاح'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء الحذف'
    });
  }
});

// ====================== CLIENT ROUTES ======================
router.post('/clients', async (req, res) => {
  try {
    const { clientName } = req.body;
    if (!clientName || clientName.trim() === '') {
      return res.status(400).json({
        message: 'اسم العميل مطلوب'
      });
    }
    const newClient = new Client({
      clientName: clientName.trim()
    });
    await newClient.save();
    res.status(201).json({
      message: 'تم حفظ بيانات العميل بنجاح',
      client: newClient
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء حفظ بيانات العميل'
    });
  }
});

// ====================== EMPLOYEES ROUTES ======================

// جلب جميع الموظفين (مع فلترة حسب كود الموظف)
router.get('/employees', async (req, res) => {
  try {
    const { employeeCode } = req.query;
  
    let query = {};
    if (employeeCode && employeeCode.trim() !== '') {
      query.employeeCode = employeeCode.trim();
    }
    const employees = await Employee.find(query)
      .sort({ createdAt: -1 })
      .select('employeeCode employeeName createdAt');
    res.json(employees);
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء جلب بيانات الموظفين'
    });
  }
});

// إضافة موظف واحد
router.post('/employees', async (req, res) => {
  try {
    const { employeeCode, employeeName } = req.body;
    if (!employeeCode || !employeeName) {
      return res.status(400).json({
        message: 'كود الموظف واسم الموظف مطلوبان'
      });
    }
    
    // التحقق من عدم وجود كود مكرر
    const existing = await Employee.findOne({ employeeCode });
    if (existing) {
      return res.status(409).json({
        message: 'كود الموظف موجود مسبقاً'
      });
    }
    
    const newEmployee = new Employee({
      employeeCode,
      employeeName
    });
    await newEmployee.save();
    
    res.status(201).json({
      message: 'تم إضافة الموظف بنجاح',
      employee: newEmployee
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء إضافة الموظف'
    });
  }
});

// رفع عدة موظفين دفعة واحدة (Bulk Upload)
router.post('/employees/bulk', async (req, res) => {
  try {
    const { employees } = req.body;
    if (!employees || !Array.isArray(employees) || employees.length === 0) {
      return res.status(400).json({
        message: 'يجب إرسال مصفوفة موظفين'
      });
    }
    
    // التحقق من عدم وجود كود مكرر في البيانات الجديدة
    const codes = employees.map(emp => emp.employeeCode);
    const existing = await Employee.find({ employeeCode: { $in: codes } });
    const existingCodes = existing.map(emp => emp.employeeCode);
    
    const newEmployees = employees.filter(emp => !existingCodes.includes(emp.employeeCode));
    
    if (newEmployees.length === 0) {
      return res.status(409).json({
        message: 'جميع الموظفين المرفوعين موجودين مسبقاً',
        duplicated: existingCodes
      });
    }
    
    const result = await Employee.insertMany(newEmployees, { ordered: false });
    res.status(201).json({
      message: `تم حفظ ${result.length} موظف بنجاح (تم تخطي ${employees.length - result.length} مكرر)`,
      count: result.length,
      skipped: employees.length - result.length,
      insertedIds: result.map(item => item._id)
    });
  } catch (err) {
    console.error("Bulk upload error:", err);
    if (err.code === 11000) {
      return res.status(409).json({
        message: 'بعض الموظفين لديهم كود مكرر (employeeCode موجود مسبقاً)'
      });
    }
    res.status(500).json({
      message: 'حدث خطأ أثناء حفظ بيانات الموظفين'
    });
  }
});

// حذف موظف واحد
router.delete('/employees/:id', async (req, res) => {
  try {
    const deleted = await Employee.findByIdAndDelete(req.params.id);
    if (!deleted) {
      return res.status(404).json({
        message: 'الموظف غير موجود'
      });
    }
    res.json({
      message: 'تم حذف الموظف بنجاح'
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء حذف الموظف'
    });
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
    res.status(500).json({
      message: 'حدث خطأ أثناء حذف جميع الموظفين'
    });
  }
});

// تعديل موظف
router.put('/employees/:id', async (req, res) => {
  try {
    const { employeeCode, employeeName } = req.body;
    const employee = await Employee.findById(req.params.id);
    
    if (!employee) {
      return res.status(404).json({
        message: 'الموظف غير موجود'
      });
    }
    
    // التحقق من عدم تكرار الكود (إذا تم تغييره)
    if (employeeCode && employeeCode !== employee.employeeCode) {
      const existing = await Employee.findOne({ employeeCode });
      if (existing) {
        return res.status(409).json({
          message: 'كود الموظف موجود مسبقاً'
        });
      }
      employee.employeeCode = employeeCode;
    }
    
    if (employeeName) {
      employee.employeeName = employeeName;
    }
    
    await employee.save();
    
    res.json({
      message: 'تم تعديل الموظف بنجاح',
      employee
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({
      message: 'حدث خطأ أثناء تعديل الموظف'
    });
  }
});

module.exports = router;