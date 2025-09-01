const mongoose = require('mongoose');

const tripSchema = new mongoose.Schema({
  tripNumber: {
    type: String,
    required: [true, 'رقم الرحلة مطلوب'],
    unique: true,
    trim: true
  },
  departureCity: {
    type: String,
    required: [true, 'مدينة المغادرة مطلوبة'],
    trim: true
  },
  arrivalCity: {
    type: String,
    required: [true, 'مدينة الوصول مطلوبة'],
    trim: true
  },
  departureStation: {
    type: String,
    required: [true, 'محطة المغادرة مطلوبة'],
    trim: true
  },
  arrivalStation: {
    type: String,
    required: [true, 'محطة الوصول مطلوبة'],
    trim: true
  },
  departureTime: {
    type: Date,
    required: [true, 'وقت المغادرة مطلوب']
  },
  arrivalTime: {
    type: Date,
    required: [true, 'وقت الوصول مطلوب']
  },
  duration: {
    type: Number, // in minutes
    required: true
  },
  distance: {
    type: Number, // in kilometers
    required: true
  },
  vehicleType: {
    type: String,
    enum: ['باص', 'قطار', 'طائرة', 'سفينة'],
    required: [true, 'نوع المركبة مطلوب']
  },
  vehicleNumber: {
    type: String,
    required: [true, 'رقم المركبة مطلوب'],
    trim: true
  },
  totalSeats: {
    type: Number,
    required: [true, 'إجمالي المقاعد مطلوب'],
    min: [1, 'يجب أن يكون عدد المقاعد 1 على الأقل']
  },
  availableSeats: {
    type: Number,
    required: true,
    min: [0, 'المقاعد المتاحة لا يمكن أن تكون سالبة']
  },
  bookedSeats: {
    type: Number,
    default: 0,
    min: [0, 'المقاعد المحجوزة لا يمكن أن تكون سالبة']
  },
  price: {
    type: Number,
    required: [true, 'السعر مطلوب'],
    min: [0, 'السعر لا يمكن أن يكون سالب']
  },
  currency: {
    type: String,
    default: 'SAR',
    enum: ['SAR', 'USD', 'EUR']
  },
  discount: {
    type: Number,
    default: 0,
    min: [0, 'الخصم لا يمكن أن يكون سالب'],
    max: [100, 'الخصم لا يمكن أن يتجاوز 100%']
  },
  status: {
    type: String,
    enum: ['مجدول', 'في الطريق', 'مكتمل', 'ملغي', 'متأخر'],
    default: 'مجدول'
  },
  driver: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: function() {
      return this.vehicleType === 'باص';
    }
  },
  amenities: [{
    type: String,
    enum: ['واي فاي', 'تكييف', 'تلفاز', 'مقاعد مريحة', 'مطعم', 'حمامات', 'مقاعد للأطفال']
  }],
  restrictions: [{
    type: String,
    enum: ['لا يسمح بالحيوانات', 'لا يسمح بالتدخين', 'لا يسمح بالطعام', 'مقاعد محددة للنساء']
  }],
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

// Virtual for final price after discount
tripSchema.virtual('finalPrice').get(function() {
  if (this.discount > 0) {
    return this.price * (1 - this.discount / 100);
  }
  return this.price;
});

// Virtual for occupancy percentage
tripSchema.virtual('occupancyPercentage').get(function() {
  if (this.totalSeats === 0) return 0;
  return Math.round((this.bookedSeats / this.totalSeats) * 100);
});

// Virtual for isFull
tripSchema.virtual('isFull').get(function() {
  return this.availableSeats === 0;
});

// Virtual for isAlmostFull (80% or more)
tripSchema.virtual('isAlmostFull').get(function() {
  return this.occupancyPercentage >= 80;
});

// Pre-save middleware to calculate duration and update available seats
tripSchema.pre('save', function(next) {
  // Calculate duration in minutes
  if (this.departureTime && this.arrivalTime) {
    this.duration = Math.round((this.arrivalTime - this.departureTime) / (1000 * 60));
  }
  
  // Update available seats
  this.availableSeats = this.totalSeats - this.bookedSeats;
  
  next();
});

// Static method to find available trips
tripSchema.statics.findAvailable = function(criteria = {}) {
  return this.find({
    ...criteria,
    isActive: true,
    status: { $in: ['مجدول', 'في الطريق'] },
    availableSeats: { $gt: 0 }
  });
};

// Static method to find trips by route
tripSchema.statics.findByRoute = function(departureCity, arrivalCity, date) {
  const startOfDay = new Date(date);
  startOfDay.setHours(0, 0, 0, 0);
  
  const endOfDay = new Date(date);
  endOfDay.setHours(23, 59, 59, 999);
  
  return this.find({
    departureCity,
    arrivalCity,
    departureTime: { $gte: startOfDay, $lte: endOfDay },
    isActive: true,
    availableSeats: { $gt: 0 }
  }).sort({ departureTime: 1 });
};

// Method to book seats
tripSchema.methods.bookSeats = function(seatCount) {
  if (this.availableSeats < seatCount) {
    throw new Error('لا توجد مقاعد كافية متاحة');
  }
  
  this.bookedSeats += seatCount;
  this.availableSeats = this.totalSeats - this.bookedSeats;
  
  return this.save();
};

// Method to cancel seats
tripSchema.methods.cancelSeats = function(seatCount) {
  if (this.bookedSeats < seatCount) {
    throw new Error('لا يمكن إلغاء مقاعد أكثر من المحجوزة');
  }
  
  this.bookedSeats -= seatCount;
  this.availableSeats = this.totalSeats - this.bookedSeats;
  
  return this.save();
};

module.exports = mongoose.model('Trip', tripSchema);
