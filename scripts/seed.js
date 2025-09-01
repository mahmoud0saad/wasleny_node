#!/usr/bin/env node

/**
 * سكريبت إنشاء بيانات تجريبية لقاعدة البيانات
 * يستخدم لاختبار النظام مع بيانات واقعية
 */

const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const config = require('../src/config');

// استيراد النماذج
const User = require('../src/models/User');
const Trip = require('../src/models/Trip');
const Booking = require('../src/models/Booking');

// بيانات تجريبية
const sampleUsers = [
  {
    firstName: 'أحمد',
    lastName: 'محمد',
    email: 'ahmed@example.com',
    phone: '0501234567',
    password: 'Password123',
    nationalId: '1234567890',
    dateOfBirth: '1990-01-01',
    gender: 'ذكر',
    role: 'admin'
  },
  {
    firstName: 'فاطمة',
    lastName: 'علي',
    email: 'fatima@example.com',
    phone: '0502345678',
    password: 'Password123',
    nationalId: '2345678901',
    dateOfBirth: '1992-05-15',
    gender: 'أنثى',
    role: 'driver'
  },
  {
    firstName: 'محمد',
    lastName: 'عبدالله',
    email: 'mohammed@example.com',
    phone: '0503456789',
    password: 'Password123',
    nationalId: '3456789012',
    dateOfBirth: '1988-12-20',
    gender: 'ذكر',
    role: 'user'
  },
  {
    firstName: 'سارة',
    lastName: 'أحمد',
    email: 'sara@example.com',
    phone: '0504567890',
    password: 'Password123',
    nationalId: '4567890123',
    dateOfBirth: '1995-08-10',
    gender: 'أنثى',
    role: 'user'
  }
];

const sampleTrips = [
  {
    tripNumber: 'TR001',
    departureCity: 'الرياض',
    arrivalCity: 'جدة',
    departureStation: 'محطة الرياض المركزية',
    arrivalStation: 'محطة جدة المركزية',
    departureTime: new Date(Date.now() + 24 * 60 * 60 * 1000), // غداً
    arrivalTime: new Date(Date.now() + 24 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000), // غداً + 4 ساعات
    distance: 950,
    vehicleType: 'باص',
    vehicleNumber: 'BUS001',
    totalSeats: 50,
    price: 150,
    amenities: ['واي فاي', 'تكييف', 'مقاعد مريحة'],
    restrictions: ['لا يسمح بالتدخين']
  },
  {
    tripNumber: 'TR002',
    departureCity: 'جدة',
    arrivalCity: 'الرياض',
    departureStation: 'محطة جدة المركزية',
    arrivalStation: 'محطة الرياض المركزية',
    departureTime: new Date(Date.now() + 48 * 60 * 60 * 1000), // بعد يومين
    arrivalTime: new Date(Date.now() + 48 * 60 * 60 * 1000 + 4 * 60 * 60 * 1000),
    distance: 950,
    vehicleType: 'باص',
    vehicleNumber: 'BUS002',
    totalSeats: 45,
    price: 140,
    amenities: ['واي فاي', 'تكييف'],
    restrictions: ['لا يسمح بالتدخين', 'لا يسمح بالطعام']
  },
  {
    tripNumber: 'TR003',
    departureCity: 'الرياض',
    arrivalCity: 'الدمام',
    departureStation: 'محطة الرياض المركزية',
    arrivalStation: 'محطة الدمام المركزية',
    departureTime: new Date(Date.now() + 72 * 60 * 60 * 1000), // بعد 3 أيام
    arrivalTime: new Date(Date.now() + 72 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
    distance: 400,
    vehicleType: 'قطار',
    vehicleNumber: 'TRAIN001',
    totalSeats: 200,
    price: 80,
    amenities: ['واي فاي', 'تكييف', 'مطعم', 'مقاعد مريحة'],
    restrictions: ['لا يسمح بالحيوانات']
  },
  {
    tripNumber: 'TR004',
    departureCity: 'الدمام',
    arrivalCity: 'الرياض',
    departureStation: 'محطة الدمام المركزية',
    arrivalStation: 'محطة الرياض المركزية',
    departureTime: new Date(Date.now() + 96 * 60 * 60 * 1000), // بعد 4 أيام
    arrivalTime: new Date(Date.now() + 96 * 60 * 60 * 1000 + 3 * 60 * 60 * 1000),
    distance: 400,
    vehicleType: 'قطار',
    vehicleNumber: 'TRAIN002',
    totalSeats: 200,
    price: 80,
    amenities: ['واي فاي', 'تكييف', 'مطعم'],
    restrictions: ['لا يسمح بالحيوانات', 'لا يسمح بالتدخين']
  }
];

// دالة إنشاء مستخدم
async function createUser(userData) {
  try {
    // التحقق من وجود المستخدم
    const existingUser = await User.findOne({
      $or: [{ email: userData.email }, { nationalId: userData.nationalId }]
    });

    if (existingUser) {
      console.log(`⚠️ المستخدم موجود بالفعل: ${userData.email}`);
      return existingUser;
    }

    // إنشاء المستخدم
    const user = new User(userData);
    await user.save();
    
    console.log(`✅ تم إنشاء المستخدم: ${user.email} (${user.role})`);
    return user;
  } catch (error) {
    console.error(`❌ خطأ في إنشاء المستخدم ${userData.email}:`, error.message);
    return null;
  }
}

// دالة إنشاء رحلة
async function createTrip(tripData, driverId) {
  try {
    // التحقق من وجود الرحلة
    const existingTrip = await Trip.findOne({ tripNumber: tripData.tripNumber });

    if (existingTrip) {
      console.log(`⚠️ الرحلة موجودة بالفعل: ${tripData.tripNumber}`);
      return existingTrip;
    }

    // إضافة السائق إذا كان نوع المركبة باص
    if (tripData.vehicleType === 'باص' && driverId) {
      tripData.driver = driverId;
    }

    // إنشاء الرحلة
    const trip = new Trip(tripData);
    await trip.save();
    
    console.log(`✅ تم إنشاء الرحلة: ${trip.tripNumber} (${trip.departureCity} → ${trip.arrivalCity})`);
    return trip;
  } catch (error) {
    console.error(`❌ خطأ في إنشاء الرحلة ${tripData.tripNumber}:`, error.message);
    return null;
  }
}

// دالة إنشاء حجز تجريبي
async function createSampleBooking(userId, tripId) {
  try {
    const bookingData = {
      bookingNumber: `BK${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      user: userId,
      trip: tripId,
      passengers: [
        {
          firstName: 'أحمد',
          lastName: 'محمد',
          nationalId: '1234567890',
          dateOfBirth: new Date('1990-01-01'),
          gender: 'ذكر',
          phone: '0501234567',
          seatNumber: 'A1'
        }
      ],
      numberOfSeats: 1,
      totalAmount: 150,
      discountAmount: 0,
      finalAmount: 150,
      currency: 'SAR',
      paymentStatus: 'مدفوع',
      paymentMethod: 'بطاقة ائتمان',
      paymentDate: new Date(),
      bookingStatus: 'مؤكد',
      confirmationDate: new Date(),
      specialRequests: 'مقعد بجانب النافذة',
      notes: 'حجز تجريبي'
    };

    const booking = new Booking(bookingData);
    await booking.save();
    
    console.log(`✅ تم إنشاء الحجز: ${booking.bookingNumber}`);
    return booking;
  } catch (error) {
    console.error('❌ خطأ في إنشاء الحجز:', error.message);
    return null;
  }
}

// الدالة الرئيسية
async function seedDatabase() {
  try {
    console.log('🌱 بدء إنشاء البيانات التجريبية...');
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    
    // مسح البيانات الموجودة (اختياري)
    if (process.argv.includes('--reset')) {
      console.log('🗑️ مسح البيانات الموجودة...');
      await User.deleteMany({});
      await Trip.deleteMany({});
      await Booking.deleteMany({});
      console.log('✅ تم مسح البيانات');
    }
    
    // إنشاء المستخدمين
    console.log('\n👥 إنشاء المستخدمين...');
    const users = [];
    for (const userData of sampleUsers) {
      const user = await createUser(userData);
      if (user) {
        users.push(user);
      }
    }
    
    // العثور على السائق
    const driver = users.find(user => user.role === 'driver');
    
    // إنشاء الرحلات
    console.log('\n🚌 إنشاء الرحلات...');
    const trips = [];
    for (const tripData of sampleTrips) {
      const trip = await createTrip(tripData, driver?._id);
      if (trip) {
        trips.push(trip);
      }
    }
    
    // إنشاء حجز تجريبي
    if (users.length > 0 && trips.length > 0) {
      console.log('\n🎫 إنشاء حجز تجريبي...');
      const regularUser = users.find(user => user.role === 'user');
      if (regularUser) {
        await createSampleBooking(regularUser._id, trips[0]._id);
      }
    }
    
    console.log('\n🎉 تم إنشاء البيانات التجريبية بنجاح!');
    console.log(`📊 الإحصائيات:`);
    console.log(`   👥 المستخدمون: ${users.length}`);
    console.log(`   🚌 الرحلات: ${trips.length}`);
    
    // عرض معلومات المستخدمين
    console.log('\n👥 معلومات المستخدمين:');
    users.forEach(user => {
      console.log(`   ${user.role.toUpperCase()}: ${user.email} (${user.firstName} ${user.lastName})`);
    });
    
    // عرض معلومات الرحلات
    console.log('\n🚌 معلومات الرحلات:');
    trips.forEach(trip => {
      console.log(`   ${trip.tripNumber}: ${trip.departureCity} → ${trip.arrivalCity} (${trip.vehicleType})`);
    });
    
  } catch (error) {
    console.error('❌ خطأ في إنشاء البيانات التجريبية:', error);
  } finally {
    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('\n🔌 تم إغلاق الاتصال بقاعدة البيانات');
    process.exit(0);
  }
}

// تشغيل السكريبت
if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
