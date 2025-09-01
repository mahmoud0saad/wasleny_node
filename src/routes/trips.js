const express = require('express');
const Trip = require('../models/Trip');
const { authenticateToken, isAdmin, isAdminOrDriver } = require('../middleware/auth');
const { validateTripCreation, validateTripSearch, validateId } = require('../middleware/validation');

const router = express.Router();

// @route   GET /api/trips
// @desc    البحث في الرحلات المتاحة
// @access  Public
router.get('/', validateTripSearch, async (req, res) => {
  try {
    const {
      departureCity,
      arrivalCity,
      date,
      vehicleType,
      minPrice,
      maxPrice,
      page = 1,
      limit = 20
    } = req.query;

    // Build query
    const query = { isActive: true, availableSeats: { $gt: 0 } };
    
    if (departureCity) {
      query.departureCity = { $regex: departureCity, $options: 'i' };
    }
    
    if (arrivalCity) {
      query.arrivalCity = { $regex: arrivalCity, $options: 'i' };
    }
    
    if (date) {
      const searchDate = new Date(date);
      const startOfDay = new Date(searchDate);
      startOfDay.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(searchDate);
      endOfDay.setHours(23, 59, 59, 999);
      
      query.departureTime = { $gte: startOfDay, $lte: endOfDay };
    }
    
    if (vehicleType) {
      query.vehicleType = vehicleType;
    }
    
    if (minPrice || maxPrice) {
      query.price = {};
      if (minPrice) query.price.$gte = parseFloat(minPrice);
      if (maxPrice) query.price.$lte = parseFloat(maxPrice);
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Execute query
    const trips = await Trip.find(query)
      .populate('driver', 'firstName lastName phone')
      .sort({ departureTime: 1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const total = await Trip.countDocuments(query);

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      data: {
        trips,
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
    console.error('Search trips error:', error);
    res.status(500).json({
      error: 'خطأ في البحث',
      message: 'حدث خطأ أثناء البحث في الرحلات'
    });
  }
});

// @route   GET /api/trips/available
// @desc    الحصول على جميع الرحلات المتاحة
// @access  Public
router.get('/available', async (req, res) => {
  try {
    const trips = await Trip.findAvailable()
      .populate('driver', 'firstName lastName phone')
      .sort({ departureTime: 1 })
      .lean();

    res.json({
      success: true,
      data: {
        trips,
        count: trips.length
      }
    });

  } catch (error) {
    console.error('Get available trips error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الرحلات المتاحة'
    });
  }
});

// @route   GET /api/trips/route/:departureCity/:arrivalCity
// @desc    البحث في الرحلات حسب المسار
// @access  Public
router.get('/route/:departureCity/:arrivalCity', async (req, res) => {
  try {
    const { departureCity, arrivalCity } = req.params;
    const { date } = req.query;

    let searchDate = new Date();
    if (date) {
      searchDate = new Date(date);
    }

    const trips = await Trip.findByRoute(departureCity, arrivalCity, searchDate)
      .populate('driver', 'firstName lastName phone')
      .lean();

    res.json({
      success: true,
      data: {
        trips,
        count: trips.length,
        route: {
          departureCity,
          arrivalCity,
          date: searchDate
        }
      }
    });

  } catch (error) {
    console.error('Search trips by route error:', error);
    res.status(500).json({
      error: 'خطأ في البحث',
      message: 'حدث خطأ أثناء البحث في الرحلات حسب المسار'
    });
  }
});

// @route   GET /api/trips/:id
// @desc    الحصول على رحلة محددة
// @access  Public
router.get('/:id', validateId, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id)
      .populate('driver', 'firstName lastName phone email')
      .lean();

    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    if (!trip.isActive) {
      return res.status(404).json({
        error: 'رحلة غير متاحة',
        message: 'هذه الرحلة غير متاحة حالياً'
      });
    }

    res.json({
      success: true,
      data: {
        trip
      }
    });

  } catch (error) {
    console.error('Get trip error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب بيانات الرحلة'
    });
  }
});

// @route   POST /api/trips
// @desc    إنشاء رحلة جديدة
// @access  Private (Admin only)
router.post('/', authenticateToken, isAdmin, validateTripCreation, async (req, res) => {
  try {
    const {
      tripNumber,
      departureCity,
      arrivalCity,
      departureStation,
      arrivalStation,
      departureTime,
      arrivalTime,
      distance,
      vehicleType,
      vehicleNumber,
      totalSeats,
      price,
      discount = 0,
      driver,
      amenities = [],
      restrictions = [],
      notes
    } = req.body;

    // Check if trip number already exists
    const existingTrip = await Trip.findOne({ tripNumber });
    if (existingTrip) {
      return res.status(400).json({
        error: 'رقم رحلة مكرر',
        message: 'رقم الرحلة مستخدم بالفعل'
      });
    }

    // Create new trip
    const trip = new Trip({
      tripNumber,
      departureCity,
      arrivalCity,
      departureStation,
      arrivalStation,
      departureTime,
      arrivalTime,
      distance,
      vehicleType,
      vehicleNumber,
      totalSeats,
      availableSeats: totalSeats,
      price,
      discount,
      driver,
      amenities,
      restrictions,
      notes
    });

    await trip.save();

    // Populate driver info
    await trip.populate('driver', 'firstName lastName phone');

    res.status(201).json({
      success: true,
      message: 'تم إنشاء الرحلة بنجاح',
      data: {
        trip
      }
    });

  } catch (error) {
    console.error('Create trip error:', error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        error: 'رقم رحلة مكرر',
        message: 'رقم الرحلة مستخدم بالفعل'
      });
    }

    res.status(500).json({
      error: 'خطأ في إنشاء الرحلة',
      message: 'حدث خطأ أثناء إنشاء الرحلة'
    });
  }
});

// @route   PUT /api/trips/:id
// @desc    تحديث رحلة
// @access  Private (Admin only)
router.put('/:id', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    
    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    // Update fields
    const updateFields = [
      'departureCity', 'arrivalCity', 'departureStation', 'arrivalStation',
      'departureTime', 'arrivalTime', 'distance', 'vehicleType', 'vehicleNumber',
      'totalSeats', 'price', 'discount', 'driver', 'amenities', 'restrictions',
      'notes', 'status'
    ];

    updateFields.forEach(field => {
      if (req.body[field] !== undefined) {
        trip[field] = req.body[field];
      }
    });

    // Recalculate available seats if totalSeats changed
    if (req.body.totalSeats !== undefined) {
      trip.availableSeats = trip.totalSeats - trip.bookedSeats;
    }

    await trip.save();
    
    // Populate driver info
    await trip.populate('driver', 'firstName lastName phone');

    res.json({
      success: true,
      message: 'تم تحديث الرحلة بنجاح',
      data: {
        trip
      }
    });

  } catch (error) {
    console.error('Update trip error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث الرحلة'
    });
  }
});

// @route   DELETE /api/trips/:id
// @desc    حذف رحلة
// @access  Private (Admin only)
router.delete('/:id', authenticateToken, isAdmin, validateId, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id);
    
    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    // Check if trip has active bookings
    if (trip.bookedSeats > 0) {
      return res.status(400).json({
        error: 'لا يمكن حذف الرحلة',
        message: 'لا يمكن حذف رحلة لديها حجوزات نشطة'
      });
    }

    // Soft delete
    trip.isActive = false;
    await trip.save();

    res.json({
      success: true,
      message: 'تم حذف الرحلة بنجاح'
    });

  } catch (error) {
    console.error('Delete trip error:', error);
    res.status(500).json({
      error: 'خطأ في الحذف',
      message: 'حدث خطأ أثناء حذف الرحلة'
    });
  }
});

// @route   PATCH /api/trips/:id/status
// @desc    تحديث حالة الرحلة
// @access  Private (Admin/Driver only)
router.patch('/:id/status', authenticateToken, isAdminOrDriver, validateId, async (req, res) => {
  try {
    const { status } = req.body;
    
    if (!status) {
      return res.status(400).json({
        error: 'حالة مطلوبة',
        message: 'يرجى تحديد الحالة الجديدة'
      });
    }

    const validStatuses = ['مجدول', 'في الطريق', 'مكتمل', 'ملغي', 'متأخر'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        error: 'حالة غير صحيحة',
        message: 'الحالة المحددة غير صحيحة'
      });
    }

    const trip = await Trip.findById(req.params.id);
    
    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    // Check if driver is updating their own trip
    if (req.user.role === 'driver' && trip.driver.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        error: 'غير مصرح',
        message: 'يمكنك تحديث رحلاتك فقط'
      });
    }

    trip.status = status;
    await trip.save();

    res.json({
      success: true,
      message: 'تم تحديث حالة الرحلة بنجاح',
      data: {
        trip
      }
    });

  } catch (error) {
    console.error('Update trip status error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث حالة الرحلة'
    });
  }
});

// @route   GET /api/trips/:id/seats
// @desc    الحصول على معلومات المقاعد
// @access  Public
router.get('/:id/seats', validateId, async (req, res) => {
  try {
    const trip = await Trip.findById(req.params.id).select('totalSeats availableSeats bookedSeats');
    
    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    if (!trip.isActive) {
      return res.status(404).json({
        error: 'رحلة غير متاحة',
        message: 'هذه الرحلة غير متاحة حالياً'
      });
    }

    res.json({
      success: true,
      data: {
        seats: {
          total: trip.totalSeats,
          available: trip.availableSeats,
          booked: trip.bookedSeats,
          occupancyPercentage: trip.occupancyPercentage,
          isFull: trip.isFull,
          isAlmostFull: trip.isAlmostFull
        }
      }
    });

  } catch (error) {
    console.error('Get trip seats error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب معلومات المقاعد'
    });
  }
});

// @route   GET /api/trips/stats/overview
// @desc    الحصول على إحصائيات عامة للرحلات
// @access  Private (Admin only)
router.get('/stats/overview', authenticateToken, isAdmin, async (req, res) => {
  try {
    const stats = await Trip.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalTrips: { $sum: 1 },
          totalSeats: { $sum: '$totalSeats' },
          bookedSeats: { $sum: '$bookedSeats' },
          availableSeats: { $sum: '$availableSeats' },
          totalRevenue: { $sum: { $multiply: ['$price', '$bookedSeats'] } }
        }
      }
    ]);

    const statusStats = await Trip.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const vehicleTypeStats = await Trip.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$vehicleType',
          count: { $sum: 1 },
          totalSeats: { $sum: '$totalSeats' },
          bookedSeats: { $sum: '$bookedSeats' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalTrips: 0,
          totalSeats: 0,
          bookedSeats: 0,
          availableSeats: 0,
          totalRevenue: 0
        },
        statusBreakdown: statusStats,
        vehicleTypeBreakdown: vehicleTypeStats
      }
    });

  } catch (error) {
    console.error('Get trip stats error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الإحصائيات'
    });
  }
});

module.exports = router;
