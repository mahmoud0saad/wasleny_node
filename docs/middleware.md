# 📚 دليل Middleware - Transportation Booking API

## 🔐 Authentication Middleware

### `authenticateToken`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 0 (لا يأخذ معاملات)  
**الوظيفة:** التحقق من JWT وإضافة المستخدم لـ `req.user`  
**الاستخدام:**
```javascript
router.get('/profile', authenticateToken, async (req, res) => {
  // req.user متاح هنا
});
```

### `authorizeRole(...roles)`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** عدد متغير من الأدوار  
**الوظيفة:** التحقق من أن المستخدم لديه دور محدد  
**الاستخدام:**
```javascript
router.post('/trips', authenticateToken, authorizeRole('admin'), async (req, res) => {
  // فقط المديرون يمكنهم الوصول
});
```

### `isAdmin`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من أن المستخدم مدير  
**الاستخدام:**
```javascript
router.delete('/trips/:id', authenticateToken, isAdmin, async (req, res) => {
  // فقط المديرون يمكنهم الحذف
});
```

### `isDriver`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من أن المستخدم سائق  
**الاستخدام:**
```javascript
router.patch('/trips/:id/status', authenticateToken, isDriver, async (req, res) => {
  // فقط السائقون يمكنهم تحديث الحالة
});
```

### `isAdminOrDriver`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من أن المستخدم مدير أو سائق  
**الاستخدام:**
```javascript
router.patch('/trips/:id/status', authenticateToken, isAdminOrDriver, async (req, res) => {
  // المديرون والسائقون يمكنهم تحديث الحالة
});
```

### `isOwnerOrAdmin(resourceUserId)`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 1 (معرف المورد)  
**الوظيفة:** التحقق من أن المستخدم يملك المورد أو مدير  
**الاستخدام:**
```javascript
router.put('/users/:id', authenticateToken, isOwnerOrAdmin(req.params.id), async (req, res) => {
  // المستخدم يمكنه تحديث ملفه الشخصي، المدير يمكنه تحديث أي ملف
});
```

### `canAccessBooking(bookingUserId)`
**الموقع:** `src/middleware/auth.js`  
**المعاملات:** 1 (معرف صاحب الحجز)  
**الوظيفة:** التحقق من أن المستخدم يمكنه الوصول للحجز  
**الاستخدام:**
```javascript
router.get('/bookings/:id', authenticateToken, canAccessBooking(booking.user), async (req, res) => {
  // المستخدم يمكنه الوصول لحجوزاته، المدير يمكنه الوصول لجميع الحجوزات
});
```

## ✅ Validation Middleware

### `validateId`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من أن `id` في URL صحيح (MongoDB ObjectId)  
**الاستخدام:**
```javascript
router.get('/trips/:id', validateId, async (req, res) => {
  // req.params.id تم التحقق من صحته
});
```

### `validateUserRegistration`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة بيانات تسجيل المستخدم  
**الاستخدام:**
```javascript
router.post('/auth/register', validateUserRegistration, async (req, res) => {
  // البيانات تم التحقق من صحتها
});
```

### `validateUserLogin`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة بيانات تسجيل الدخول  
**الاستخدام:**
```javascript
router.post('/auth/login', validateUserLogin, async (req, res) => {
  // البيانات تم التحقق من صحتها
});
```

### `validateTripCreation`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة بيانات إنشاء الرحلة  
**الاستخدام:**
```javascript
router.post('/trips', authenticateToken, isAdmin, validateTripCreation, async (req, res) => {
  // البيانات تم التحقق من صحتها
});
```

### `validateTripSearch`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة معاملات البحث في الرحلات  
**الاستخدام:**
```javascript
router.get('/trips', validateTripSearch, async (req, res) => {
  // معاملات البحث تم التحقق من صحتها
});
```

### `validateBookingCreation`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة بيانات إنشاء الحجز  
**الاستخدام:**
```javascript
router.post('/bookings', authenticateToken, validateBookingCreation, async (req, res) => {
  // البيانات تم التحقق من صحتها
});
```

### `validateUserUpdate`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** التحقق من صحة بيانات تحديث المستخدم  
**الاستخدام:**
```javascript
router.put('/users/profile', authenticateToken, validateUserUpdate, async (req, res) => {
  // البيانات تم التحقق من صحتها
});
```

## 🔧 Utility Middleware

### `handleValidationErrors`
**الموقع:** `src/middleware/validation.js`  
**المعاملات:** 0  
**الوظيفة:** معالجة أخطاء التحقق وإرسال رد مناسب  
**الاستخدام:** يتم استخدامه تلقائياً مع قواعد التحقق

## 📖 أمثلة الاستخدام

### **مثال 1: Route بسيط**
```javascript
router.get('/trips', validateTripSearch, async (req, res) => {
  // لا يحتاج مصادقة
  // يحتاج فقط التحقق من معاملات البحث
});
```

### **مثال 2: Route محمي**
```javascript
router.post('/trips', 
  authenticateToken,        // 1. التحقق من JWT
  isAdmin,                  // 2. التحقق من أن المستخدم مدير
  validateTripCreation,     // 3. التحقق من صحة البيانات
  async (req, res) => {     // 4. المنطق الرئيسي
    // إنشاء الرحلة
  }
);
```

### **مثال 3: Route مع صلاحيات متقدمة**
```javascript
router.patch('/trips/:id/status', 
  authenticateToken,        // 1. التحقق من JWT
  isAdminOrDriver,          // 2. التحقق من أن المستخدم مدير أو سائق
  validateId,               // 3. التحقق من صحة ID
  async (req, res) => {     // 4. المنطق الرئيسي
    // تحديث حالة الرحلة
  }
);
```

## 🚨 ملاحظات مهمة

### **1. ترتيب Middleware مهم:**
```javascript
// ❌ خطأ - validateId قبل authenticateToken
router.patch('/:id/status', validateId, authenticateToken, isAdminOrDriver, async (req, res) => {});

// ✅ صحيح - authenticateToken أولاً
router.patch('/:id/status', authenticateToken, isAdminOrDriver, validateId, async (req, res) => {});
```

### **2. Middleware مع معاملات:**
```javascript
// Middleware يأخذ معاملات
const customMiddleware = (param1, param2) => {
  return (req, res, next) => {
    // استخدام param1 و param2
    next();
  };
};

// الاستخدام
router.get('/test', customMiddleware('value1', 'value2'), async (req, res) => {});
```

### **3. Middleware بدون معاملات:**
```javascript
// Middleware لا يأخذ معاملات
const simpleMiddleware = (req, res, next) => {
  // لا معاملات
  next();
};

// الاستخدام
router.get('/test', simpleMiddleware, async (req, res) => {});
```

## 📚 المراجع

- **Express.js Middleware:** https://expressjs.com/en/guide/using-middleware.html
- **Express Validator:** https://express-validator.github.io/docs/
- **JWT:** https://jwt.io/

---

**آخر تحديث:** يناير 2024  
**الإصدار:** 1.0.0
