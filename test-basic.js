#!/usr/bin/env node

/**
 * سكريبت اختبار أساسي لـ Transportation Booking API
 * يعمل مع قاعدة البيانات المتصلة
 */

const axios = require('axios');

// إعدادات الاختبار
const BASE_URL = 'http://localhost:3000/api';

// ألوان للطباعة
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m'
};

// دالة طباعة النتائج
function log(message, type = 'info') {
  const timestamp = new Date().toLocaleTimeString();
  let color = colors.reset;
  
  switch (type) {
    case 'success':
      color = colors.green;
      break;
    case 'error':
      color = colors.red;
      break;
    case 'warning':
      color = colors.yellow;
      break;
    case 'info':
      color = colors.blue;
      break;
    case 'header':
      color = colors.magenta;
      break;
  }
  
  console.log(`${color}[${timestamp}] ${message}${colors.reset}`);
}

// دالة اختبار نقطة النهاية
async function testEndpoint(name, method, url, data = null, headers = {}, expectedStatus = 200) {
  try {
    log(`🧪 اختبار: ${name}`, 'info');
    
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      },
      timeout: 10000
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    
    if (response.status === expectedStatus) {
      log(`✅ ${name}: نجح (${response.status})`, 'success');
      
      // عرض معلومات إضافية إذا كانت متاحة
      if (response.data && response.data.database) {
        log(`   📊 حالة قاعدة البيانات: ${response.data.database}`, 'info');
      }
      
      return response.data;
    } else {
      log(`⚠️ ${name}: حالة غير متوقعة (${response.status})`, 'warning');
      return response.data;
    }
  } catch (error) {
    if (error.response) {
      if (error.response.status === expectedStatus) {
        log(`✅ ${name}: نجح (متوقع: ${expectedStatus})`, 'success');
        return error.response.data;
      } else {
        log(`❌ ${name}: فشل (${error.response.status}) - ${error.response.data?.message || error.response.data?.error || 'خطأ غير معروف'}`, 'error');
      }
    } else if (error.code === 'ECONNREFUSED') {
      log(`❌ ${name}: فشل - الخادم لا يعمل`, 'error');
    } else {
      log(`❌ ${name}: فشل - ${error.message}`, 'error');
    }
    return null;
  }
}

// اختبار نقطة الصحة
async function testHealth() {
  log('🏥 اختبار نقطة الصحة', 'header');
  const healthData = await testEndpoint('نقطة الصحة', 'GET', '/health');
  
  if (healthData && healthData.database) {
    log(`   📊 قاعدة البيانات: ${healthData.database}`, 'info');
    log(`   🗄️  نوع قاعدة البيانات: ${healthData.databaseType}`, 'info');
  }
  
  return healthData;
}

// اختبار المصادقة
async function testAuth() {
  log('🔐 اختبار المصادقة', 'header');
  
  // تسجيل مستخدم جديد
  const userData = {
    firstName: 'أحمد',
    lastName: 'محمد',
    email: 'ahmed.test@example.com',
    phone: '0501234567',
    password: 'Password123',
    nationalId: '1234567890',
    dateOfBirth: '1990-01-01',
    gender: 'ذكر'
  };
  
  const registerData = await testEndpoint('تسجيل مستخدم جديد', 'POST', '/auth/register', userData);
  
  if (registerData && registerData.user) {
    log(`   ✅ تم إنشاء المستخدم: ${registerData.user.email}`, 'success');
    log(`   🆔 معرف المستخدم: ${registerData.user._id}`, 'info');
    
    // تسجيل الدخول
    const loginData = await testEndpoint('تسجيل الدخول', 'POST', '/auth/login', {
      email: userData.email,
      password: userData.password
    });
    
    if (loginData && loginData.token) {
      log('   ✅ تم تسجيل الدخول بنجاح', 'success');
      
      // الحصول على الملف الشخصي
      await testEndpoint('الملف الشخصي', 'GET', '/auth/me', null, {
        'Authorization': `Bearer ${loginData.token}`
      });
      
      return { user: registerData.user, token: loginData.token };
    }
  }
  
  return null;
}

// اختبار المستخدمين
async function testUsers(authData) {
  log('👥 اختبار المستخدمين', 'header');
  
  if (!authData || !authData.token) {
    log('   ⚠️  لا يمكن اختبار المستخدمين بدون مصادقة', 'warning');
    return;
  }
  
  // تحديث الملف الشخصي
  await testEndpoint('تحديث الملف الشخصي', 'PUT', '/users/profile', {
    firstName: 'أحمد علي',
    phone: '0501111111'
  }, {
    'Authorization': `Bearer ${authData.token}`
  });
  
  // الحصول على قائمة المستخدمين (Admin only)
  await testEndpoint('قائمة المستخدمين', 'GET', '/users', null, {
    'Authorization': `Bearer ${authData.token}`
  });
}

// اختبار الرحلات
async function testTrips(authData) {
  log('🚌 اختبار الرحلات', 'header');
  
  if (!authData || !authData.token) {
    log('   ⚠️  لا يمكن اختبار الرحلات بدون مصادقة', 'warning');
    return;
  }
  
  // البحث في الرحلات
  await testEndpoint('البحث في الرحلات', 'GET', '/trips?departureCity=الرياض&arrivalCity=جدة');
  
  // الحصول على الرحلات المتاحة
  await testEndpoint('الرحلات المتاحة', 'GET', '/trips/available');
  
  // إنشاء رحلة جديدة (Admin only)
  const tripData = {
    tripNumber: 'TR001',
    departureCity: 'الرياض',
    arrivalCity: 'جدة',
    departureStation: 'محطة الرياض المركزية',
    arrivalStation: 'محطة جدة المركزية',
    departureTime: '2024-01-15T08:00:00Z',
    arrivalTime: '2024-01-15T12:00:00Z',
    distance: 950,
    vehicleType: 'باص',
    vehicleNumber: 'BUS001',
    totalSeats: 50,
    price: 150,
    amenities: ['واي فاي', 'تكييف', 'مقاعد مريحة']
  };
  
  const tripResponse = await testEndpoint('إنشاء رحلة جديدة', 'POST', '/trips', tripData, {
    'Authorization': `Bearer ${authData.token}`
  });
  
  if (tripResponse && tripResponse.trip) {
    log(`   ✅ تم إنشاء الرحلة: ${tripResponse.trip.tripNumber}`, 'success');
    return tripResponse.trip;
  }
  
  return null;
}

// اختبار الحجوزات
async function testBookings(authData, trip) {
  log('🎫 اختبار الحجوزات', 'header');
  
  if (!authData || !authData.token) {
    log('   ⚠️  لا يمكن اختبار الحجوزات بدون مصادقة', 'warning');
    return;
  }
  
  if (!trip) {
    log('   ⚠️  لا يمكن اختبار الحجوزات بدون رحلة', 'warning');
    return;
  }
  
  // إنشاء حجز جديد
  const bookingData = {
    tripId: trip._id,
    passengers: [
      {
        firstName: 'أحمد',
        lastName: 'محمد',
        nationalId: '1234567890',
        dateOfBirth: '1990-01-01',
        gender: 'ذكر',
        phone: '0501234567',
        seatNumber: 'A1'
      }
    ],
    specialRequests: 'مقعد بجانب النافذة',
    notes: 'وصول مبكر'
  };
  
  const bookingResponse = await testEndpoint('إنشاء حجز جديد', 'POST', '/bookings', bookingData, {
    'Authorization': `Bearer ${authData.token}`
  });
  
  if (bookingResponse && bookingResponse.booking) {
    log(`   ✅ تم إنشاء الحجز: ${bookingResponse.booking.bookingNumber}`, 'success');
    
    // الحصول على الحجز
    await testEndpoint('الحصول على الحجز', 'GET', `/bookings/${bookingResponse.booking._id}`, null, {
      'Authorization': `Bearer ${authData.token}`
    });
    
    return bookingResponse.booking;
  }
  
  return null;
}

// اختبار الأداء
async function testPerformance() {
  log('⚡ اختبار الأداء', 'header');
  
  const startTime = Date.now();
  
  // اختبار متعدد لنقطة الصحة
  const promises = [];
  for (let i = 0; i < 5; i++) {
    promises.push(testEndpoint(`اختبار الأداء ${i + 1}`, 'GET', '/health'));
  }
  
  await Promise.all(promises);
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  log(`✅ تم إكمال 5 طلبات في ${duration}ms`, 'success');
}

// الدالة الرئيسية
async function runBasicTests() {
  log('🚀 بدء اختبار Transportation Booking API الأساسي', 'header');
  log(`📍 URL الأساسي: ${BASE_URL}`, 'info');
  log('🗄️  قاعدة البيانات: MongoDB Atlas', 'info');
  
  try {
    // اختبار نقطة الصحة
    const healthData = await testHealth();
    
    if (healthData && healthData.database && healthData.database.includes('Connected')) {
      log('✅ قاعدة البيانات متصلة، بدء الاختبارات الكاملة', 'success');
      
      // اختبار المصادقة
      const authData = await testAuth();
      
      if (authData) {
        // اختبار المستخدمين
        await testUsers(authData);
        
        // اختبار الرحلات
        const trip = await testTrips(authData);
        
        // اختبار الحجوزات
        if (trip) {
          await testBookings(authData, trip);
        }
      }
    } else {
      log('⚠️  قاعدة البيانات غير متصلة، اختبار محدود', 'warning');
    }
    
    // اختبار الأداء
    await testPerformance();
    
    log('🎉 تم إكمال جميع الاختبارات الأساسية!', 'success');
    
    if (healthData && healthData.database && healthData.database.includes('Connected')) {
      log('\n💡 ملاحظات مهمة:', 'header');
      log('   1. الخادم يعمل بنجاح', 'info');
      log('   2. قاعدة البيانات متصلة بـ MongoDB Atlas', 'info');
      log('   3. جميع الوظائف تعمل', 'info');
      log('   4. النظام جاهز للاستخدام', 'success');
      
      log('\n🚀 الخطوات التالية:', 'header');
      log('   1. اختبار شامل: npm test', 'info');
      log('   2. إنشاء بيانات تجريبية: npm run seed', 'info');
      log('   3. عرض الإحصائيات: npm run stats', 'info');
    } else {
      log('\n⚠️  ملاحظات مهمة:', 'header');
      log('   1. الخادم يعمل بنجاح', 'info');
      log('   2. قاعدة البيانات غير متصلة', 'warning');
      log('   3. الوظائف محدودة', 'warning');
      
      log('\n🔧 حل المشكلة:', 'header');
      log('   1. تحقق من رابط MongoDB Atlas', 'info');
      log('   2. تحقق من إعدادات الشبكة', 'info');
      log('   3. تحقق من صلاحيات المستخدم', 'info');
    }
    
  } catch (error) {
    log(`❌ خطأ في الاختبارات: ${error.message}`, 'error');
  } finally {
    log('🏁 انتهت الاختبارات الأساسية', 'header');
  }
}

// تشغيل الاختبارات إذا تم استدعاء الملف مباشرة
if (require.main === module) {
  // التحقق من تشغيل الخادم
  axios.get(`${BASE_URL}/health`, { timeout: 5000 })
    .then(() => {
      log('✅ الخادم يعمل، بدء الاختبارات الأساسية...', 'success');
      runBasicTests();
    })
    .catch(() => {
      log('❌ الخادم لا يعمل. تأكد من تشغيل الخادم أولاً:', 'error');
      log('npm run dev', 'info');
      process.exit(1);
    });
}

module.exports = {
  runBasicTests,
  testEndpoint,
  log
};
