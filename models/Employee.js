// models/Employee.js
const mongoose = require('mongoose');

const employeeSchema = new mongoose.Schema({
  employeeCode: {
    type: String,
    required: true,
    unique: true,
    trim: true,
    uppercase: true,        // تحويل تلقائي إلى أحرف كبيرة
  },
  employeeName: {
    type: String,
    required: true,
    trim: true,
  },
  department: {
    type: String,
    trim: true,
    default: ''
  },
  position: {
    type: String,
    trim: true,
    default: ''
  },
  phone: {
    type: String,
    trim: true,
    default: ''
  },
  email: {
    type: String,
    trim: true,
    lowercase: true,
    default: '',
    match: [/^\S+@\S+\.\S+$/, 'البريد الإلكتروني غير صالح']
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  }
}, {
  timestamps: true,           // يضيف createdAt و updatedAt تلقائياً
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Middleware قبل الحفظ لتنظيف البيانات
employeeSchema.pre('save', function (next) {
  if (this.employeeCode) {
    this.employeeCode = this.employeeCode.trim().toUpperCase();
  }
  if (this.employeeName) {
    this.employeeName = this.employeeName.trim();
  }
  if (this.email) {
    this.email = this.email.trim().toLowerCase();
  }
  next();
});

// Indexes لتحسين الأداء
employeeSchema.index({ employeeCode: 1 });
employeeSchema.index({ employeeName: 1 });
employeeSchema.index({ department: 1 });

// === حل مشكلة OverwriteModelError (المهم جداً) ===
const modelName = 'Employee';

if (mongoose.models[modelName]) {
  module.exports = mongoose.models[modelName];
} else {
  module.exports = mongoose.model(modelName, employeeSchema);
}