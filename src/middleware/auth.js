const jwt = require('jsonwebtoken');
const User = require('../models/User');
const BlacklistedToken = require('../models/BlacklistedToken');
const config = require('../config');

// Middleware to verify JWT token
const authenticateToken = async (req, res, next) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      return res.status(401).json({
        error: 'رمز الوصول مطلوب',
        message: 'يرجى تسجيل الدخول للوصول إلى هذا المورد'
      });
    }

    // التحقق من وجود الرمز في القائمة السوداء
    const isBlacklisted = await BlacklistedToken.isBlacklisted(token);
    if (isBlacklisted) {
      return res.status(401).json({
        error: 'رمز الوصول ملغي',
        message: 'تم إلغاء هذا الرمز، يرجى تسجيل الدخول مرة أخرى'
      });
    }

    const decoded = jwt.verify(token, config.JWT_SECRET);
    
    // Check if user still exists
    const user = await User.findById(decoded.userId).select('-password');
    if (!user) {
      return res.status(401).json({
        error: 'رمز الوصول غير صالح',
        message: 'المستخدم غير موجود'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'الحساب معطل',
        message: 'تم تعطيل حسابك، يرجى التواصل مع الدعم الفني'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError') {
      return res.status(401).json({
        error: 'رمز الوصول غير صالح',
        message: 'يرجى تسجيل الدخول مرة أخرى'
      });
    }
    
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({
        error: 'رمز الوصول منتهي الصلاحية',
        message: 'يرجى تسجيل الدخول مرة أخرى'
      });
    }

    console.error('Auth middleware error:', error);
    return res.status(500).json({
      error: 'خطأ في المصادقة',
      message: 'حدث خطأ أثناء التحقق من الهوية'
    });
  }
};

// Middleware to check if user has required role
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        error: 'غير مصرح',
        message: 'يرجى تسجيل الدخول أولاً'
      });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'غير مصرح',
        message: 'ليس لديك صلاحية للوصول إلى هذا المورد'
      });
    }

    next();
  };
};

// Helper functions for role checking
const isAdmin = (req, res, next) => {
  if (req.user && req.user.role === 'admin') {
    next();
  } else {
    res.status(403).json({
      error: 'غير مصرح',
      message: 'يجب أن تكون مديراً للوصول إلى هذا المورد'
    });
  }
};

const isDriver = (req, res, next) => {
  if (req.user && req.user.role === 'driver') {
    next();
  } else {
    res.status(403).json({
      error: 'غير مصرح',
      message: 'يجب أن تكون سائقاً للوصول إلى هذا المورد'
    });
  }
};

const isAdminOrDriver = (req, res, next) => {
  if (req.user && (req.user.role === 'admin' || req.user.role === 'driver')) {
    next();
  } else {
    res.status(403).json({
      error: 'غير مصرح',
      message: 'يجب أن تكون مديراً أو سائقاً للوصول إلى هذا المورد'
    });
  }
};

// Check if user is owner or admin
const isOwnerOrAdmin = (resourceUserId) => {
  return (req, res, next) => {
    if (req.user.role === 'admin' || req.user._id.toString() === resourceUserId) {
      next();
    } else {
      res.status(403).json({
        error: 'غير مصرح',
        message: 'يمكنك الوصول فقط لمواردك الخاصة'
      });
    }
  };
};

// Check if user can access booking
const canAccessBooking = (bookingUserId) => {
  return (req, res, next) => {
    if (req.user.role === 'admin' || req.user._id.toString() === bookingUserId) {
      next();
    } else {
      res.status(403).json({
        error: 'غير مصرح',
        message: 'يمكنك الوصول فقط لحجوزاتك الخاصة'
      });
    }
  };
};

module.exports = {
  authenticateToken,
  authorizeRole,
  isAdmin,
  isDriver,
  isAdminOrDriver,
  isOwnerOrAdmin,
  canAccessBooking
};
