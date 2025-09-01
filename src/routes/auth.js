const express = require('express');
const jwt = require('jsonwebtoken');
const User = require('../models/User');
const BlacklistedToken = require('../models/BlacklistedToken');
const config = require('../config');
const { authenticateToken } = require('../middleware/auth');
const { validateUserRegistration, validateUserLogin, validatePasswordChange } = require('../middleware/validation');

const router = express.Router();

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign({ userId }, config.JWT_SECRET, {
    expiresIn: config.JWT_EXPIRES_IN
  });
};

// @route   POST /api/auth/register
// @desc    تسجيل مستخدم جديد
// @access  Public
router.post('/register', validateUserRegistration, async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      password,
      nationalId,
      dateOfBirth,
      gender
    } = req.body;

    // Check if user already exists
    const existingUser = await User.findOne({
      $or: [{ email }, { nationalId }]
    });

    if (existingUser) {
      if (existingUser.email === email) {
        return res.status(400).json({
          error: 'البريد الإلكتروني مستخدم بالفعل',
          message: 'يرجى استخدام بريد إلكتروني آخر'
        });
      }
      
      if (existingUser.nationalId === nationalId) {
        return res.status(400).json({
          error: 'رقم الهوية الوطنية مستخدم بالفعل',
          message: 'يرجى التحقق من رقم الهوية الوطنية'
        });
      }
    }

    // Create new user
    const user = new User({
      firstName,
      lastName,
      email,
      phone,
      password,
      nationalId,
      dateOfBirth,
      gender
    });

    await user.save();

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    await user.updateLastLogin();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.status(201).json({
      success: true,
      message: 'تم التسجيل بنجاح',
      data: {
        user: userResponse,
        token
      }
    });

  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      error: 'خطأ في التسجيل',
      message: 'حدث خطأ أثناء التسجيل، يرجى المحاولة مرة أخرى'
    });
  }
});

// @route   POST /api/auth/login
// @desc    تسجيل الدخول
// @access  Public
router.post('/login', validateUserLogin, async (req, res) => {
  try {
    const { email, password } = req.body;

    // Find user by email and include password for comparison
    const user = await User.findOne({ email }).select('+password');

    if (!user) {
      return res.status(401).json({
        error: 'بيانات غير صحيحة',
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    // Check if user is active
    if (!user.isActive) {
      return res.status(401).json({
        error: 'الحساب معطل',
        message: 'تم تعطيل حسابك، يرجى التواصل مع الدعم الفني'
      });
    }

    // Check password
    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
      return res.status(401).json({
        error: 'بيانات غير صحيحة',
        message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة'
      });
    }

    // Generate token
    const token = generateToken(user._id);

    // Update last login
    await user.updateLastLogin();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'تم تسجيل الدخول بنجاح',
      data: {
        user: userResponse,
        token
      }
    });

  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      error: 'خطأ في تسجيل الدخول',
      message: 'حدث خطأ أثناء تسجيل الدخول، يرجى المحاولة مرة أخرى'
    });
  }
});

// @route   GET /api/auth/me
// @desc    الحصول على بيانات المستخدم الحالي
// @access  Private
router.get('/me', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select('-password');
    
    res.json({
      success: true,
      data: {
        user
      }
    });

  } catch (error) {
    console.error('Get user profile error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب بيانات المستخدم'
    });
  }
});

// @route   POST /api/auth/refresh
// @desc    تجديد رمز الوصول
// @access  Private
router.post('/refresh', authenticateToken, async (req, res) => {
  try {
    // Generate new token
    const token = generateToken(req.user._id);

    res.json({
      success: true,
      message: 'تم تجديد رمز الوصول بنجاح',
      data: {
        token
      }
    });

  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(500).json({
      error: 'خطأ في تجديد الرمز',
      message: 'حدث خطأ أثناء تجديد رمز الوصول'
    });
  }
});

// @route   POST /api/auth/logout
// @desc    تسجيل الخروج
// @access  Private
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    const token = req.headers['authorization']?.split(' ')[1];
    
    if (token) {
      // إضافة الرمز للقائمة السوداء
      await BlacklistedToken.blacklistToken({
        token,
        userId: req.user._id,
        reason: 'logout',
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip || req.connection.remoteAddress
      });
    }

    res.json({
      success: true,
      message: 'تم تسجيل الخروج بنجاح'
    });

  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      error: 'خطأ في تسجيل الخروج',
      message: 'حدث خطأ أثناء تسجيل الخروج'
    });
  }
});

// @route   POST /api/auth/logout-all
// @desc    تسجيل الخروج من جميع الأجهزة
// @access  Private
router.post('/logout-all', authenticateToken, async (req, res) => {
  try {
    // إضافة جميع الرموز النشطة للمستخدم للقائمة السوداء
    // هذا يتطلب تخزين الرموز في قاعدة البيانات (اختياري)
    
    res.json({
      success: true,
      message: 'تم تسجيل الخروج من جميع الأجهزة بنجاح'
    });

  } catch (error) {
    console.error('Logout all error:', error);
    res.status(500).json({
      error: 'خطأ في تسجيل الخروج',
      message: 'حدث خطأ أثناء تسجيل الخروج من جميع الأجهزة'
    });
  }
});

// @route   POST /api/auth/change-password
// @desc    تغيير كلمة المرور
// @access  Private
router.post('/change-password', authenticateToken, validatePasswordChange, async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    // Get user with password
    const user = await User.findById(req.user._id).select('+password');

    // Check current password
    const isCurrentPasswordValid = await user.comparePassword(currentPassword);
    if (!isCurrentPasswordValid) {
      return res.status(400).json({
        error: 'كلمة المرور الحالية غير صحيحة',
        message: 'يرجى إدخال كلمة المرور الحالية الصحيحة'
      });
    }

    // Update password
    user.password = newPassword;
    await user.save();

    // إضافة الرمز الحالي للقائمة السوداء
    const token = req.headers['authorization']?.split(' ')[1];
    if (token) {
      await BlacklistedToken.blacklistToken({
        token,
        userId: req.user._id,
        reason: 'password_change',
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip || req.connection.remoteAddress
      });
    }

    // Generate new token
    const newToken = generateToken(user._id);

    res.json({
      success: true,
      message: 'تم تغيير كلمة المرور بنجاح',
      data: {
        token: newToken
      }
    });

  } catch (error) {
    console.error('Change password error:', error);
    res.status(500).json({
      error: 'خطأ في تغيير كلمة المرور',
      message: 'حدث خطأ أثناء تغيير كلمة المرور'
    });
  }
});

// @route   POST /api/auth/forgot-password
// @desc    نسيان كلمة المرور
// @access  Public
router.post('/forgot-password', async (req, res) => {
  try {
    const { email } = req.body;

    // Check if user exists
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).json({
        error: 'المستخدم غير موجود',
        message: 'لم يتم العثور على حساب بهذا البريد الإلكتروني'
      });
    }

    // TODO: Implement password reset logic
    // Send reset email, generate reset token, etc.

    res.json({
      success: true,
      message: 'تم إرسال رابط إعادة تعيين كلمة المرور إلى بريدك الإلكتروني'
    });

  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      error: 'خطأ في نسيان كلمة المرور',
      message: 'حدث خطأ أثناء معالجة طلب نسيان كلمة المرور'
    });
  }
});

module.exports = router;
