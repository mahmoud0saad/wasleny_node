# 🚌 Transportation Booking API

## 📋 نظرة عامة على المشروع

هذا مشروع API لتطبيق حجز المواصلات والرحلات مبني بـ Node.js و Express.js. يوفر النظام إمكانية تسجيل المستخدمين، إدارة الرحلات، وحجز التذاكر مع نظام صلاحيات متقدم.

## ✨ المميزات الرئيسية

- 🔐 نظام مصادقة متقدم مع JWT
- 👥 إدارة المستخدمين مع أدوار مختلفة (مستخدم عادي، سائق، مدير)
- 🚌 إدارة الرحلات مع أنواع مختلفة من المركبات
- 🎫 نظام حجز متكامل مع إدارة المقاعد
- 💳 إدارة المدفوعات والحجوزات
- 📊 إحصائيات شاملة للمشرفين
- 🔒 أمان عالي مع Helmet و Rate Limiting
- 📱 API RESTful مع توثيق شامل

## 🛠️ التقنيات المستخدمة

- **Backend**: Node.js, Express.js
- **Database**: MongoDB مع Mongoose
- **Authentication**: JWT (JSON Web Tokens)
- **Security**: Helmet, CORS, Rate Limiting
- **Validation**: Express Validator
- **Password Hashing**: Bcryptjs

## 📁 هيكل المشروع

```
src/
├── config.js              # إعدادات التطبيق
├── server.js              # نقطة البداية الرئيسية
├── models/                # نماذج قاعدة البيانات
│   ├── User.js           # نموذج المستخدم
│   ├── Trip.js           # نموذج الرحلة
│   └── Booking.js        # نموذج الحجز
├── middleware/            # الوسائط البرمجية
│   ├── auth.js           # مصادقة وتفويض
│   └── validation.js     # التحقق من صحة البيانات
└── routes/                # مسارات API
    ├── auth.js            # مسارات المصادقة
    ├── users.js           # مسارات المستخدمين
    ├── trips.js           # مسارات الرحلات
    └── bookings.js        # مسارات الحجوزات
```

## 🚀 متطلبات التشغيل

- Node.js (الإصدار 16 أو أحدث)
- MongoDB (محلي أو Atlas)
- npm أو yarn

## ⚙️ التثبيت والإعداد

### 1. استنساخ المشروع
```bash
git clone <repository-url>
cd transportation-booking-api
```

### 2. تثبيت التبعيات
```bash
npm install
```

### 3. إعداد قاعدة البيانات
- تأكد من تشغيل MongoDB
- أو استخدم MongoDB Atlas

### 4. إعداد متغيرات البيئة
أنشئ ملف `.env` في المجلد الجذر:
```env
NODE_ENVs=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/transportation_booking
JWT_SECRET=your-super-secret-jwt-key-change-this-in-production
JWT_EXPIRES_IN=7d
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX_REQUESTS=100
```

### 5. تشغيل التطبيق
```bash
# وضع التطوير
npm run dev

# وضع الإنتاج
npm start
```

## 📚 وثائق API

### 🔐 مسارات المصادقة (`/api/auth`)

#### تسجيل مستخدم جديد
```http
POST /api/auth/register
Content-Type: application/json

{
  "firstName": "أحمد",
  "lastName": "محمد",
  "email": "ahmed@example.com",
  "phone": "0501234567",
  "password": "Password123",
  "nationalId": "1234567890",
  "dateOfBirth": "1990-01-01",
  "gender": "ذكر"
}
```

#### تسجيل الدخول
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "ahmed@example.com",
  "password": "Password123"
}
```

#### الحصول على الملف الشخصي
```http
GET /api/auth/me
Authorization: Bearer <token>
```

#### تغيير كلمة المرور
```http
POST /api/auth/change-password
Authorization: Bearer <token>
Content-Type: application/json

{
  "currentPassword": "Password123",
  "newPassword": "NewPassword123"
}
```

### 👥 مسارات المستخدمين (`/api/users`)

#### الحصول على قائمة المستخدمين (Admin only)
```http
GET /api/users?page=1&limit=20&role=user&search=أحمد
Authorization: Bearer <admin-token>
```

#### تحديث الملف الشخصي
```http
PUT /api/users/profile
Authorization: Bearer <token>
Content-Type: application/json

{
  "firstName": "أحمد",
  "lastName": "علي",
  "phone": "0509876543"
}
```

#### تحديث دور المستخدم (Admin only)
```http
PATCH /api/users/:id/role
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "role": "driver"
}
```

### 🚌 مسارات الرحلات (`/api/trips`)

#### البحث في الرحلات
```http
GET /api/trips?departureCity=الرياض&arrivalCity=جدة&date=2024-01-15&vehicleType=باص
```

#### الحصول على الرحلات المتاحة
```http
GET /api/trips/available
```

#### إنشاء رحلة جديدة (Admin only)
```http
POST /api/trips
Authorization: Bearer <admin-token>
Content-Type: application/json

{
  "tripNumber": "TR001",
  "departureCity": "الرياض",
  "arrivalCity": "جدة",
  "departureStation": "محطة الرياض المركزية",
  "arrivalStation": "محطة جدة المركزية",
  "departureTime": "2024-01-15T08:00:00Z",
  "arrivalTime": "2024-01-15T12:00:00Z",
  "distance": 950,
  "vehicleType": "باص",
  "vehicleNumber": "BUS001",
  "totalSeats": 50,
  "price": 150,
  "amenities": ["واي فاي", "تكييف", "مقاعد مريحة"]
}
```

#### تحديث حالة الرحلة (Admin/Driver)
```http
PATCH /api/trips/:id/status
Authorization: Bearer <token>
Content-Type: application/json

{
  "status": "في الطريق"
}
```

### 🎫 مسارات الحجوزات (`/api/bookings`)

#### إنشاء حجز جديد
```http
POST /api/bookings
Authorization: Bearer <token>
Content-Type: application/json

{
  "tripId": "trip-id-here",
  "passengers": [
    {
      "firstName": "أحمد",
      "lastName": "محمد",
      "nationalId": "1234567890",
      "dateOfBirth": "1990-01-01",
      "gender": "ذكر",
      "phone": "0501234567",
      "seatNumber": "A1"
    }
  ],
  "specialRequests": "مقعد بجانب النافذة",
  "notes": "وصول مبكر"
}
```

#### الحصول على حجوزات المستخدم
```http
GET /api/bookings?status=مؤكد&page=1&limit=20
Authorization: Bearer <token>
```

#### تأكيد الحجز (Admin only)
```http
PATCH /api/bookings/:id/confirm
Authorization: Bearer <admin-token>
```

#### إلغاء الحجز
```http
PATCH /api/bookings/:id/cancel
Authorization: Bearer <token>
Content-Type: application/json

{
  "reason": "تغيير في الخطط"
}
```

## 🧪 الاختبار

### 1. اختبار الاتصال بقاعدة البيانات
```bash
# تأكد من تشغيل MongoDB
mongod
```

### 2. اختبار الخادم
```bash
# تشغيل الخادم
npm run dev

# في terminal آخر، اختبر نقطة الصحة
curl http://localhost:3000/api/health
```

### 3. اختبار API مع Postman أو Insomnia

#### إنشاء مستخدم جديد
```http
POST http://localhost:3000/api/auth/register
Content-Type: application/json

{
  "firstName": "أحمد",
  "lastName": "محمد",
  "email": "ahmed@example.com",
  "phone": "0501234567",
  "password": "Password123",
  "nationalId": "1234567890",
  "dateOfBirth": "1990-01-01",
  "gender": "ذكر"
}
```

#### تسجيل الدخول
```http
POST http://localhost:3000/api/auth/login
Content-Type: application/json

{
  "email": "ahmed@example.com",
  "password": "Password123"
}
```

#### إنشاء رحلة (بعد تسجيل الدخول كمدير)
```http
POST http://localhost:3000/api/trips
Authorization: Bearer <token-from-login>
Content-Type: application/json

{
  "tripNumber": "TR001",
  "departureCity": "الرياض",
  "arrivalCity": "جدة",
  "departureStation": "محطة الرياض المركزية",
  "arrivalStation": "محطة جدة المركزية",
  "departureTime": "2024-01-15T08:00:00Z",
  "arrivalTime": "2024-01-15T12:00:00Z",
  "distance": 950,
  "vehicleType": "باص",
  "vehicleNumber": "BUS001",
  "totalSeats": 50,
  "price": 150
}
```

### 4. سكريبت اختبار سريع
```bash
# اختبار نقطة الصحة
curl -X GET http://localhost:3000/api/health

# اختبار إنشاء مستخدم
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "firstName": "أحمد",
    "lastName": "محمد",
    "email": "ahmed@example.com",
    "phone": "0501234567",
    "password": "Password123",
    "nationalId": "1234567890",
    "dateOfBirth": "1990-01-01",
    "gender": "ذكر"
  }'
```

## 🔧 استكشاف الأخطاء

### مشاكل شائعة وحلولها

#### 1. خطأ في الاتصال بقاعدة البيانات
```bash
# تأكد من تشغيل MongoDB
mongod

# أو تحقق من URI في config.js
```

#### 2. خطأ في المنفذ
```bash
# تأكد من عدم استخدام المنفذ 3000
# أو غيّر المنفذ في config.js
```

#### 3. خطأ في JWT
```bash
# تأكد من تعيين JWT_SECRET في .env
# أو استخدم القيمة الافتراضية في config.js
```

#### 4. خطأ في CORS
```bash
# تأكد من إعدادات CORS في server.js
# أو أضف domain الخاص بك
```

## 📊 إحصائيات API

### نقاط النهاية المتاحة
- **المصادقة**: 6 نقاط
- **المستخدمين**: 8 نقاط
- **الرحلات**: 9 نقاط
- **الحجوزات**: 8 نقاط
- **الإجمالي**: 31 نقطة

### الأدوار والصلاحيات
- **مستخدم عادي**: عرض الرحلات، إنشاء الحجوزات، إدارة الملف الشخصي
- **سائق**: تحديث حالة الرحلات الخاصة به
- **مدير**: إدارة كاملة للنظام

## 🚀 النشر

### 1. إعداد الإنتاج
```bash
# تغيير NODE_ENVs
export NODE_ENVs=production

# تعيين متغيرات البيئة
export JWT_SECRET=your-production-secret
export MONGODB_URI=your-production-mongodb-uri
```

### 2. تشغيل الخادم
```bash
npm start
```

### 3. استخدام PM2 (اختياري)
```bash
npm install -g pm2
pm2 start src/server.js --name "transportation-api"
pm2 save
pm2 startup
```

## 📝 ملاحظات مهمة

1. **الأمان**: تأكد من تغيير JWT_SECRET في الإنتاج
2. **قاعدة البيانات**: استخدم MongoDB Atlas للإنتاج
3. **النسخ الاحتياطي**: قم بنسخ قاعدة البيانات بانتظام
4. **المراقبة**: استخدم أدوات مراقبة الأداء
5. **التوثيق**: حدث الوثائق عند إضافة ميزات جديدة

## 🤝 المساهمة

1. Fork المشروع
2. أنشئ فرع جديد للميزة
3. اكتب الكود مع التعليقات
4. اختبر التغييرات
5. أرسل Pull Request

## 📄 الترخيص

هذا المشروع مرخص تحت رخصة MIT.

## 📞 الدعم

للدعم الفني أو الاستفسارات:
- 📧 البريد الإلكتروني: support@example.com
- 📱 الهاتف: +966-50-123-4567
- 🌐 الموقع: https://example.com

---

**تم التطوير بـ ❤️ في المملكة العربية السعودية**
