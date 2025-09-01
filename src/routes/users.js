const express = require('express');
const User = require('../models/User');
const { authenticateToken, isAdmin, isOwnerOrAdmin } = require('../middleware/auth');
const { validateUserUpdate, validateId } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/users
// @desc    الحصول على قائمة المستخدمين (Admin only)
// @access  Private (Admin only)
router.get('/', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { role, isActive, page = 1, limit = 20, search } = req.query;
    
    // Build query
    const query = {};
    
    if (role) {
      query.role = role;
    }
    
    if (isActive !== undefined) {
      query.isActive = isActive === 'true';
    }
    
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { nationalId: { $regex: search, $options: 'i' } }
      ];
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get users
    const users = await User.find(query)
      .select('-password')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count
    const total = await User.countDocuments(query);

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      data: {
        users,
        pagination: {
          currentPage: parseInt(page),
          totalPages,
          totalItems: total,
          itemsPerPage: parseInt(limit),
          hasNextPage,
          hasPrevPage
        }
      }
    });

  } catch (error) {
    console.error('Get users error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب قائمة المستخدمين'
    });
  }
});

// @route   GET /api/users/profile
// @desc    الحصول على الملف الشخصي للمستخدم الحالي
// @access  Private
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    const user = await User.findById(req.user._id)
      .select('-password')
      .lean();

    res.json({
      success: true,
      data: {
        user
      }
    });

  } catch (error) {
    console.error('Get profile error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الملف الشخصي'
    });
  }
});

// @route   PUT /api/users/profile
// @desc    تحديث الملف الشخصي للمستخدم الحالي
// @access  Private
router.put('/profile', authenticateToken, validateUserUpdate, async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    
    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم'
      });
    }

    // Update fields
    const updateFields = [
      'firstName', 'lastName', 'phone', 'dateOfBirth', 'gender'
    ];

    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'تم تحديث الملف الشخصي بنجاح',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Update profile error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث الملف الشخصي'
    });
  }
});

// @route   GET /api/users/:id
// @desc    الحصول على بيانات مستخدم محدد (Admin only)
// @access  Private (Admin only)
router.get('/:id', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const user = await User.findById(req.params.id)
      .select('-password')
      .lean();

    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم المطلوب'
      });
    }

    res.json({
      success: true,
      data: {
        user
      }
    });

  } catch (error) {
    console.error('Get user error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب بيانات المستخدم'
    });
  }
});

// @route   PUT /api/users/:id
// @desc    تحديث بيانات مستخدم (Admin only)
// @access  Private (Admin only)
router.put('/:id', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم المطلوب'
      });
    }

    // Update fields
    const updateFields = [
      'firstName', 'lastName', 'phone', 'dateOfBirth', 'gender', 'role', 'isActive'
    ];

    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        user[field] = req.body[field];
      }
    });

    await user.save();

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'تم تحديث بيانات المستخدم بنجاح',
      data: {
        user: userResponse
      }
    });

  } catch (error) {
    console.error('Update user error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث بيانات المستخدم'
    });
  }
});

// @route   PATCH /api/users/:id/status
// @desc    تفعيل/تعطيل مستخدم (Admin only)
// @access  Private (Admin only)
router.patch('/:id/status', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const { isActive } = req.body;
    
    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        error: 'قيمة غير صحيحة',
        message: 'يجب أن تكون قيمة isActive true أو false'
      });
    }

    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم المطلوب'
      });
    }

    // Prevent admin from deactivating themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        error: 'لا يمكن تعطيل الحساب',
        message: 'لا يمكنك تعطيل حسابك الخاص'
      });
    }

    user.isActive = isActive;
    await user.save();

    res.json({
      success: true,
      message: `تم ${isActive ? 'تفعيل' : 'تعطيل'} المستخدم بنجاح`,
      data: {
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          isActive: user.isActive
        }
      }
    });

  } catch (error) {
    console.error('Update user status error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث حالة المستخدم'
    });
  }
});

// @route   PATCH /api/users/:id/role
// @desc    تحديث دور المستخدم (Admin only)
// @access  Private (Admin only)
router.patch('/:id/role', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const { role } = req.body;
    
    if (!role) {
      return res.status(400).json({
        error: 'دور مطلوب',
        message: 'يرجى تحديد الدور الجديد'
      });
    }

    const validRoles = ['user', 'admin', 'driver'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({
        error: 'دور غير صحيح',
        message: 'الدور المحدد غير صحيح'
      });
    }

    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم المطلوب'
      });
    }

    // Prevent admin from changing their own role
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        error: 'لا يمكن تغيير الدور',
        message: 'لا يمكنك تغيير دورك الخاص'
      });
    }

    user.role = role;
    await user.save();

    res.json({
      success: true,
      message: 'تم تحديث دور المستخدم بنجاح',
      data: {
        user: {
          _id: user._id,
          firstName: user.firstName,
          lastName: user.lastName,
          email: user.email,
          role: user.role
        }
      }
    });

  } catch (error) {
    console.error('Update user role error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث دور المستخدم'
    });
  }
});

// @route   DELETE /api/users/:id
// @desc    حذف مستخدم (Admin only)
// @access  Private (Admin only)
router.delete('/:id', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const user = await User.findById(req.params.id);
    
    if (!user) {
      return res.status(404).json({
        error: 'مستخدم غير موجود',
        message: 'لم يتم العثور على المستخدم المطلوب'
      });
    }

    // Prevent admin from deleting themselves
    if (user._id.toString() === req.user._id.toString()) {
      return res.status(400).json({
        error: 'لا يمكن حذف الحساب',
        message: 'لا يمكنك حذف حسابك الخاص'
      });
    }

    // Soft delete
    user.isActive = false;
    await user.save();

    res.json({
      success: true,
      message: 'تم حذف المستخدم بنجاح'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    res.status(500).json({
      error: 'خطأ في الحذف',
      message: 'حدث خطأ أثناء حذف المستخدم'
    });
  }
});

// @route   GET /api/users/stats/overview
// @desc    الحصول على إحصائيات المستخدمين (Admin only)
// @access  Private (Admin only)
router.get('/stats/overview', authenticateToken, isAdmin, async (req, res) => {
  try {
    const stats = await User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalUsers: { $sum: 1 },
          totalAdmins: { $sum: { $cond: [{ $eq: ['$role', 'admin'] }, 1, 0] } },
          totalDrivers: { $sum: { $cond: [{ $eq: ['$role', 'driver'] }, 1, 0] } },
          totalRegularUsers: { $sum: { $cond: [{ $eq: ['$role', 'user'] }, 1, 0] } }
        }
      }
    ]);

    const roleStats = await User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$role',
          count: { $sum: 1 }
        }
      }
    ]);

    const genderStats = await User.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$gender',
          count: { $sum: 1 }
        }
      }
    ]);

    // Get recent registrations
    const recentUsers = await User.find({ isActive: true })
      .select('firstName lastName email role createdAt')
      .sort({ createdAt: -1 })
      .limit(5)
      .lean();

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalUsers: 0,
          totalAdmins: 0,
          totalDrivers: 0,
          totalRegularUsers: 0
        },
        roleBreakdown: roleStats,
        genderBreakdown: genderStats,
        recentUsers
      }
    });

  } catch (error) {
    console.error('Get user stats error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الإحصائيات'
    });
  }
});

// @route   GET /api/users/search/:query
// @desc    البحث في المستخدمين (Admin only)
// @access  Private (Admin only)
router.get('/search/:query', authenticateToken, isAdmin, async (req, res) => {
  try {
    const { query } = req.params;
    const { limit = 10 } = req.query;

    if (!query || query.length < 2) {
      return res.status(400).json({
        error: 'استعلام قصير',
        message: 'يجب أن يكون الاستعلام حرفين على الأقل'
      });
    }

    const users = await User.find({
      $or: [
        { firstName: { $regex: query, $options: 'i' } },
        { lastName: { $regex: query, $options: 'i' } },
        { email: { $regex: query, $options: 'i' } },
        { nationalId: { $regex: query, $options: 'i' } }
      ],
      isActive: true
    })
    .select('firstName lastName email role nationalId')
    .limit(parseInt(limit))
    .lean();

    res.json({
      success: true,
      data: {
        users,
        count: users.length,
        query
      }
    });

  } catch (error) {
    console.error('Search users error:', error);
    res.status(500).json({
      error: 'خطأ في البحث',
      message: 'حدث خطأ أثناء البحث في المستخدمين'
    });
  }
});

module.exports = router;
