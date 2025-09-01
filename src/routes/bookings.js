const express = require('express');
const Booking = require('../models/Booking');
const Trip = require('../models/Trip');
const { authenticateToken, canAccessBooking, isAdmin } = require('../middleware/auth');
const { validateBookingCreation, validateId } = require('../middleware/validation');

const router = express.Router();

// Helper function to generate unique booking number
const generateBookingNumber = () => {
  const timestamp = Date.now().toString();
  const random = Math.random().toString(36).substr(2, 5).toUpperCase();
  return `BK${timestamp}${random}`;
};

// @route   POST /api/bookings
// @desc    إنشاء حجز جديد
// @access  Private
router.post('/', authenticateToken, validateBookingCreation, async (req, res) => {
  try {
    const {
      tripId,
      passengers,
      specialRequests,
      notes
    } = req.body;

    // Check if trip exists and is available
    const trip = await Trip.findById(tripId);
    if (!trip) {
      return res.status(404).json({
        error: 'رحلة غير موجودة',
        message: 'لم يتم العثور على الرحلة المطلوبة'
      });
    }

    if (!trip.isActive) {
      return res.status(400).json({
        error: 'رحلة غير متاحة',
        message: 'هذه الرحلة غير متاحة للحجز'
      });
    }

    // Check if trip has enough available seats
    if (trip.availableSeats < passengers.length) {
      return res.status(400).json({
        error: 'مقاعد غير كافية',
        message: `لا توجد مقاعد كافية متاحة. المقاعد المتاحة: ${trip.availableSeats}`
      });
    }

    // Check if trip departure time is in the future
    if (new Date(trip.departureTime) <= new Date()) {
      return res.status(400).json({
        error: 'رحلة منتهية',
        message: 'لا يمكن الحجز في رحلة منتهية'
      });
    }

    // Calculate total amount
    const totalAmount = trip.price * passengers.length;
    const discountAmount = (totalAmount * trip.discount) / 100;
    const finalAmount = totalAmount - discountAmount;

    // Create new booking
    const booking = new Booking({
      bookingNumber: generateBookingNumber(),
      user: req.user._id,
      trip: tripId,
      passengers,
      numberOfSeats: passengers.length,
      totalAmount,
      discountAmount,
      finalAmount,
      currency: trip.currency,
      specialRequests,
      notes
    });

    await booking.save();

    // Update trip seats
    await trip.bookSeats(passengers.length);

    // Populate trip and user info
    await booking.populate([
      { path: 'trip', select: 'tripNumber departureCity arrivalCity departureTime arrivalTime vehicleType' },
      { path: 'user', select: 'firstName lastName email phone' }
    ]);

    res.status(201).json({
      success: true,
      message: 'تم إنشاء الحجز بنجاح',
      data: {
        booking
      }
    });

  } catch (error) {
    console.error('Create booking error:', error);
    res.status(500).json({
      error: 'خطأ في إنشاء الحجز',
      message: 'حدث خطأ أثناء إنشاء الحجز'
    });
  }
});

// @route   GET /api/bookings
// @desc    الحصول على حجوزات المستخدم
// @access  Private
router.get('/', authenticateToken, async (req, res) => {
  try {
    const { status, page = 1, limit = 20 } = req.query;
    
    // Build query
    const query = { user: req.user._id, isActive: true };
    if (status) {
      query.bookingStatus = status;
    }

    // Calculate pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Get bookings
    const bookings = await Booking.find(query)
      .populate('trip', 'tripNumber departureCity arrivalCity departureTime arrivalTime vehicleType')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count
    const total = await Booking.countDocuments(query);

    // Calculate pagination info
    const totalPages = Math.ceil(total / parseInt(limit));
    const hasNextPage = page < totalPages;
    const hasPrevPage = page > 1;

    res.json({
      success: true,
      data: {
        bookings,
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
    console.error('Get user bookings error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الحجوزات'
    });
  }
});

// @route   GET /api/bookings/:id
// @desc    الحصول على حجز محدد
// @access  Private
router.get('/:id', authenticateToken, canAccessBooking, async (req, res) => {
  try {
    const booking = await Booking.findById(req.params.id)
      .populate([
        { path: 'trip', select: 'tripNumber departureCity arrivalCity departureStation arrivalStation departureTime arrivalTime vehicleType amenities restrictions' },
        { path: 'user', select: 'firstName lastName email phone' }
      ])
      .lean();

    res.json({
      success: true,
      data: {
        booking
      }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب بيانات الحجز'
    });
  }
});

// @route   PATCH /api/bookings/:id/confirm
// @desc    تأكيد الحجز
// @access  Private (Admin only)
router.patch('/:id/confirm', authenticateToken, isAdmin, canAccessBooking, async (req, res) => {
  try {
    await req.booking.confirm();

    res.json({
      success: true,
      message: 'تم تأكيد الحجز بنجاح',
      data: {
        booking: req.booking
      }
    });

  } catch (error) {
    console.error('Confirm booking error:', error);
    res.status(400).json({
      error: 'خطأ في التأكيد',
      message: error.message
    });
  }
});

// @route   PATCH /api/bookings/:id/cancel
// @desc    إلغاء الحجز
// @access  Private
router.patch('/:id/cancel', authenticateToken, canAccessBooking, async (req, res) => {
  try {
    const { reason } = req.body;

    // Check if booking can be cancelled
    if (!req.booking.canBeCancelled) {
      return res.status(400).json({
        error: 'لا يمكن إلغاء الحجز',
        message: 'لا يمكن إلغاء الحجز قبل 24 ساعة من موعد المغادرة'
      });
    }

    await req.booking.cancel(reason);

    // Update trip seats
    const trip = await Trip.findById(req.booking.trip);
    if (trip) {
      await trip.cancelSeats(req.booking.numberOfSeats);
    }

    res.json({
      success: true,
      message: 'تم إلغاء الحجز بنجاح',
      data: {
        booking: req.booking
      }
    });

  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(400).json({
      error: 'خطأ في الإلغاء',
      message: error.message
    });
  }
});

// @route   PATCH /api/bookings/:id/complete
// @desc    إكمال الحجز
// @access  Private (Admin only)
router.patch('/:id/complete', authenticateToken, isAdmin, canAccessBooking, async (req, res) => {
  try {
    await req.booking.complete();

    res.json({
      success: true,
      message: 'تم إكمال الحجز بنجاح',
      data: {
        booking: req.booking
      }
    });

  } catch (error) {
    console.error('Complete booking error:', error);
    res.status(400).json({
      error: 'خطأ في الإكمال',
      message: error.message
    });
  }
});

// @route   PATCH /api/bookings/:id/payment
// @desc    تحديث حالة الدفع
// @access  Private (Admin only)
router.patch('/:id/payment', authenticateToken, isAdmin, canAccessBooking, async (req, res) => {
  try {
    const { paymentStatus, paymentMethod } = req.body;

    if (!paymentStatus) {
      return res.status(400).json({
        error: 'حالة دفع مطلوبة',
        message: 'يرجى تحديد حالة الدفع'
      });
    }

    const validPaymentStatuses = ['معلق', 'مدفوع', 'مرفوض', 'مسترد'];
    if (!validPaymentStatuses.includes(paymentStatus)) {
      return res.status(400).json({
        error: 'حالة دفع غير صحيحة',
        message: 'حالة الدفع المحددة غير صحيحة'
      });
    }

    // Update payment status
    req.booking.paymentStatus = paymentStatus;
    
    if (paymentStatus === 'مدفوع') {
      if (!paymentMethod) {
        return res.status(400).json({
          error: 'طريقة دفع مطلوبة',
          message: 'يرجى تحديد طريقة الدفع'
        });
      }
      
      req.booking.paymentMethod = paymentMethod;
      req.booking.paymentDate = new Date();
    }

    await req.booking.save();

    res.json({
      success: true,
      message: 'تم تحديث حالة الدفع بنجاح',
      data: {
        booking: req.booking
      }
    });

  } catch (error) {
    console.error('Update payment status error:', error);
    res.status(500).json({
      error: 'خطأ في التحديث',
      message: 'حدث خطأ أثناء تحديث حالة الدفع'
    });
  }
});

// @route   DELETE /api/bookings/:id
// @desc    حذف الحجز
// @access  Private (Admin only)
router.delete('/:id', authenticateToken, isAdmin, canAccessBooking, async (req, res) => {
  try {
    // Check if booking can be deleted
    if (req.booking.bookingStatus === 'مكتمل') {
      return res.status(400).json({
        error: 'لا يمكن حذف الحجز',
        message: 'لا يمكن حذف حجز مكتمل'
      });
    }

    // Soft delete
    req.booking.isActive = false;
    await req.booking.save();

    // Update trip seats if booking was confirmed
    if (req.booking.bookingStatus === 'مؤكد') {
      const trip = await Trip.findById(req.booking.trip);
      if (trip) {
        await trip.cancelSeats(req.booking.numberOfSeats);
      }
    }

    res.json({
      success: true,
      message: 'تم حذف الحجز بنجاح'
    });

  } catch (error) {
    console.error('Delete booking error:', error);
    res.status(500).json({
      error: 'خطأ في الحذف',
      message: 'حدث خطأ أثناء حذف الحجز'
    });
  }
});

// @route   GET /api/bookings/stats/overview
// @desc    الحصول على إحصائيات الحجوزات
// @access  Private (Admin only)
router.get('/stats/overview', authenticateToken, isAdmin, async (req, res) => {
  try {
    const stats = await Booking.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: null,
          totalBookings: { $sum: 1 },
          totalPassengers: { $sum: '$numberOfSeats' },
          totalRevenue: { $sum: '$finalAmount' },
          totalRefunds: { $sum: '$refundAmount' }
        }
      }
    ]);

    const statusStats = await Booking.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$bookingStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$finalAmount' }
        }
      }
    ]);

    const paymentStats = await Booking.aggregate([
      { $match: { isActive: true } },
      {
        $group: {
          _id: '$paymentStatus',
          count: { $sum: 1 },
          totalAmount: { $sum: '$finalAmount' }
        }
      }
    ]);

    res.json({
      success: true,
      data: {
        overview: stats[0] || {
          totalBookings: 0,
          totalPassengers: 0,
          totalRevenue: 0,
          totalRefunds: 0
        },
        statusBreakdown: statusStats,
        paymentBreakdown: paymentStats
      }
    });

  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({
      error: 'خطأ في الخادم',
      message: 'حدث خطأ أثناء جلب الإحصائيات'
    });
  }
});

module.exports = router;
