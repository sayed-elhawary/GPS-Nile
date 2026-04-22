const express = require('express');
const router = express.Router();
const Document = require('../models/Document');

// حفظ مستند جديد أو تحديث موجود
router.post('/save', async (req, res) => {
  try {
    const { id, title, content } = req.body;

    if (id) {
      // تحديث
      const doc = await Document.findByIdAndUpdate(id, 
        { title, content }, 
        { new: true }
      );
      return res.json({ success: true, document: doc });
    } else {
      // حفظ جديد
      const newDoc = new Document({ title, content });
      await newDoc.save();
      return res.json({ success: true, document: newDoc });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
});

// جلب كل المستندات
router.get('/', async (req, res) => {
  try {
    const docs = await Document.find().sort({ updatedAt: -1 });
    res.json(docs);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// جلب مستند واحد
router.get('/:id', async (req, res) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Document not found' });
    res.json(doc);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// حذف مستند
router.delete('/:id', async (req, res) => {
  try {
    await Document.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;