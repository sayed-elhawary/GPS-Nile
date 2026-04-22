// backend/models/Housing.js
const mongoose = require('mongoose');

// ====================== Schema للمصروفات ======================
const ExpenseSchema = new mongoose.Schema({
  expenseName: {
    type: String,
    required: true,
    trim: true
  },
  expenseAmount: {
    type: Number,
    required: true,
    min: 0
  },
  expenseDate: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    trim: true
  }
});

// ====================== Schema للموظفين ======================
const EmployeeSchema = new mongoose.Schema({
  employeeCode: {
    type: String,
    trim: true,
    default: ''
  },
  employeeName: {
    type: String,
    required: true,
    trim: true
  },
  employeeJob: {
    type: String,
    required: true,
    trim: true
  },
  employeePhone: {
    type: String,
    trim: true,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String,
    trim: true
  }
});

// ====================== Schema لتجهيزات السكن ======================
const EquipmentSchema = new mongoose.Schema({
  equipmentType: {
    type: String,
    required: true,
    trim: true
  },
  equipmentCount: {
    type: Number,
    required: true,
    min: 1,
    default: 1
  },
  equipmentNotes: {
    type: String,
    trim: true,
    default: ''
  },
  createdAt: {
    type: Date,
    default: Date.now
  }
});

// ====================== Schema الرئيسي للسكن ======================
const HousingSchema = new mongoose.Schema({
  // بيانات صاحب العقار
  ownerName: {
    type: String,
    required: true,
    trim: true
  },
  ownerPhone: {
    type: String,
    required: true,
    trim: true
  },
  alternativePhone: {
    type: String,
    trim: true,
    default: ''
  },
  
  // بيانات السكن
  location: {
    type: String,
    trim: true,
    default: ''
  },
  address: {
    type: String,
    trim: true,
    default: ''
  },
  
  // بيانات العقد
  contractStart: {
    type: Date,
    required: true
  },
  contractEnd: {
    type: Date,
    required: true
  },
  contractNumber: {
    type: String,
    trim: true,
    default: ''
  },
  rentAmount: {
    type: Number,
    min: 0,
    default: 0
  },
  
  // الملفات والصور
  contractImage: {
    type: String,
    default: null
  },
  housingImages: {
    type: [String],
    default: []
  },
  
  // ملاحظات عامة
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  
  // المصفوفات الرئيسية
  expenses: {
    type: [ExpenseSchema],
    default: []
  },
  employees: {
    type: [EmployeeSchema],
    default: []
  },
  equipment: {
    type: [EquipmentSchema],
    default: []
  },
  
  // حالة السكن
  status: {
    type: String,
    enum: ['active', 'expired', 'maintenance', 'vacant'],
    default: 'active'
  },
  
  // عدد الغرف والأسرة
  roomsCount: {
    type: Number,
    min: 0,
    default: 0
  },
  bedsCount: {
    type: Number,
    min: 0,
    default: 0
  },
  
  // تاريخ الإنشاء والتحديث
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// ====================== الفهارس (Indexes) للبحث السريع ======================
HousingSchema.index({ ownerName: 1 });
HousingSchema.index({ ownerPhone: 1 });
HousingSchema.index({ location: 1 });
HousingSchema.index({ contractEnd: 1 });
HousingSchema.index({ status: 1 });
HousingSchema.index({ createdAt: -1 });

// فهرس مركب للبحث المتقدم
HousingSchema.index({ ownerName: 1, location: 1 });
HousingSchema.index({ status: 1, contractEnd: 1 });

// ====================== Middleware ======================
// تحديث updatedAt تلقائياً عند التعديل
HousingSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// التحقق من صحة تاريخ العقد قبل الحفظ
HousingSchema.pre('save', function(next) {
  if (this.contractEnd && this.contractStart) {
    if (this.contractEnd < this.contractStart) {
      next(new Error('تاريخ انتهاء العقد يجب أن يكون بعد تاريخ بداية العقد'));
    }
  }
  next();
});

// ====================== Virtual Properties ======================

// إجمالي المصروفات
HousingSchema.virtual('totalExpenses').get(function() {
  if (!this.expenses || this.expenses.length === 0) return 0;
  return this.expenses.reduce((total, exp) => total + exp.expenseAmount, 0);
});

// عدد المصروفات
HousingSchema.virtual('expenseCount').get(function() {
  return this.expenses ? this.expenses.length : 0;
});

// عدد الموظفين
HousingSchema.virtual('employeeCount').get(function() {
  return this.employees ? this.employees.length : 0;
});

// عدد التجهيزات
HousingSchema.virtual('equipmentCount').get(function() {
  return this.equipment ? this.equipment.length : 0;
});

// إجمالي عدد الأسرة من التجهيزات
HousingSchema.virtual('totalBeds').get(function() {
  if (!this.equipment || this.equipment.length === 0) return 0;
  const beds = this.equipment.filter(eq => 
    eq.equipmentType.includes('سرير') || 
    eq.equipmentType.includes('Bed') ||
    eq.equipmentType === 'سرير'
  );
  return beds.reduce((total, bed) => total + bed.equipmentCount, 0);
});

// حالة العقد (ساري أو منتهي)
HousingSchema.virtual('contractStatus').get(function() {
  const today = new Date();
  if (this.contractEnd < today) {
    return 'منتهي';
  }
  return 'ساري';
});

// الأيام المتبقية في العقد
HousingSchema.virtual('daysRemaining').get(function() {
  const today = new Date();
  if (this.contractEnd < today) return 0;
  const diffTime = Math.abs(this.contractEnd - today);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
});

// تاريخ بداية العقد بتنسيق جميل
HousingSchema.virtual('formattedContractStart').get(function() {
  return this.contractStart ? this.contractStart.toLocaleDateString('ar-EG') : '';
});

// تاريخ انتهاء العقد بتنسيق جميل
HousingSchema.virtual('formattedContractEnd').get(function() {
  return this.contractEnd ? this.contractEnd.toLocaleDateString('ar-EG') : '';
});

// ====================== Methods ======================

// دالة لإضافة مصروف جديد
HousingSchema.methods.addExpense = function(expenseData) {
  this.expenses.push(expenseData);
  return this.save();
};

// دالة لإضافة موظف جديد
HousingSchema.methods.addEmployee = function(employeeData) {
  this.employees.push(employeeData);
  return this.save();
};

// دالة لإضافة تجهيز جديد
HousingSchema.methods.addEquipment = function(equipmentData) {
  this.equipment.push(equipmentData);
  return this.save();
};

// دالة لحذف مصروف
HousingSchema.methods.removeExpense = function(expenseId) {
  this.expenses = this.expenses.filter(exp => exp._id.toString() !== expenseId);
  return this.save();
};

// دالة لحذف موظف
HousingSchema.methods.removeEmployee = function(employeeId) {
  this.employees = this.employees.filter(emp => emp._id.toString() !== employeeId);
  return this.save();
};

// دالة لحذف تجهيز
HousingSchema.methods.removeEquipment = function(equipmentId) {
  this.equipment = this.equipment.filter(eq => eq._id.toString() !== equipmentId);
  return this.save();
};

// دالة للتحقق من صلاحية العقد
HousingSchema.methods.isContractValid = function() {
  const today = new Date();
  return this.contractEnd >= today;
};

// دالة للحصول على ملخص السكن
HousingSchema.methods.getSummary = function() {
  return {
    id: this._id,
    ownerName: this.ownerName,
    location: this.location,
    contractStatus: this.contractStatus,
    daysRemaining: this.daysRemaining,
    totalExpenses: this.totalExpenses,
    employeeCount: this.employeeCount,
    equipmentCount: this.equipmentCount,
    status: this.status
  };
};

// ====================== Static Methods ======================

// البحث عن السكن حسب الموقع
HousingSchema.statics.findByLocation = function(location) {
  return this.find({ location: new RegExp(location, 'i') });
};

// البحث عن السكن حسب حالة العقد
HousingSchema.statics.findByContractStatus = function(status) {
  const today = new Date();
  if (status === 'active') {
    return this.find({ contractEnd: { $gte: today } });
  } else if (status === 'expired') {
    return this.find({ contractEnd: { $lt: today } });
  }
  return this.find();
};

// الحصول على إحصائيات عامة
HousingSchema.statics.getStatistics = async function() {
  const total = await this.countDocuments();
  const active = await this.countDocuments({ status: 'active' });
  const expired = await this.countDocuments({ status: 'expired' });
  const maintenance = await this.countDocuments({ status: 'maintenance' });
  const vacant = await this.countDocuments({ status: 'vacant' });
  
  // إجمالي المصروفات
  const allHousings = await this.find();
  const totalExpenses = allHousings.reduce((sum, h) => sum + h.totalExpenses, 0);
  
  // إجمالي الموظفين
  const totalEmployees = allHousings.reduce((sum, h) => sum + h.employeeCount, 0);
  
  return {
    total,
    active,
    expired,
    maintenance,
    vacant,
    totalExpenses,
    totalEmployees
  };
};

// ====================== Export ======================
module.exports = mongoose.model('Housing', HousingSchema);