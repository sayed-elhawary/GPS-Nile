// middleware/auth.js

const jwt = require('jsonwebtoken');

// Middleware عشان يتحقق من التوكن ويحط الـ user في req.user
const verifyToken = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'يجب تسجيل الدخول أولاً' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded;   // { id, role }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'توكن غير صالح أو منتهي' });
  }
};

// Middleware للـ Roles (تقدر تستخدم أكتر من رول)
const authorizeRoles = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ 
        message: 'ليس لديك صلاحية للوصول إلى هذا المورد' 
      });
    }
    next();
  };
};

module.exports = { verifyToken, authorizeRoles };