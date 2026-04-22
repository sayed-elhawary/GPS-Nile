// backend/models/PRAccount.js
const mongoose = require('mongoose');

const prAccountSchema = new mongoose.Schema({
  type: {
    type: String,
    enum: ['invoice', 'expense'],
    required: true
  },
  date: {
    type: Date,
    required: true,
    default: Date.now
  },
  // description مطلوب فقط للفواتير (مش للصرف)
  description: {
    type: String,
    required: function() { return this.type === 'invoice'; },
    trim: true
  },
  totalAmount: {
    type: Number,
    required: function() { return this.type === 'invoice'; },
    min: 0
  },
  // بيانات الصرف
  invoiceId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PRAccount',
    required: function() { return this.type === 'expense'; },
    index: true  // إضافة فهرس للبحث السريع
  },
  amount: {
    type: Number,
    required: function() { return this.type === 'expense'; },
    min: 0
  },
  notes: {
    type: String,
    trim: true,
    default: ''
  },
  // ====================== إضافة دعم الإيصالات ======================
  // مسار الإيصال (لصورة واحدة)
  receipt: {
    type: String,
    default: null
  },
  // أو عدة إيصالات (اختياري)
  receipts: {
    type: [String],
    default: []
  }
}, {
  timestamps: true  // يضيف createdAt و updatedAt تلقائياً
});

// Virtual لعرض التاريخ بشكل جميل
prAccountSchema.virtual('formattedDate').get(function() {
  return this.date.toLocaleDateString('ar-EG');
});

// Virtual لعرض المبلغ المتبقي من الفاتورة
prAccountSchema.virtual('remainingAmount').get(async function() {
  if (this.type === 'invoice') {
    const expenses = await mongoose.model('PRAccount').find({ 
      type: 'expense', 
      invoiceId: this._id 
    });
    const totalPaid = expenses.reduce((sum, exp) => sum + exp.amount, 0);
    return this.totalAmount - totalPaid;
  }
  return 0;
});

// Virtual لعرض إجمالي المصروفات للفاتورة
prAccountSchema.virtual('totalPaid').get(async function() {
  if (this.type === 'invoice') {
    const expenses = await mongoose.model('PRAccount').find({ 
      type: 'expense', 
      invoiceId: this._id 
    });
    return expenses.reduce((sum, exp) => sum + exp.amount, 0);
  }
  return 0;
});

// إضافة فهارس للبحث السريع
prAccountSchema.index({ type: 1, date: -1 });
prAccountSchema.index({ invoiceId: 1, date: -1 });

// التأكد من أن المبلغ المصروف لا يتجاوز المبلغ المتبقي من الفاتورة
prAccountSchema.pre('save', async function(next) {
  if (this.type === 'expense' && this.invoiceId) {
    const invoice = await mongoose.model('PRAccount').findById(this.invoiceId);
    if (invoice && invoice.type === 'invoice') {
      // حساب إجمالي المصروفات الحالية للفاتورة (باستثناء هذا المصروف إذا كان تعديلاً)
      const expenses = await mongoose.model('PRAccount').find({ 
        type: 'expense', 
        invoiceId: this.invoiceId,
        _id: { $ne: this._id } // استثناء المصروف الحالي في حالة التعديل
      });
      const totalExpenses = expenses.reduce((sum, exp) => sum + exp.amount, 0);
      const newTotalExpenses = totalExpenses + this.amount;
      
      if (newTotalExpenses > invoice.totalAmount) {
        const error = new Error('المبلغ المصروف لا يمكن أن يتجاوز القيمة الكلية للفاتورة');
        error.status = 400;
        next(error);
      }
    }
  }
  next();
});

// إضافة طريقة لتحويل الكائن إلى JSON مع الفيتشوالات
prAccountSchema.set('toJSON', { virtuals: true });
prAccountSchema.set('toObject', { virtuals: true });

module.exports = mongoose.model('PRAccount', prAccountSchema);