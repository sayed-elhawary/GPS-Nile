const express = require('express');
const Camera = require('../models/Camera');
const router = express.Router();

// ====================== GET all cameras ======================
router.get('/', async (req, res) => {
  try {
    const cameras = await Camera.find().sort({ createdAt: -1 });
    res.json(cameras);
  } catch (err) {
    console.error('Error fetching cameras:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات الكاميرات' 
    });
  }
});

// ====================== GET single camera by ID ======================
router.get('/:id', async (req, res) => {
  try {
    const camera = await Camera.findById(req.params.id);
    if (!camera) {
      return res.status(404).json({ 
        success: false,
        message: 'الكاميرا غير موجودة' 
      });
    }
    res.json(camera);
  } catch (err) {
    console.error('Error fetching camera:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء جلب بيانات الكاميرا' 
    });
  }
});

// ====================== Helper function to calculate total cameras ======================
const calculateTotalCameras = (cameraType_mm, cameraType_4m, cameraType_5m, cameraType_6m) => {
  const mm = parseInt(cameraType_mm) || 0;
  const m4 = parseInt(cameraType_4m) || 0;
  const m5 = parseInt(cameraType_5m) || 0;
  const m6 = parseInt(cameraType_6m) || 0;
  return mm + m4 + m5 + m6;
};

// ====================== POST create new camera ======================
router.post('/', async (req, res) => {
  try {
    const { 
      location,
      cameraType_mm,
      cameraType_4m,
      cameraType_5m,
      cameraType_6m,
      stabilizer,
      usb,
      inverter,
      routerType,
      screenType,
      switchVoltage,
      switchPorts,
      simNumber,
      simSerial,
      renewalDate,
      notes
    } = req.body;
    
    // Validation
    if (!location || !simNumber) {
      return res.status(400).json({
        success: false,
        message: 'الموقع ورقم الشريحة حقول مطلوبة'
      });
    }
    
    // حساب إجمالي الكاميرات من مجموع الأنواع
    const numCameras = calculateTotalCameras(cameraType_mm, cameraType_4m, cameraType_5m, cameraType_6m);
    
    const newCamera = new Camera({
      location,
      cameraType_mm: parseInt(cameraType_mm) || 0,
      cameraType_4m: parseInt(cameraType_4m) || 0,
      cameraType_5m: parseInt(cameraType_5m) || 0,
      cameraType_6m: parseInt(cameraType_6m) || 0,
      numCameras,
      stabilizer: stabilizer || '',
      usb: usb || '',
      inverter: inverter || '',
      routerType: routerType || '',
      screenType: screenType || '',
      switchVoltage: switchVoltage || '',
      switchPorts: switchPorts || '',
      simNumber,
      simSerial: simSerial || '',
      renewalDate: renewalDate || null,
      notes: notes || ''
    });
    
    await newCamera.save();
    
    res.status(201).json({
      success: true,
      message: 'تم الإضافة بنجاح',
      data: newCamera
    });
  } catch (err) {
    console.error('Error creating camera:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء إضافة الكاميرا: ' + err.message
    });
  }
});

// ====================== PUT update camera (المعدل) ======================
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // جلب البيانات الحالية أولاً
    const existingCamera = await Camera.findById(id);
    if (!existingCamera) {
      return res.status(404).json({ 
        success: false,
        message: 'الكاميرا غير موجودة' 
      });
    }
    
    // إعداد البيانات المراد تحديثها
    const updateData = { ...req.body };
    
    // الحصول على القيم الجديدة (إذا وجدت) أو استخدام القيم القديمة
    const cameraType_mm = updateData.cameraType_mm !== undefined 
      ? parseInt(updateData.cameraType_mm) || 0 
      : existingCamera.cameraType_mm || 0;
      
    const cameraType_4m = updateData.cameraType_4m !== undefined 
      ? parseInt(updateData.cameraType_4m) || 0 
      : existingCamera.cameraType_4m || 0;
      
    const cameraType_5m = updateData.cameraType_5m !== undefined 
      ? parseInt(updateData.cameraType_5m) || 0 
      : existingCamera.cameraType_5m || 0;
      
    const cameraType_6m = updateData.cameraType_6m !== undefined 
      ? parseInt(updateData.cameraType_6m) || 0 
      : existingCamera.cameraType_6m || 0;
    
    // حساب الإجمالي الجديد
    const numCameras = cameraType_mm + cameraType_4m + cameraType_5m + cameraType_6m;
    
    // تحديث البيانات مع الإجمالي المحسوب
    const updatedCamera = await Camera.findByIdAndUpdate(
      id,
      {
        ...updateData,
        cameraType_mm,
        cameraType_4m,
        cameraType_5m,
        cameraType_6m,
        numCameras  // التأكد من كتابة الإجمالي الصحيح
      },
      { new: true, runValidators: true }
    );
    
    res.json({
      success: true,
      message: 'تم التعديل بنجاح',
      data: updatedCamera
    });
  } catch (err) {
    console.error('Error updating camera:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء تعديل الكاميرا: ' + err.message
    });
  }
});

// ====================== DELETE camera ======================
router.delete('/:id', async (req, res) => {
  try {
    const deletedCamera = await Camera.findByIdAndDelete(req.params.id);
    
    if (!deletedCamera) {
      return res.status(404).json({ 
        success: false,
        message: 'الكاميرا غير موجودة' 
      });
    }
    
    res.json({
      success: true,
      message: 'تم الحذف بنجاح'
    });
  } catch (err) {
    console.error('Error deleting camera:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء حذف الكاميرا: ' + err.message
    });
  }
});

// ====================== DELETE all cameras (لأغراض التطوير) ======================
router.delete('/delete-all', async (req, res) => {
  try {
    const result = await Camera.deleteMany({});
    res.json({
      success: true,
      message: `تم حذف ${result.deletedCount} كاميرا بنجاح`,
      deletedCount: result.deletedCount
    });
  } catch (err) {
    console.error('Error deleting all cameras:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء حذف جميع الكاميرات'
    });
  }
});

// ====================== FIX SPECIFIC RECORD (لتصحيح السجل الخاطئ) ======================
router.put('/fix/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    // جلب البيانات الحالية
    const camera = await Camera.findById(id);
    if (!camera) {
      return res.status(404).json({ 
        success: false,
        message: 'الكاميرا غير موجودة' 
      });
    }
    
    // حساب الإجمالي الصحيح
    const correctTotal = (camera.cameraType_mm || 0) + 
                         (camera.cameraType_4m || 0) + 
                         (camera.cameraType_5m || 0) + 
                         (camera.cameraType_6m || 0);
    
    // تحديث الإجمالي فقط
    camera.numCameras = correctTotal;
    await camera.save();
    
    res.json({
      success: true,
      message: `تم تصحيح الإجمالي من ${camera.numCameras} إلى ${correctTotal}`,
      data: camera
    });
  } catch (err) {
    console.error('Error fixing camera record:', err);
    res.status(500).json({ 
      success: false,
      message: 'حدث خطأ أثناء تصحيح البيانات: ' + err.message
    });
  }
});

module.exports = router;