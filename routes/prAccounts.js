// backend/routes/prAccounts.js
const express = require('express');
const router = express.Router();
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// ====================== استيراد الموديل ======================
const PRAccount = require('../models/PRAccount');

// ====================== إعداد multer لرفع الصور ======================
const receiptsDir = path.join(__dirname, '../uploads/receipts');

// التأكد من وجود المجلد
if (!fs.existsSync(receiptsDir)) {
  fs.mkdirSync(receiptsDir, { recursive: true });
  console.log('📁 Created receipts directory:', receiptsDir);
}

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, receiptsDir);
  },
  filename: function (req, file, cb) {
    const uniqueName = `receipt_${Date.now()}_${Math.floor(Math.random() * 1000000000)}${path.extname(file.originalname)}`;
    console.log('📁 Saving file as:', uniqueName);
    cb(null, uniqueName);
  }
});

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp/;
  const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
  const mimetype = allowedTypes.test(file.mimetype);
  if (extname && mimetype) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed (jpeg, jpg, png, gif, webp)'));
  }
};

const upload = multer({
  storage: storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: fileFilter
});

// ====================== رفع إيصال ======================
// POST /api/pr-accounts/upload/receipt
router.post('/upload/receipt', upload.single('receipt'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'لم يتم رفع أي ملف'
      });
    }

    // ====================== الإصلاح الرئيسي ======================
    // نحفظ المسار بصيغة /uploads/receipts/filename.ext
    // لأن الـ static middleware في index.js بيخدم /uploads/
    // فالمسار الصحيح هو /uploads/receipts/filename
    const filePath = `/uploads/receipts/${req.file.filename}`;

    console.log('✅ File uploaded successfully:', filePath);
    console.log('📁 Physical location:', req.file.path);

    res.json({
      success: true,
      message: 'تم رفع الإيصال بنجاح',
      filePath: filePath,
      filename: req.file.filename,
      // نرجع كل الصيغ الممكنة للـ frontend
      urls: {
        relative: filePath,
        uploads: `/uploads/receipts/${req.file.filename}`,
        direct: `/receipts/${req.file.filename}`
      }
    });
  } catch (error) {
    console.error('❌ Upload error:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في رفع الملف',
      error: error.message
    });
  }
});

// ====================== الفواتير ======================

// GET /api/pr-accounts/invoices - جلب كل الفواتير مع بيانات المصروفات
router.get('/invoices', async (req, res) => {
  try {
    const invoices = await PRAccount.find({ type: 'invoice' })
      .sort({ date: -1 })
      .lean(); // lean() لأداء أفضل

    // جلب كل المصروفات مرة واحدة بدل loop
    const allExpenses = await PRAccount.find({ type: 'expense' }).lean();

    // حساب المدفوع والمتبقي لكل فاتورة
    const invoicesWithStats = invoices.map(invoice => {
      const invoiceExpenses = allExpenses.filter(
        exp => exp.invoiceId && exp.invoiceId.toString() === invoice._id.toString()
      );
      const totalPaid = invoiceExpenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
      const remaining = (invoice.totalAmount || 0) - totalPaid;

      return {
        ...invoice,
        totalPaid,
        remaining,
        expensesCount: invoiceExpenses.length
      };
    });

    res.json({
      success: true,
      count: invoicesWithStats.length,
      invoices: invoicesWithStats
    });
  } catch (error) {
    console.error('❌ Error fetching invoices:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب الفواتير',
      error: error.message
    });
  }
});

// GET /api/pr-accounts/invoices/:id - جلب فاتورة محددة
router.get('/invoices/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'معرف غير صالح' });
    }

    const invoice = await PRAccount.findOne({ _id: req.params.id, type: 'invoice' }).lean();
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'الفاتورة غير موجودة' });
    }

    const expenses = await PRAccount.find({
      type: 'expense',
      invoiceId: req.params.id
    }).sort({ date: -1 }).lean();

    const totalPaid = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);

    res.json({
      success: true,
      invoice: {
        ...invoice,
        totalPaid,
        remaining: invoice.totalAmount - totalPaid,
        expenses
      }
    });
  } catch (error) {
    console.error('❌ Error fetching invoice:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب الفاتورة',
      error: error.message
    });
  }
});

// POST /api/pr-accounts/invoices - إضافة فاتورة جديدة
router.post('/invoices', async (req, res) => {
  try {
    const { date, description, totalAmount } = req.body;

    if (!description || !totalAmount) {
      return res.status(400).json({
        success: false,
        message: 'يرجى إدخال وصف الفاتورة والقيمة الكلية'
      });
    }

    if (isNaN(totalAmount) || parseFloat(totalAmount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'القيمة الكلية يجب أن تكون رقماً موجباً'
      });
    }

    const newInvoice = new PRAccount({
      type: 'invoice',
      date: date ? new Date(date) : new Date(),
      description: description.trim(),
      totalAmount: parseFloat(totalAmount)
    });

    const savedInvoice = await newInvoice.save();
    console.log('✅ Invoice created:', savedInvoice._id);

    res.status(201).json({
      success: true,
      message: 'تم إضافة الفاتورة بنجاح',
      invoice: savedInvoice
    });
  } catch (error) {
    console.error('❌ Error creating invoice:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في إضافة الفاتورة',
      error: error.message
    });
  }
});

// PUT /api/pr-accounts/invoices/:id - تعديل فاتورة
router.put('/invoices/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'معرف غير صالح' });
    }

    const { date, description, totalAmount } = req.body;

    const updatedInvoice = await PRAccount.findOneAndUpdate(
      { _id: req.params.id, type: 'invoice' },
      {
        $set: {
          date: date ? new Date(date) : undefined,
          description: description?.trim(),
          totalAmount: totalAmount ? parseFloat(totalAmount) : undefined
        }
      },
      { new: true, runValidators: true }
    );

    if (!updatedInvoice) {
      return res.status(404).json({ success: false, message: 'الفاتورة غير موجودة' });
    }

    console.log('✅ Invoice updated:', updatedInvoice._id);

    res.json({
      success: true,
      message: 'تم تعديل الفاتورة بنجاح',
      invoice: updatedInvoice
    });
  } catch (error) {
    console.error('❌ Error updating invoice:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تعديل الفاتورة',
      error: error.message
    });
  }
});

// DELETE /api/pr-accounts/invoices/:id - حذف فاتورة مع مصروفاتها
router.delete('/invoices/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'معرف غير صالح' });
    }

    const invoice = await PRAccount.findOne({ _id: req.params.id, type: 'invoice' });
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'الفاتورة غير موجودة' });
    }

    // جلب المصروفات المرتبطة لحذف ملفات الإيصالات
    const relatedExpenses = await PRAccount.find({
      type: 'expense',
      invoiceId: req.params.id
    });

    // حذف ملفات الإيصالات من الـ disk
    for (const expense of relatedExpenses) {
      if (expense.receipt) {
        deleteReceiptFile(expense.receipt);
      }
      if (expense.receipts && expense.receipts.length > 0) {
        expense.receipts.forEach(r => deleteReceiptFile(r));
      }
    }

    // حذف المصروفات المرتبطة
    const deletedExpenses = await PRAccount.deleteMany({
      type: 'expense',
      invoiceId: req.params.id
    });

    // حذف الفاتورة
    await PRAccount.findByIdAndDelete(req.params.id);

    console.log(`✅ Invoice deleted: ${req.params.id}, Expenses deleted: ${deletedExpenses.deletedCount}`);

    res.json({
      success: true,
      message: `تم حذف الفاتورة و${deletedExpenses.deletedCount} مصروف مرتبط بها`
    });
  } catch (error) {
    console.error('❌ Error deleting invoice:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف الفاتورة',
      error: error.message
    });
  }
});

// ====================== المصروفات ======================

// GET /api/pr-accounts/expenses - جلب كل المصروفات
// ====================== الإصلاح الرئيسي الثاني ======================
// التأكد من إرجاع حقل receipt في الـ response
router.get('/expenses', async (req, res) => {
  try {
    const { invoiceId } = req.query;

    const query = { type: 'expense' };
    if (invoiceId && mongoose.Types.ObjectId.isValid(invoiceId)) {
      query.invoiceId = invoiceId;
    }

    const expenses = await PRAccount.find(query)
      .sort({ date: -1 })
      .select('_id type invoiceId amount date notes receipt receipts createdAt updatedAt') // تحديد الحقول صراحةً
      .lean();

    // التأكد من إرجاع receipt كـ string أو null
    const expensesFixed = expenses.map(exp => ({
      ...exp,
      // نضمن إن receipt موجود دايماً في الـ response
      receipt: exp.receipt || null,
      receipts: exp.receipts || []
    }));

    res.json({
      success: true,
      count: expensesFixed.length,
      expenses: expensesFixed
    });
  } catch (error) {
    console.error('❌ Error fetching expenses:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب المصروفات',
      error: error.message
    });
  }
});

// POST /api/pr-accounts/expenses - إضافة مصروف جديد
router.post('/expenses', async (req, res) => {
  try {
    const { invoiceId, amount, date, notes, receipt } = req.body;

    if (!invoiceId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'يرجى تحديد الفاتورة والمبلغ'
      });
    }

    if (!mongoose.Types.ObjectId.isValid(invoiceId)) {
      return res.status(400).json({ success: false, message: 'معرف الفاتورة غير صالح' });
    }

    if (isNaN(amount) || parseFloat(amount) <= 0) {
      return res.status(400).json({
        success: false,
        message: 'المبلغ يجب أن يكون رقماً موجباً'
      });
    }

    // التحقق من وجود الفاتورة
    const invoice = await PRAccount.findOne({ _id: invoiceId, type: 'invoice' });
    if (!invoice) {
      return res.status(404).json({ success: false, message: 'الفاتورة غير موجودة' });
    }

    // حساب المتبقي من الفاتورة
    const existingExpenses = await PRAccount.find({ type: 'expense', invoiceId });
    const totalPaid = existingExpenses.reduce((sum, exp) => sum + exp.amount, 0);
    const remaining = invoice.totalAmount - totalPaid;

    if (parseFloat(amount) > remaining) {
      return res.status(400).json({
        success: false,
        message: `المبلغ المصروف (${amount}) يتجاوز المتبقي من الفاتورة (${remaining})`
      });
    }

    const newExpense = new PRAccount({
      type: 'expense',
      invoiceId,
      amount: parseFloat(amount),
      date: date ? new Date(date) : new Date(),
      notes: notes?.trim() || '',
      // ====================== الإصلاح: حفظ مسار الإيصال الصحيح ======================
      receipt: receipt || null
    });

    const savedExpense = await newExpense.save();
    console.log('✅ Expense created:', savedExpense._id, '| Receipt:', savedExpense.receipt);

    res.status(201).json({
      success: true,
      message: 'تم تسجيل الصرف بنجاح',
      expense: {
        ...savedExpense.toObject(),
        // التأكد من إرجاع receipt
        receipt: savedExpense.receipt || null
      }
    });
  } catch (error) {
    console.error('❌ Error creating expense:', error);
    if (error.status === 400) {
      return res.status(400).json({ success: false, message: error.message });
    }
    res.status(500).json({
      success: false,
      message: 'فشل في تسجيل الصرف',
      error: error.message
    });
  }
});

// PUT /api/pr-accounts/expenses/:id - تعديل مصروف
router.put('/expenses/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'معرف غير صالح' });
    }

    const { amount, date, notes } = req.body;

    const updatedExpense = await PRAccount.findOneAndUpdate(
      { _id: req.params.id, type: 'expense' },
      {
        $set: {
          amount: amount ? parseFloat(amount) : undefined,
          date: date ? new Date(date) : undefined,
          notes: notes?.trim()
        }
      },
      { new: true, runValidators: true }
    ).lean();

    if (!updatedExpense) {
      return res.status(404).json({ success: false, message: 'المصروف غير موجود' });
    }

    console.log('✅ Expense updated:', updatedExpense._id);

    res.json({
      success: true,
      message: 'تم تعديل المصروف بنجاح',
      expense: {
        ...updatedExpense,
        receipt: updatedExpense.receipt || null
      }
    });
  } catch (error) {
    console.error('❌ Error updating expense:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في تعديل المصروف',
      error: error.message
    });
  }
});

// DELETE /api/pr-accounts/expenses/:id - حذف مصروف
router.delete('/expenses/:id', async (req, res) => {
  try {
    if (!mongoose.Types.ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ success: false, message: 'معرف غير صالح' });
    }

    const expense = await PRAccount.findOne({ _id: req.params.id, type: 'expense' });
    if (!expense) {
      return res.status(404).json({ success: false, message: 'المصروف غير موجود' });
    }

    // حذف ملف الإيصال إن وجد
    if (expense.receipt) {
      deleteReceiptFile(expense.receipt);
    }
    if (expense.receipts && expense.receipts.length > 0) {
      expense.receipts.forEach(r => deleteReceiptFile(r));
    }

    await PRAccount.findByIdAndDelete(req.params.id);
    console.log('✅ Expense deleted:', req.params.id);

    res.json({
      success: true,
      message: 'تم حذف المصروف بنجاح'
    });
  } catch (error) {
    console.error('❌ Error deleting expense:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في حذف المصروف',
      error: error.message
    });
  }
});

// ====================== إحصائيات عامة ======================
// GET /api/pr-accounts/stats - إحصائيات شاملة
router.get('/stats', async (req, res) => {
  try {
    const [invoices, expenses] = await Promise.all([
      PRAccount.find({ type: 'invoice' }).lean(),
      PRAccount.find({ type: 'expense' }).lean()
    ]);

    const totalInvoices = invoices.reduce((sum, inv) => sum + (inv.totalAmount || 0), 0);
    const totalPaid = expenses.reduce((sum, exp) => sum + (exp.amount || 0), 0);
    const totalRemaining = totalInvoices - totalPaid;

    res.json({
      success: true,
      stats: {
        invoicesCount: invoices.length,
        expensesCount: expenses.length,
        totalInvoices,
        totalPaid,
        totalRemaining
      }
    });
  } catch (error) {
    console.error('❌ Error fetching stats:', error);
    res.status(500).json({
      success: false,
      message: 'فشل في جلب الإحصائيات',
      error: error.message
    });
  }
});

// ====================== دالة مساعدة لحذف ملف الإيصال ======================
function deleteReceiptFile(receiptPath) {
  try {
    if (!receiptPath) return;

    let filename;
    // استخراج اسم الملف من المسار
    if (receiptPath.includes('/')) {
      filename = receiptPath.split('/').pop();
    } else {
      filename = receiptPath;
    }

    const fullPath = path.join(__dirname, '../uploads/receipts', filename);

    if (fs.existsSync(fullPath)) {
      fs.unlinkSync(fullPath);
      console.log('🗑️ Receipt file deleted:', filename);
    } else {
      console.log('⚠️ Receipt file not found for deletion:', filename);
    }
  } catch (error) {
    console.error('❌ Error deleting receipt file:', error.message);
  }
}

module.exports = router;