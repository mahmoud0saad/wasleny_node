const mongoose = require('mongoose');

const passengerSchema = new mongoose.Schema({
  firstName: {
    type: String,
    required: [true, 'الاسم الأول للمسافر مطلوب'],
    trim: true
  },
  lastName: {
    type: String,
    required: [true, 'الاسم الأخير للمسافر مطلوب'],
    trim: true
  },
  nationalId: {
    type: String,
    required: [true, 'رقم الهوية الوطنية للمسافر مطلوب'],
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: [true, 'تاريخ الميلاد للمسافر مطلوب']
  },
  gender: {
    type: String,
    enum: ['ذكر', 'أنثى'],
    required: [true, 'الجنس مطلوب']
  },
  phone: {
    type: String,
    required: [true, 'رقم الهاتف للمسافر مطلوب'],
    trim: true
  },
  seatNumber: {
    type: String,
    required: [true, 'رقم المقعد مطلوب'],
    trim: true
  },
  specialRequirements: {
    type: String,
    trim: true,
    maxlength: [200, 'المتطلبات الخاصة لا يمكن أن تتجاوز 200 حرف']
  }
});

const bookingSchema = new mongoose.Schema({
  bookingNumber: {
    type: String,
    required: [true, 'رقم الحجز مطلوب'],
    unique: true,
    trim: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'المستخدم مطلوب']
  },
  trip: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Trip',
    required: [true, 'الرحلة مطلوبة']
  },
  passengers: [passengerSchema],
  numberOfSeats: {
    type: Number,
    required: [true, 'عدد المقاعد مطلوب'],
    min: [1, 'يجب حجز مقعد واحد على الأقل']
  },
  totalAmount: {
    type: Number,
    required: [true, 'المبلغ الإجمالي مطلوب'],
    min: [0, 'المبلغ لا يمكن أن يكون سالب']
  },
  discountAmount: {
    type: Number,
    default: 0,
    min: [0, 'مبلغ الخصم لا يمكن أن يكون سالب']
  },
  finalAmount: {
    type: Number,
    required: [true, 'المبلغ النهائي مطلوب'],
    min: [0, 'المبلغ النهائي لا يمكن أن يكون سالب']
  },
  currency: {
    type: String,
    default: 'SAR',
    enum: ['SAR', 'USD', 'EUR']
  },
  paymentStatus: {
    type: String,
    enum: ['معلق', 'مدفوع', 'مرفوض', 'مسترد'],
    default: 'معلق'
  },
  paymentMethod: {
    type: String,
    enum: ['بطاقة ائتمان', 'تحويل بنكي', 'محفظة إلكترونية', 'نقدي'],
    required: function() {
      return this.paymentStatus === 'مدفوع';
    }
  },
  paymentDate: {
    type: Date,
    default: null
  },
  bookingStatus: {
    type: String,
    enum: ['مؤكد', 'في الانتظار', 'ملغي', 'مكتمل'],
    default: 'في الانتظار'
  },
  confirmationDate: {
    type: Date,
    default: null
  },
  cancellationDate: {
    type: Date,
    default: null
  },
  cancellationReason: {
    type: String,
    trim: true,
    maxlength: [200, 'سبب الإلغاء لا يمكن أن يتجاوز 200 حرف']
  },
  refundAmount: {
    type: Number,
    default: 0,
    min: [0, 'مبلغ الاسترداد لا يمكن أن يكون سالب']
  },
  specialRequests: {
    type: String,
    trim: true,
    maxlength: [500, 'الطلبات الخاصة لا يمكن أن تتجاوز 500 حرف']
  },
  notes: {
    type: String,
    trim: true,
    maxlength: [500, 'الملاحظات لا يمكن أن تتجاوز 500 حرف']
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Virtual for passenger count
bookingSchema.virtual('passengerCount').get(function() {
  return this.passengers.length;
});

// Virtual for isConfirmed
bookingSchema.virtual('isConfirmed').get(function() {
  return this.bookingStatus === 'مؤكد';
});

// Virtual for isCancelled
bookingSchema.virtual('isCancelled').get(function() {
  return this.bookingStatus === 'ملغي';
});

// Virtual for isCompleted
bookingSchema.virtual('isCompleted').get(function() {
  return this.bookingStatus === 'مكتمل';
});

// Virtual for canBeCancelled (within 24 hours of departure)
bookingSchema.virtual('canBeCancelled').get(function() {
  if (!this.trip || !this.trip.departureTime) return false;
  
  const departureTime = new Date(this.trip.departureTime);
  const now = new Date();
  const timeDiff = departureTime.getTime() - now.getTime();
  const hoursDiff = timeDiff / (1000 * 3600);
  
  return hoursDiff >= 24;
});

// Pre-save middleware to calculate final amount
bookingSchema.pre('save', function(next) {
  if (this.totalAmount && this.discountAmount) {
    this.finalAmount = this.totalAmount - this.discountAmount;
  }
  next();
});

// Static method to find user bookings
bookingSchema.statics.findByUser = function(userId, status = null) {
  const query = { user: userId, isActive: true };
  if (status) {
    query.bookingStatus = status;
  }
  
  return this.find(query)
    .populate('trip', 'tripNumber departureCity arrivalCity departureTime arrivalTime vehicleType')
    .sort({ createdAt: -1 });
};

// Static method to find trip bookings
bookingSchema.statics.findByTrip = function(tripId) {
  return this.find({ trip: tripId, isActive: true })
    .populate('user', 'firstName lastName email phone')
    .sort({ createdAt: 1 });
};

// Method to confirm booking
bookingSchema.methods.confirm = function() {
  if (this.bookingStatus !== 'في الانتظار') {
    throw new Error('لا يمكن تأكيد الحجز إلا إذا كان في الانتظار');
  }
  
  this.bookingStatus = 'مؤكد';
  this.confirmationDate = new Date();
  
  return this.save();
};

// Method to cancel booking
bookingSchema.methods.cancel = function(reason = '') {
  if (this.bookingStatus === 'ملغي') {
    throw new Error('الحجز ملغي بالفعل');
  }
  
  if (this.bookingStatus === 'مكتمل') {
    throw new Error('لا يمكن إلغاء رحلة مكتملة');
  }
  
  this.bookingStatus = 'ملغي';
  this.cancellationDate = new Date();
  this.cancellationReason = reason;
  
  // Calculate refund based on cancellation time
  if (this.trip && this.trip.departureTime) {
    const departureTime = new Date(this.trip.departureTime);
    const now = new Date();
    const timeDiff = departureTime.getTime() - now.getTime();
    const hoursDiff = timeDiff / (1000 * 3600);
    
    if (hoursDiff >= 48) {
      // Full refund if cancelled 48+ hours before departure
      this.refundAmount = this.finalAmount;
    } else if (hoursDiff >= 24) {
      // 50% refund if cancelled 24-48 hours before departure
      this.refundAmount = this.finalAmount * 0.5;
    } else {
      // No refund if cancelled less than 24 hours before departure
      this.refundAmount = 0;
    }
  }
  
  return this.save();
};

// Method to complete booking
bookingSchema.methods.complete = function() {
  if (this.bookingStatus !== 'مؤكد') {
    throw new Error('لا يمكن إكمال الحجز إلا إذا كان مؤكد');
  }
  
  this.bookingStatus = 'مكتمل';
  
  return this.save();
};

module.exports = mongoose.model('Booking', bookingSchema);
