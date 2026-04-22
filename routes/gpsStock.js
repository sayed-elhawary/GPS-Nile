const express = require('express');
const router = express.Router();
const GPSStock = require('../models/GPSStock');

// ====================== جلب الرصيد + كل العمليات ======================
router.get('/', async (req, res) => {
  try {
    const transactions = await GPSStock.find().sort({ createdAt: -1 });

    // حساب إجمالي المضاف
    const totalAddedResult = await GPSStock.aggregate([
      { $match: { type: 'add' } },
      { $group: { _id: null, sum: { $sum: '$quantity' } } }
    ]);

    // حساب إجمالي المصروف
    const totalUsedResult = await GPSStock.aggregate([
      { $match: { type: 'use' } },
      { $group: { _id: null, sum: { $sum: '$quantity' } } }
    ]);

    const total = totalAddedResult[0]?.sum || 0;
    const used = totalUsedResult[0]?.sum || 0;
    const remaining = total - used;

    res.json({
      stock: { 
        total, 
        used, 
        remaining 
      },
      transactions
    });
  } catch (err) {
    console.error('Error in GET /gps-stock:', err);
    res.status(500).json({ 
      success: false,
      message: 'خطأ في جلب البيانات' 
    });
  }
});

// ====================== إضافة رصيد جديد (مشتريات) ======================
router.post('/add', async (req, res) => {
  try {
    const { quantity, notes, deviceCode, serial, status } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: 'الكمية يجب أن تكون أكبر من صفر' });
    }

    const transaction = new GPSStock({
      type: 'add',
      quantity: parseInt(quantity),
      notes: notes || '',
      deviceCode: deviceCode || '',
      serial: serial || '',
      status: status || 'شغال'
    });

    await transaction.save();

    res.json({ 
      success: true, 
      message: 'تم إضافة الرصيد بنجاح', 
      transaction 
    });
  } catch (err) {
    console.error('Error in POST /add:', err);
    res.status(400).json({ 
      success: false,
      message: err.message 
    });
  }
});

// ====================== صرف / استخدام جهاز ======================
router.post('/use', async (req, res) => {
  try {
    const { quantity, notes, deviceCode, serial, installDate, status } = req.body;

    if (!quantity || quantity < 1) {
      return res.status(400).json({ message: 'الكمية يجب أن تكون أكبر من صفر' });
    }

    // حساب الرصيد الحالي
    const totalAddedResult = await GPSStock.aggregate([
      { $match: { type: 'add' } },
      { $group: { _id: null, sum: { $sum: '$quantity' } } }
    ]);

    const totalUsedResult = await GPSStock.aggregate([
      { $match: { type: 'use' } },
      { $group: { _id: null, sum: { $sum: '$quantity' } } }
    ]);

    const currentRemaining = (totalAddedResult[0]?.sum || 0) - (totalUsedResult[0]?.sum || 0);

    if (currentRemaining < quantity) {
      return res.status(400).json({ 
        success: false,
        message: 'الرصيد غير كافي! الرصيد المتبقي: ' + currentRemaining 
      });
    }

    const transaction = new GPSStock({
      type: 'use',
      quantity: parseInt(quantity),
      notes: notes || '',
      deviceCode: deviceCode || '',
      serial: serial || '',
      installDate: installDate ? new Date(installDate) : null,
      status: status || 'شغال'
    });

    await transaction.save();

    res.json({ 
      success: true, 
      message: 'تم صرف الجهاز بنجاح', 
      transaction 
    });
  } catch (err) {
    console.error('Error in POST /use:', err);
    res.status(400).json({ 
      success: false,
      message: err.message 
    });
  }
});

// ====================== تعديل عملية موجودة ======================
router.put('/transaction/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { quantity, notes, deviceCode, serial, installDate, status } = req.body;

    if (!id) {
      return res.status(400).json({ message: 'معرف العملية مطلوب' });
    }

    const updated = await GPSStock.findByIdAndUpdate(
      id, 
      {
        quantity: quantity ? parseInt(quantity) : undefined,
        notes: notes !== undefined ? notes : undefined,
        deviceCode: deviceCode !== undefined ? deviceCode : undefined,
        serial: serial !== undefined ? serial : undefined,
        installDate: installDate ? new Date(installDate) : undefined,
        status: status || undefined
      },
      { new: true, runValidators: true }
    );

    if (!updated) {
      return res.status(404).json({ message: 'العملية غير موجودة' });
    }

    res.json({ 
      success: true, 
      message: 'تم التعديل بنجاح', 
      transaction: updated 
    });
  } catch (err) {
    console.error('Error in PUT /transaction/:id:', err);
    res.status(400).json({ 
      success: false,
      message: err.message 
    });
  }
});

// ====================== حذف عملية ======================
router.delete('/transaction/:id', async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || id === 'undefined' || id === 'null') {
      return res.status(400).json({ 
        success: false,
        message: 'معرف العملية غير صالح' 
      });
    }

    const deleted = await GPSStock.findByIdAndDelete(id);

    if (!deleted) {
      return res.status(404).json({ 
        success: false,
        message: 'العملية غير موجودة أو تم حذفها بالفعل' 
      });
    }

    res.json({ 
      success: true, 
      message: 'تم الحذف بنجاح',
      deletedId: id 
    });
  } catch (err) {
    console.error('Error in DELETE /transaction/:id:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء عملية الحذف',
      error: err.message 
    });
  }
});

module.exports = router;