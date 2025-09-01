# 🚀 دليل سريع لمعاملات Middleware

## 📋 ملخص سريع

| Middleware | المعاملات | الموقع | الوظيفة |
|------------|-----------|---------|----------|
| `authenticateToken` | 0 | `auth.js` | التحقق من JWT |
| `isAdmin` | 0 | `auth.js` | التحقق من أن المستخدم مدير |
| `isDriver` | 0 | `auth.js` | التحقق من أن المستخدم سائق |
| `isAdminOrDriver` | 0 | `auth.js` | التحقق من أن المستخدم مدير أو سائق |
| `isOwnerOrAdmin(id)` | 1 | `auth.js` | التحقق من الملكية أو الإدارة |
| `canAccessBooking(userId)` | 1 | `auth.js` | التحقق من الوصول للحجز |
| `authorizeRole(...roles)` | متغير | `auth.js` | التحقق من الأدوار |
| `validateId` | 0 | `validation.js` | التحقق من صحة ID |
| `validateUserRegistration` | 0 | `validation.js` | التحقق من بيانات التسجيل |
| `validateTripCreation` | 0 | `validation.js` | التحقق من بيانات الرحلة |
| `validateBookingCreation` | 0 | `validation.js` | التحقق من بيانات الحجز |

## 🔍 كيف تعرف عدد المعاملات؟

### **1. Middleware بدون معاملات:**
```javascript
const myMiddleware = (req, res, next) => {
  // لا معاملات
  next();
};

// الاستخدام
router.get('/test', myMiddleware, async (req, res) => {});
```

### **2. Middleware مع معاملات:**
```javascript
const myMiddlewareWithParams = (param1, param2) => {
  return (req, res, next) => {
    // يستخدم param1 و param2
    next();
  };
};

// الاستخدام
router.get('/test', myMiddlewareWithParams('value1', 'value2'), async (req, res) => {});
```

### **3. Middleware مع معاملات متغيرة:**
```javascript
const authorizeRole = (...roles) => {
  return (req, res, next) => {
    // يستخدم roles array
    next();
  };
};

// الاستخدام
router.get('/test', authorizeRole('admin', 'driver'), async (req, res) => {});
```

## 📖 أمثلة عملية

### **مثال 1: Route بسيط**
```javascript
router.get('/trips', validateTripSearch, async (req, res) => {
  // لا يحتاج مصادقة
});
```

### **مثال 2: Route محمي**
```javascript
router.post('/trips', 
  authenticateToken,        // 0 معاملات
  isAdmin,                  // 0 معاملات
  validateTripCreation,     // 0 معاملات
  async (req, res) => {}
);
```

### **مثال 3: Route مع صلاحيات متقدمة**
```javascript
router.patch('/trips/:id/status', 
  authenticateToken,        // 0 معاملات
  isAdminOrDriver,          // 0 معاملات
  validateId,               // 0 معاملات
  async (req, res) => {}
);
```

### **مثال 4: Route مع معاملات**
```javascript
router.put('/users/:id', 
  authenticateToken,                    // 0 معاملات
  isOwnerOrAdmin(req.params.id),       // 1 معامل
  validateUserUpdate,                   // 0 معاملات
  async (req, res) => {}
);
```

## 🚨 قواعد مهمة

### **1. ترتيب Middleware:**
```javascript
// ✅ صحيح
router.patch('/:id/status', 
  authenticateToken,        // 1. المصادقة أولاً
  isAdminOrDriver,          // 2. الصلاحيات
  validateId,               // 3. التحقق من البيانات
  async (req, res) => {}    // 4. المنطق الرئيسي
);
```

### **2. Middleware مع معاملات:**
```javascript
// ❌ خطأ - لا يمكن تمرير معاملات مباشرة
router.get('/test', isOwnerOrAdmin(req.params.id), async (req, res) => {});

// ✅ صحيح - تمرير المعاملات عند التعريف
router.get('/test', isOwnerOrAdmin(req.params.id), async (req, res) => {});
```

### **3. Middleware بدون معاملات:**
```javascript
// ✅ صحيح - لا معاملات
router.get('/test', authenticateToken, async (req, res) => {});
```

## 💡 نصائح سريعة

1. **اقرأ الكود** - أفضل طريقة لمعرفة المعاملات
2. **افحص التعريف** - Middleware بدون معاملات يأخذ `(req, res, next)`
3. **افحص الاستدعاء** - Middleware مع معاملات يأخذ `(param1, param2)`
4. **ترتيب مهم** - `authenticateToken` أولاً دائماً
5. **استخدم التوثيق** - راجع `docs/middleware.md` للتفاصيل الكاملة

---

**آخر تحديث:** يناير 2024  
**الإصدار:** 1.0.0
