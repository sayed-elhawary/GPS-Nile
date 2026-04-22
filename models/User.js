// ================================================
// models/User.js
// موديل اليوزر مع دعم الأدوار (Roles)
// ================================================

const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: [true, 'البريد الإلكتروني مطلوب'],
    unique: true,
    trim: true,
    lowercase: true,
    match: [
      /^\w+([\.-]?\w+)*@\w+([\.-]?\w+)*(\.\w{2,3})+$/,
      'يرجى إدخال بريد إلكتروني صحيح'
    ]
  },

  password: {
    type: String,
    required: [true, 'كلمة المرور مطلوبة'],
    minlength: [6, 'كلمة المرور يجب أن تكون 6 أحرف على الأقل']
  },

  role: {
    type: String,
    enum: {
      values: ['admin', 'gps', 'user'],
      message: 'الدور يجب أن يكون واحد من: admin, gps, user'
    },
    default: 'user'
  },

  name: {
    type: String,
    trim: true,
    maxlength: [100, 'الاسم لا يمكن أن يتجاوز 100 حرف']
  },

  isActive: {
    type: Boolean,
    default: true
  },

  createdAt: {
    type: Date,
    default: Date.now
  },

  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// تحديث حقل updatedAt قبل عملية الحفظ
userSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// منع إرجاع كلمة المرور في أي استجابة JSON تلقائياً
userSchema.methods.toJSON = function() {
  const userObject = this.toObject();
  delete userObject.password;
  return userObject;
};

module.exports = mongoose.model('User', userSchema);