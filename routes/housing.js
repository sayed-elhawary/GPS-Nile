// backend/routes/housing.js
const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const Housing = require('../models/Housing');

// ====================== Multer Configuration ======================
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/housing/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'housing-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('فقط الصور مسموح بها'), false);
  }
};

const upload = multer({
  storage: storage,
  fileFilter: fileFilter,
  limits: { fileSize: 5 * 1024 * 1024 } // 5MB
});

// ====================== Routes ======================

// إضافة سكن جديد
router.post('/', upload.single('contractImage'), async (req, res) => {
  try {
    const {
      ownerName,
      ownerPhone,
      alternativePhone,
      location,
      contractStart,
      contractEnd,
      notes
    } = req.body;

    if (!ownerName || !ownerPhone || !contractStart || !contractEnd) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال جميع الحقول المطلوبة'
      });
    }

    const housingData = {
      ownerName,
      ownerPhone,
      alternativePhone: alternativePhone || '',
      location: location || '',
      contractStart,
      contractEnd,
      notes: notes || '',
      contractImage: req.file ? `/uploads/housing/${req.file.filename}` : null,
      expenses: [],
      employees: [],
      equipment: [],
      createdAt: new Date()
    };

    const newHousing = new Housing(housingData);
    await newHousing.save();

    res.status(201).json({
      success: true,
      message: 'تم حفظ بيانات السكن بنجاح',
      data: newHousing
    });

  } catch (error) {
    console.error('Housing Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حفظ البيانات',
      error: error.message
    });
  }
});

// جلب كل بيانات السكن (مع المصروفات والموظفين والتجهيزات)
router.get('/', async (req, res) => {
  try {
    const housings = await Housing.find()
      .sort({ createdAt: -1 })
      .select('-__v');

    res.json({
      success: true,
      count: housings.length,
      data: housings
    });
  } catch (error) {
    console.error('Error fetching housings:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب البيانات'
    });
  }
});

// جلب سكن واحد بالمعرف
router.get('/:id', async (req, res) => {
  try {
    const housing = await Housing.findById(req.params.id).select('-__v');
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }
    res.json({
      success: true,
      data: housing
    });
  } catch (error) {
    console.error('Error fetching housing:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب البيانات'
    });
  }
});

// ====================== إدارة المصروفات ======================

// إضافة مصروف جديد لسكن معين
router.post('/:id/expenses', async (req, res) => {
  try {
    const { id } = req.params;
    const { expenseName, expenseAmount, notes } = req.body;

    if (!expenseName || !expenseAmount) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال اسم المصروف وقيمته'
      });
    }

    const housing = await Housing.findById(id);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const newExpense = {
      expenseName,
      expenseAmount: parseFloat(expenseAmount),
      notes: notes || '',
      expenseDate: new Date()
    };

    housing.expenses.push(newExpense);
    await housing.save();

    res.status(201).json({
      success: true,
      message: 'تم إضافة المصروف بنجاح',
      data: newExpense
    });

  } catch (error) {
    console.error('Add Expense Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إضافة المصروف',
      error: error.message
    });
  }
});

// حذف مصروف معين من سكن
router.delete('/:housingId/expenses/:expenseId', async (req, res) => {
  try {
    const { housingId, expenseId } = req.params;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const expenseIndex = housing.expenses.findIndex(
      exp => exp._id.toString() === expenseId
    );

    if (expenseIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'المصروف غير موجود'
      });
    }

    housing.expenses.splice(expenseIndex, 1);
    await housing.save();

    res.json({
      success: true,
      message: 'تم حذف المصروف بنجاح'
    });

  } catch (error) {
    console.error('Delete Expense Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف المصروف'
    });
  }
});

// تعديل مصروف معين
router.put('/:housingId/expenses/:expenseId', async (req, res) => {
  try {
    const { housingId, expenseId } = req.params;
    const { expenseName, expenseAmount, notes } = req.body;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const expense = housing.expenses.id(expenseId);
    if (!expense) {
      return res.status(404).json({
        success: false,
        message: 'المصروف غير موجود'
      });
    }

    if (expenseName) expense.expenseName = expenseName;
    if (expenseAmount) expense.expenseAmount = parseFloat(expenseAmount);
    if (notes !== undefined) expense.notes = notes;

    await housing.save();

    res.json({
      success: true,
      message: 'تم تعديل المصروف بنجاح',
      data: expense
    });

  } catch (error) {
    console.error('Update Expense Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل المصروف'
    });
  }
});

// ====================== إدارة الموظفين ======================

// إضافة موظف جديد لسكن معين
router.post('/:id/employees', async (req, res) => {
  try {
    const { id } = req.params;
    const { employeeCode, employeeName, employeeJob, employeePhone } = req.body;

    if (!employeeName || !employeeJob) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال اسم الموظف والوظيفة'
      });
    }

    const housing = await Housing.findById(id);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const newEmployee = {
      employeeCode: employeeCode || '',
      employeeName,
      employeeJob,
      employeePhone: employeePhone || '',
      createdAt: new Date()
    };

    housing.employees.push(newEmployee);
    await housing.save();

    res.status(201).json({
      success: true,
      message: 'تم إضافة الموظف بنجاح',
      data: newEmployee
    });

  } catch (error) {
    console.error('Add Employee Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إضافة الموظف',
      error: error.message
    });
  }
});

// حذف موظف معين من سكن
router.delete('/:housingId/employees/:employeeId', async (req, res) => {
  try {
    const { housingId, employeeId } = req.params;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const employeeIndex = housing.employees.findIndex(
      emp => emp._id.toString() === employeeId
    );

    if (employeeIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'الموظف غير موجود'
      });
    }

    housing.employees.splice(employeeIndex, 1);
    await housing.save();

    res.json({
      success: true,
      message: 'تم حذف الموظف بنجاح'
    });

  } catch (error) {
    console.error('Delete Employee Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف الموظف'
    });
  }
});

// تعديل موظف معين
router.put('/:housingId/employees/:employeeId', async (req, res) => {
  try {
    const { housingId, employeeId } = req.params;
    const { employeeCode, employeeName, employeeJob, employeePhone } = req.body;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const employee = housing.employees.id(employeeId);
    if (!employee) {
      return res.status(404).json({
        success: false,
        message: 'الموظف غير موجود'
      });
    }

    if (employeeCode !== undefined) employee.employeeCode = employeeCode;
    if (employeeName) employee.employeeName = employeeName;
    if (employeeJob) employee.employeeJob = employeeJob;
    if (employeePhone !== undefined) employee.employeePhone = employeePhone;

    await housing.save();

    res.json({
      success: true,
      message: 'تم تعديل الموظف بنجاح',
      data: employee
    });

  } catch (error) {
    console.error('Update Employee Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل الموظف'
    });
  }
});

// جلب جميع الموظفين في سكن معين
router.get('/:id/employees', async (req, res) => {
  try {
    const housing = await Housing.findById(req.params.id).select('employees ownerName');
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    res.json({
      success: true,
      data: {
        housingName: housing.ownerName,
        employees: housing.employees,
        count: housing.employees.length
      }
    });

  } catch (error) {
    console.error('Get Employees Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب الموظفين'
    });
  }
});

// ====================== إدارة تجهيزات السكن ======================

// إضافة تجهيز جديد لسكن معين
router.post('/:id/equipment', async (req, res) => {
  try {
    const { id } = req.params;
    const { equipmentType, equipmentCount, equipmentNotes } = req.body;

    if (!equipmentType || !equipmentCount) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال نوع التجهيز والعدد'
      });
    }

    const housing = await Housing.findById(id);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const newEquipment = {
      equipmentType,
      equipmentCount: parseInt(equipmentCount),
      equipmentNotes: equipmentNotes || '',
      createdAt: new Date()
    };

    housing.equipment.push(newEquipment);
    await housing.save();

    res.status(201).json({
      success: true,
      message: 'تم إضافة التجهيز بنجاح',
      data: newEquipment
    });

  } catch (error) {
    console.error('Add Equipment Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إضافة التجهيز',
      error: error.message
    });
  }
});

// حذف تجهيز معين من سكن
router.delete('/:housingId/equipment/:equipmentId', async (req, res) => {
  try {
    const { housingId, equipmentId } = req.params;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const equipmentIndex = housing.equipment.findIndex(
      eq => eq._id.toString() === equipmentId
    );

    if (equipmentIndex === -1) {
      return res.status(404).json({
        success: false,
        message: 'التجهيز غير موجود'
      });
    }

    housing.equipment.splice(equipmentIndex, 1);
    await housing.save();

    res.json({
      success: true,
      message: 'تم حذف التجهيز بنجاح'
    });

  } catch (error) {
    console.error('Delete Equipment Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء حذف التجهيز'
    });
  }
});

// تعديل تجهيز معين
router.put('/:housingId/equipment/:equipmentId', async (req, res) => {
  try {
    const { housingId, equipmentId } = req.params;
    const { equipmentType, equipmentCount, equipmentNotes } = req.body;

    const housing = await Housing.findById(housingId);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    const equipment = housing.equipment.id(equipmentId);
    if (!equipment) {
      return res.status(404).json({
        success: false,
        message: 'التجهيز غير موجود'
      });
    }

    if (equipmentType) equipment.equipmentType = equipmentType;
    if (equipmentCount) equipment.equipmentCount = parseInt(equipmentCount);
    if (equipmentNotes !== undefined) equipment.equipmentNotes = equipmentNotes;

    await housing.save();

    res.json({
      success: true,
      message: 'تم تعديل التجهيز بنجاح',
      data: equipment
    });

  } catch (error) {
    console.error('Update Equipment Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل التجهيز'
    });
  }
});

// جلب جميع تجهيزات سكن معين
router.get('/:id/equipment', async (req, res) => {
  try {
    const housing = await Housing.findById(req.params.id).select('equipment ownerName');
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    res.json({
      success: true,
      data: {
        housingName: housing.ownerName,
        equipment: housing.equipment,
        count: housing.equipment.length
      }
    });

  } catch (error) {
    console.error('Get Equipment Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء جلب التجهيزات'
    });
  }
});

// ====================== حذف وإدارة السكن ======================

// حذف سكن كامل
router.delete('/:id', async (req, res) => {
  try {
    const housing = await Housing.findByIdAndDelete(req.params.id);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }
    res.json({
      success: true,
      message: 'تم حذف بيانات السكن بنجاح'
    });
  } catch (error) {
    console.error('Delete Housing Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء الحذف'
    });
  }
});

// تعديل بيانات السكن الأساسية
router.put('/:id', upload.single('contractImage'), async (req, res) => {
  try {
    const { id } = req.params;
    const {
      ownerName,
      ownerPhone,
      alternativePhone,
      location,
      contractStart,
      contractEnd,
      notes
    } = req.body;

    const housing = await Housing.findById(id);
    if (!housing) {
      return res.status(404).json({
        success: false,
        message: 'السكن غير موجود'
      });
    }

    if (ownerName) housing.ownerName = ownerName;
    if (ownerPhone) housing.ownerPhone = ownerPhone;
    if (alternativePhone !== undefined) housing.alternativePhone = alternativePhone;
    if (location !== undefined) housing.location = location;
    if (contractStart) housing.contractStart = contractStart;
    if (contractEnd) housing.contractEnd = contractEnd;
    if (notes !== undefined) housing.notes = notes;
    
    if (req.file) {
      housing.contractImage = `/uploads/housing/${req.file.filename}`;
    }

    await housing.save();

    res.json({
      success: true,
      message: 'تم تعديل بيانات السكن بنجاح',
      data: housing
    });

  } catch (error) {
    console.error('Update Housing Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء تعديل البيانات'
    });
  }
});

// ====================== التقارير ======================

// تقرير المصروفات حسب الفترة
router.get('/reports/expenses', async (req, res) => {
  try {
    const { fromDate, toDate, location } = req.query;

    let query = {};
    if (fromDate && toDate) {
      query['expenses.expenseDate'] = {
        $gte: new Date(fromDate),
        $lte: new Date(toDate)
      };
    }
    if (location) {
      query.location = location;
    }

    const housings = await Housing.find(query).select('ownerName location expenses');
    
    let allExpenses = [];
    housings.forEach(housing => {
      housing.expenses.forEach(expense => {
        allExpenses.push({
          housingId: housing._id,
          housingName: housing.ownerName,
          location: housing.location,
          expenseName: expense.expenseName,
          expenseAmount: expense.expenseAmount,
          expenseDate: expense.expenseDate,
          notes: expense.notes
        });
      });
    });

    // فلترة حسب التاريخ إذا لم يتم استخدامها في الاستعلام
    if (fromDate && toDate) {
      const from = new Date(fromDate);
      const to = new Date(toDate);
      allExpenses = allExpenses.filter(exp => {
        const expDate = new Date(exp.expenseDate);
        return expDate >= from && expDate <= to;
      });
    }

    const totalAmount = allExpenses.reduce((sum, exp) => sum + exp.expenseAmount, 0);

    res.json({
      success: true,
      data: allExpenses,
      total: totalAmount,
      count: allExpenses.length
    });

  } catch (error) {
    console.error('Report Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إنشاء التقرير'
    });
  }
});

// تقرير الموظفين حسب الموقع
router.get('/reports/employees', async (req, res) => {
  try {
    const { location } = req.query;
    
    let query = {};
    if (location) {
      query.location = location;
    }

    const housings = await Housing.find(query).select('ownerName location employees');
    
    let allEmployees = [];
    housings.forEach(housing => {
      housing.employees.forEach(employee => {
        allEmployees.push({
          housingId: housing._id,
          housingName: housing.ownerName,
          location: housing.location,
          employeeCode: employee.employeeCode,
          employeeName: employee.employeeName,
          employeeJob: employee.employeeJob,
          employeePhone: employee.employeePhone,
          joinedAt: employee.createdAt
        });
      });
    });

    res.json({
      success: true,
      data: allEmployees,
      count: allEmployees.length
    });

  } catch (error) {
    console.error('Employees Report Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إنشاء تقرير الموظفين'
    });
  }
});

// تقرير تجهيزات السكن
router.get('/reports/equipment', async (req, res) => {
  try {
    const { location } = req.query;
    
    let query = {};
    if (location) {
      query.location = location;
    }

    const housings = await Housing.find(query).select('ownerName location equipment');
    
    let allEquipment = [];
    housings.forEach(housing => {
      housing.equipment.forEach(equip => {
        allEquipment.push({
          housingId: housing._id,
          housingName: housing.ownerName,
          location: housing.location,
          equipmentType: equip.equipmentType,
          equipmentCount: equip.equipmentCount,
          equipmentNotes: equip.equipmentNotes
        });
      });
    });

    res.json({
      success: true,
      data: allEquipment,
      count: allEquipment.length
    });

  } catch (error) {
    console.error('Equipment Report Error:', error);
    res.status(500).json({
      success: false,
      message: 'حدث خطأ أثناء إنشاء تقرير التجهيزات'
    });
  }
});

module.exports = router;