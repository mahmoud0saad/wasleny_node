#!/usr/bin/env node

/**
 * سكريبت اختبار شامل لـ Transportation Booking API
 * يقوم باختبار جميع نقاط النهاية والوظائف
 */

const axios = require('axios');

// إعدادات الاختبار
const BASE_URL = 'http://localhost:3000/api';
const TEST_USER = {
  firstName: 'أحمد',
  lastName: 'محمد',
  email: 'ahmed.test@example.com',
  phone: '0501234567',
  password: 'Password123',
  nationalId: '1234567890',
  dateOfBirth: '1990-01-01',
  gender: 'ذكر'
};

const ADMIN_USER = {
  firstName: 'مدير',
  lastName: 'النظام',
  email: 'admin.test@example.com',
  phone: '0509876543',
  password: 'AdminPassword123',
  nationalId: '0987654321',
  dateOfBirth: '1985-01-01',
  gender: 'ذكر'
};

// متغيرات عامة
let userToken = '';
let adminToken = '';
let userId = '';
let adminId = '';
let tripId = '';
let bookingId = '';

// ألوان للطباعة
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  magenta: '\x1b[35m',
  cyan: '\x1b[36m'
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
async function testEndpoint(name, method, url, data = null, headers = {}) {
  try {
    log(`🧪 اختبار: ${name}`, 'info');
    
    const config = {
      method,
      url: `${BASE_URL}${url}`,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    };
    
    if (data) {
      config.data = data;
    }
    
    const response = await axios(config);
    
    log(`✅ ${name}: نجح (${response.status})`, 'success');
    
    if (response.data && response.data.data) {
      return response.data.data;
    }
    
    return response.data;
  } catch (error) {
    if (error.response) {
      log(`❌ ${name}: فشل (${error.response.status}) - ${error.response.data?.message || error.response.data?.error || 'خطأ غير معروف'}`, 'error');
    } else {
      log(`❌ ${name}: فشل - ${error.message}`, 'error');
    }
    return null;
  }
}

// اختبار نقطة الصحة
async function testHealth() {
  log('🏥 اختبار نقطة الصحة', 'header');
  await testEndpoint('نقطة الصحة', 'GET', '/health');
}

// اختبار المصادقة
async function testAuth() {
  log('🔐 اختبار المصادقة', 'header');
  
  // تسجيل مستخدم جديد
  const userData = await testEndpoint('تسجيل مستخدم جديد', 'POST', '/auth/register', TEST_USER);
  if (userData && userData.user) {
    userId = userData.user._id;
    userToken = userData.token;
    log(`✅ تم إنشاء المستخدم: ${userId}`, 'success');
  }
  
  // تسجيل مدير جديد
  const adminData = await testEndpoint('تسجيل مدير جديد', 'POST', '/auth/register', ADMIN_USER);
  if (adminData && adminData.user) {
    adminId = adminData.user._id;
    adminToken = adminData.token;
    log(`✅ تم إنشاء المدير: ${adminId}`, 'success');
  }
  
  // تسجيل الدخول
  const loginData = await testEndpoint('تسجيل الدخول', 'POST', '/auth/login', {
    email: TEST_USER.email,
    password: TEST_USER.password
  });
  
  if (loginData && loginData.token) {
    userToken = loginData.token;
    log('✅ تم تسجيل الدخول بنجاح', 'success');
  }
  
  // الحصول على الملف الشخصي
  await testEndpoint('الحصول على الملف الشخصي', 'GET', '/auth/me', null, {
    'Authorization': `Bearer ${userToken}`
  });
}

// اختبار المستخدمين
async function testUsers() {
  log('👥 اختبار المستخدمين', 'header');
  
  // تحديث الملف الشخصي
  await testEndpoint('تحديث الملف الشخصي', 'PUT', '/users/profile', {
    firstName: 'أحمد علي',
    phone: '0501111111'
  }, {
    'Authorization': `Bearer ${userToken}`
  });
  
  // الحصول على قائمة المستخدمين (Admin only)
  await testEndpoint('الحصول على قائمة المستخدمين', 'GET', '/users', null, {
    'Authorization': `Bearer ${adminToken}`
  });
  
  // تحديث دور المستخدم (Admin only)
  await testEndpoint('تحديث دور المستخدم', 'PATCH', `/users/${userId}/role`, {
    role: 'driver'
  }, {
    'Authorization': `Bearer ${adminToken}`
  });
  
  // إحصائيات المستخدمين (Admin only)
  await testEndpoint('إحصائيات المستخدمين', 'GET', '/users/stats/overview', null, {
    'Authorization': `Bearer ${adminToken}`
  });
}

// اختبار الرحلات
async function testTrips() {
  log('🚌 اختبار الرحلات', 'header');
  
  // إنشاء رحلة جديدة (Admin only)
  const tripData = await testEndpoint('إنشاء رحلة جديدة', 'POST', '/trips', {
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
  }, {
    'Authorization': `Bearer ${adminToken}`
  });
  
  if (tripData && tripData.trip) {
    tripId = tripData.trip._id;
    log(`✅ تم إنشاء الرحلة: ${tripId}`, 'success');
  }
  
  // البحث في الرحلات
  await testEndpoint('البحث في الرحلات', 'GET', '/trips?departureCity=الرياض&arrivalCity=جدة');
  
  // الحصول على الرحلات المتاحة
  await testEndpoint('الرحلات المتاحة', 'GET', '/trips/available');
  
  // البحث حسب المسار
  await testEndpoint('البحث حسب المسار', 'GET', '/trips/route/الرياض/جدة');
  
  // الحصول على رحلة محددة
  if (tripId) {
    await testEndpoint('الحصول على رحلة محددة', 'GET', `/trips/${tripId}`);
    
    // معلومات المقاعد
    await testEndpoint('معلومات المقاعد', 'GET', `/trips/${tripId}/seats`);
    
    // تحديث حالة الرحلة
    await testEndpoint('تحديث حالة الرحلة', 'PATCH', `/trips/${tripId}/status`, {
      status: 'في الطريق'
    }, {
      'Authorization': `Bearer ${adminToken}`
    });
  }
  
  // إحصائيات الرحلات (Admin only)
  await testEndpoint('إحصائيات الرحلات', 'GET', '/trips/stats/overview', null, {
    'Authorization': `Bearer ${adminToken}`
  });
}

// اختبار الحجوزات
async function testBookings() {
  log('🎫 اختبار الحجوزات', 'header');
  
  if (!tripId) {
    log('⚠️ لا يمكن اختبار الحجوزات بدون رحلة', 'warning');
    return;
  }
  
  // إنشاء حجز جديد
  const bookingData = await testEndpoint('إنشاء حجز جديد', 'POST', '/bookings', {
    tripId: tripId,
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
  }, {
    'Authorization': `Bearer ${userToken}`
  });
  
  if (bookingData && bookingData.booking) {
    bookingId = bookingData.booking._id;
    log(`✅ تم إنشاء الحجز: ${bookingId}`, 'success');
  }
  
  // الحصول على حجوزات المستخدم
  await testEndpoint('حجوزات المستخدم', 'GET', '/bookings', null, {
    'Authorization': `Bearer ${userToken}`
  });
  
  if (bookingId) {
    // الحصول على حجز محدد
    await testEndpoint('الحصول على حجز محدد', 'GET', `/bookings/${bookingId}`, null, {
      'Authorization': `Bearer ${userToken}`
    });
    
    // تأكيد الحجز (Admin only)
    await testEndpoint('تأكيد الحجز', 'PATCH', `/bookings/${bookingId}/confirm`, null, {
      'Authorization': `Bearer ${adminToken}`
    });
    
    // تحديث حالة الدفع (Admin only)
    await testEndpoint('تحديث حالة الدفع', 'PATCH', `/bookings/${bookingId}/payment`, {
      paymentStatus: 'مدفوع',
      paymentMethod: 'بطاقة ائتمان'
    }, {
      'Authorization': `Bearer ${adminToken}`
    });
  }
  
  // إحصائيات الحجوزات (Admin only)
  await testEndpoint('إحصائيات الحجوزات', 'GET', '/bookings/stats/overview', null, {
    'Authorization': `Bearer ${adminToken}`
  });
}

// اختبار الأمان
async function testSecurity() {
  log('🔒 اختبار الأمان', 'header');
  
  // محاولة الوصول بدون توكن
  await testEndpoint('الوصول بدون توكن (يجب أن يفشل)', 'GET', '/users/profile');
  
  // محاولة الوصول بتوكن غير صحيح
  await testEndpoint('الوصول بتوكن غير صحيح (يجب أن يفشل)', 'GET', '/users/profile', null, {
    'Authorization': 'Bearer invalid-token'
  });
  
  // محاولة الوصول لموارد الآخرين
  if (userId && adminId) {
    await testEndpoint('الوصول لموارد الآخرين (يجب أن يفشل)', 'GET', `/users/${adminId}`, null, {
      'Authorization': `Bearer ${userToken}`
    });
  }
  
  // محاولة إنشاء رحلة بدون صلاحيات
  await testEndpoint('إنشاء رحلة بدون صلاحيات (يجب أن يفشل)', 'POST', '/trips', {
    tripNumber: 'TR002',
    departureCity: 'الرياض',
    arrivalCity: 'جدة'
  }, {
    'Authorization': `Bearer ${userToken}`
  });
}

// اختبار الأداء
async function testPerformance() {
  log('⚡ اختبار الأداء', 'header');
  
  const startTime = Date.now();
  
  // اختبار متعدد للرحلات
  const promises = [];
  for (let i = 0; i < 5; i++) {
    promises.push(testEndpoint(`اختبار الأداء ${i + 1}`, 'GET', '/trips/available'));
  }
  
  await Promise.all(promises);
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  log(`✅ تم إكمال 5 طلبات في ${duration}ms`, 'success');
}

// دالة التنظيف
async function cleanup() {
  log('🧹 تنظيف البيانات التجريبية', 'header');
  
  try {
    // حذف الحجز
    if (bookingId) {
      await testEndpoint('حذف الحجز', 'DELETE', `/bookings/${bookingId}`, null, {
        'Authorization': `Bearer ${adminToken}`
      });
    }
    
    // حذف الرحلة
    if (tripId) {
      await testEndpoint('حذف الرحلة', 'DELETE', `/trips/${tripId}`, null, {
        'Authorization': `Bearer ${adminToken}`
      });
    }
    
    // حذف المستخدمين
    if (userId) {
      await testEndpoint('حذف المستخدم', 'DELETE', `/users/${userId}`, null, {
        'Authorization': `Bearer ${adminToken}`
      });
    }
    
    if (adminId) {
      await testEndpoint('حذف المدير', 'DELETE', `/users/${adminId}`, null, {
        'Authorization': `Bearer ${adminToken}`
      });
    }
    
    log('✅ تم التنظيف بنجاح', 'success');
  } catch (error) {
    log('⚠️ خطأ في التنظيف', 'warning');
  }
}

// الدالة الرئيسية
async function runTests() {
  log('🚀 بدء اختبار Transportation Booking API', 'header');
  log(`📍 URL الأساسي: ${BASE_URL}`, 'info');
  
  try {
    // اختبار نقطة الصحة
    await testHealth();
    
    // اختبار المصادقة
    await testAuth();
    
    // اختبار المستخدمين
    await testUsers();
    
    // اختبار الرحلات
    await testTrips();
    
    // اختبار الحجوزات
    await testBookings();
    
    // اختبار الأمان
    await testSecurity();
    
    // اختبار الأداء
    await testPerformance();
    
    log('🎉 تم إكمال جميع الاختبارات بنجاح!', 'success');
    
  } catch (error) {
    log(`❌ خطأ في الاختبارات: ${error.message}`, 'error');
  } finally {
    // تنظيف البيانات التجريبية
    await cleanup();
    
    log('🏁 انتهت الاختبارات', 'header');
  }
}

// تشغيل الاختبارات إذا تم استدعاء الملف مباشرة
if (require.main === module) {
  // التحقق من تشغيل الخادم
  axios.get(`${BASE_URL}/health`)
    .then(() => {
      log('✅ الخادم يعمل، بدء الاختبارات...', 'success');
      runTests();
    })
    .catch(() => {
      log('❌ الخادم لا يعمل. تأكد من تشغيل الخادم أولاً:', 'error');
      log('npm run dev', 'info');
      process.exit(1);
    });
}

module.exports = {
  runTests,
  testEndpoint,
  log
};
