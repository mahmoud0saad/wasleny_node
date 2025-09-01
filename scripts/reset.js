#!/usr/bin/env node

/**
 * سكريبت مسح قاعدة البيانات
 * يستخدم لإعادة تعيين النظام للاختبار
 */

const mongoose = require('mongoose');
const config = require('../src/config');

// استيراد النماذج
const User = require('../src/models/User');
const Trip = require('../src/models/Trip');
const Booking = require('../src/models/Booking');

// دالة مسح قاعدة البيانات
async function resetDatabase() {
  try {
    console.log('🗑️ بدء مسح قاعدة البيانات...');
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    
    // التحقق من تأكيد المسح
    if (!process.argv.includes('--force')) {
      console.log('⚠️ تحذير: هذا الإجراء سيحذف جميع البيانات!');
      console.log('💡 استخدم --force لتأكيد المسح');
      process.exit(1);
    }
    
    console.log('🧹 مسح البيانات...');
    
    // مسح جميع المجموعات
    const collections = await mongoose.connection.db.listCollections().toArray();
    
    for (const collection of collections) {
      await mongoose.connection.db.dropCollection(collection.name);
      console.log(`🗑️ تم مسح: ${collection.name}`);
    }
    
    console.log('✅ تم مسح قاعدة البيانات بنجاح!');
    console.log('💡 يمكنك الآن تشغيل npm run seed لإنشاء بيانات تجريبية جديدة');
    
  } catch (error) {
    console.error('❌ خطأ في مسح قاعدة البيانات:', error);
  } finally {
    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('🔌 تم إغلاق الاتصال بقاعدة البيانات');
    process.exit(0);
  }
}

// دالة عرض الإحصائيات
async function showStats() {
  try {
    console.log('📊 عرض إحصائيات قاعدة البيانات...');
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    
    // عد المستخدمين
    const userCount = await User.countDocuments();
    console.log(`👥 المستخدمون: ${userCount}`);
    
    // عد الرحلات
    const tripCount = await Trip.countDocuments();
    console.log(`🚌 الرحلات: ${tripCount}`);
    
    // عد الحجوزات
    const bookingCount = await Booking.countDocuments();
    console.log(`🎫 الحجوزات: ${bookingCount}`);
    
    // عرض المستخدمين
    if (userCount > 0) {
      console.log('\n👥 المستخدمون:');
      const users = await User.find().select('firstName lastName email role');
      users.forEach(user => {
        console.log(`   ${user.firstName} ${user.lastName} (${user.email}) - ${user.role}`);
      });
    }
    
    // عرض الرحلات
    if (tripCount > 0) {
      console.log('\n🚌 الرحلات:');
      const trips = await Trip.find().select('tripNumber departureCity arrivalCity vehicleType');
      trips.forEach(trip => {
        console.log(`   ${trip.tripNumber}: ${trip.departureCity} → ${trip.arrivalCity} (${trip.vehicleType})`);
      });
    }
    
  } catch (error) {
    console.error('❌ خطأ في عرض الإحصائيات:', error);
  } finally {
    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('🔌 تم إغلاق الاتصال بقاعدة البيانات');
    process.exit(0);
  }
}

// معالجة الأوامر
const command = process.argv[2];

switch (command) {
  case 'reset':
    resetDatabase();
    break;
  case 'stats':
    showStats();
    break;
  default:
    console.log('🚀 Transportation Booking API - أدوات قاعدة البيانات');
    console.log('');
    console.log('📋 الأوامر المتاحة:');
    console.log('   npm run reset     - مسح قاعدة البيانات (يتطلب --force)');
    console.log('   npm run stats     - عرض إحصائيات قاعدة البيانات');
    console.log('');
    console.log('💡 أمثلة:');
    console.log('   npm run reset -- --force');
    console.log('   npm run stats');
    console.log('');
    console.log('⚠️ تحذير: احرص على عمل نسخة احتياطية قبل مسح البيانات!');
    break;
}
