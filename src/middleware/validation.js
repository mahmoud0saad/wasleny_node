const { body, param, query, validationResult } = require('express-validator');

// Middleware to handle validation errors
const handleValidationErrors = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({
      error: 'بيانات غير صحيحة',
      message: 'يرجى التحقق من البيانات المدخلة',
      details: errors.array().map(err => ({
        field: err.path,
        message: err.msg,
        value: err.value
      }))
    });
  }
  next();
};

// Validation rules for user registration
const validateUserRegistration = [
  body('firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأول يجب أن يكون بين 2 و 50 حرف')
    .matches(/^[\u0600-\u06FF\s]+$/)
    .withMessage('الاسم الأول يجب أن يحتوي على أحرف عربية فقط'),
  
  body('lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأخير يجب أن يكون بين 2 و 50 حرف')
    .matches(/^[\u0600-\u06FF\s]+$/)
    .withMessage('الاسم الأخير يجب أن يحتوي على أحرف عربية فقط'),
  
  body('email')
    .isEmail()
    .withMessage('يرجى إدخال بريد إلكتروني صحيح')
    .normalizeEmail(),
  
  body('phone')
    .matches(/^(\+966|966|0)?5[0-9]{8}$/)
    .withMessage('يرجى إدخال رقم هاتف سعودي صحيح'),
  
  body('password')
    .isLength({ min: 6 })
    .withMessage('كلمة المرور يجب أن تكون 6 أحرف على الأقل')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('كلمة المرور يجب أن تحتوي على حرف صغير وحرف كبير ورقم'),
  
  body('nationalId')
    .matches(/^[12]\d{9}$/)
    .withMessage('يرجى إدخال رقم هوية وطنية صحيح'),
  
  body('dateOfBirth')
    .isISO8601()
    .withMessage('يرجى إدخال تاريخ ميلاد صحيح')
    .custom((value) => {
      const birthDate = new Date(value);
      const today = new Date();
      const age = today.getFullYear() - birthDate.getFullYear();
      
      if (age < 18 || age > 100) {
        throw new Error('العمر يجب أن يكون بين 18 و 100 سنة');
      }
      
      return true;
    }),
  
  body('gender')
    .isIn(['ذكر', 'أنثى'])
    .withMessage('الجنس يجب أن يكون ذكر أو أنثى'),
  
  handleValidationErrors
];

// Validation rules for user login
const validateUserLogin = [
  body('email')
    .isEmail()
    .withMessage('يرجى إدخال بريد إلكتروني صحيح')
    .normalizeEmail(),
  
  body('password')
    .notEmpty()
    .withMessage('كلمة المرور مطلوبة'),
  
  handleValidationErrors
];

// Validation rules for trip creation
const validateTripCreation = [
  body('tripNumber')
    .trim()
    .isLength({ min: 3, max: 20 })
    .withMessage('رقم الرحلة يجب أن يكون بين 3 و 20 حرف'),
  
  body('departureCity')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('مدينة المغادرة يجب أن تكون بين 2 و 50 حرف'),
  
  body('arrivalCity')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('مدينة الوصول يجب أن تكون بين 2 و 50 حرف'),
  
  body('departureStation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('محطة المغادرة يجب أن تكون بين 2 و 100 حرف'),
  
  body('arrivalStation')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('محطة الوصول يجب أن تكون بين 2 و 100 حرف'),
  
  body('departureTime')
    .isISO8601()
    .withMessage('وقت المغادرة يجب أن يكون تاريخ صحيح')
    .custom((value) => {
      const departureTime = new Date(value);
      const now = new Date();
      
      if (departureTime <= now) {
        throw new Error('وقت المغادرة يجب أن يكون في المستقبل');
      }
      
      return true;
    }),
  
  body('arrivalTime')
    .isISO8601()
    .withMessage('وقت الوصول يجب أن يكون تاريخ صحيح')
    .custom((value, { req }) => {
      const arrivalTime = new Date(value);
      const departureTime = new Date(req.body.departureTime);
      
      if (arrivalTime <= departureTime) {
        throw new Error('وقت الوصول يجب أن يكون بعد وقت المغادرة');
      }
      
      return true;
    }),
  
  body('distance')
    .isFloat({ min: 1 })
    .withMessage('المسافة يجب أن تكون رقم موجب'),
  
  body('vehicleType')
    .isIn(['باص', 'قطار', 'طائرة', 'سفينة'])
    .withMessage('نوع المركبة غير صحيح'),
  
  body('vehicleNumber')
    .trim()
    .isLength({ min: 2, max: 20 })
    .withMessage('رقم المركبة يجب أن يكون بين 2 و 20 حرف'),
  
  body('totalSeats')
    .isInt({ min: 1, max: 1000 })
    .withMessage('عدد المقاعد يجب أن يكون بين 1 و 1000'),
  
  body('price')
    .isFloat({ min: 0 })
    .withMessage('السعر يجب أن يكون رقم موجب'),
  
  body('discount')
    .optional()
    .isFloat({ min: 0, max: 100 })
    .withMessage('الخصم يجب أن يكون بين 0 و 100'),
  
  body('amenities')
    .optional()
    .isArray()
    .withMessage('المرافق يجب أن تكون مصفوفة'),
  
  body('amenities.*')
    .optional()
    .isIn(['واي فاي', 'تكييف', 'تلفاز', 'مقاعد مريحة', 'مطعم', 'حمامات', 'مقاعد للأطفال'])
    .withMessage('نوع المرفق غير صحيح'),
  
  body('restrictions')
    .optional()
    .isArray()
    .withMessage('القيود يجب أن تكون مصفوفة'),
  
  body('restrictions.*')
    .optional()
    .isIn(['لا يسمح بالحيوانات', 'لا يسمح بالتدخين', 'لا يسمح بالطعام', 'مقاعد محددة للنساء'])
    .withMessage('نوع القيد غير صحيح'),
  
  handleValidationErrors
];

// Validation rules for trip search
const validateTripSearch = [
  query('departureCity')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('مدينة المغادرة يجب أن تكون بين 2 و 50 حرف'),
  
  query('arrivalCity')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('مدينة الوصول يجب أن تكون بين 2 و 50 حرف'),
  
  query('date')
    .optional()
    .isISO8601()
    .withMessage('التاريخ يجب أن يكون بصيغة صحيحة'),
  
  query('vehicleType')
    .optional()
    .isIn(['باص', 'قطار', 'طائرة', 'سفينة'])
    .withMessage('نوع المركبة غير صحيح'),
  
  query('minPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('السعر الأدنى يجب أن يكون رقم موجب'),
  
  query('maxPrice')
    .optional()
    .isFloat({ min: 0 })
    .withMessage('السعر الأقصى يجب أن يكون رقم موجب'),
  
  query('page')
    .optional()
    .isInt({ min: 1 })
    .withMessage('رقم الصفحة يجب أن يكون رقم موجب'),
  
  query('limit')
    .optional()
    .isInt({ min: 1, max: 100 })
    .withMessage('عدد النتائج يجب أن يكون بين 1 و 100'),
  
  handleValidationErrors
];

// Validation rules for booking creation
const validateBookingCreation = [
  body('tripId')
    .isMongoId()
    .withMessage('معرف الرحلة غير صحيح'),
  
  body('passengers')
    .isArray({ min: 1 })
    .withMessage('يجب إدخال بيانات مسافر واحد على الأقل'),
  
  body('passengers.*.firstName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأول للمسافر يجب أن يكون بين 2 و 50 حرف'),
  
  body('passengers.*.lastName')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأخير للمسافر يجب أن يكون بين 2 و 50 حرف'),
  
  body('passengers.*.nationalId')
    .matches(/^[12]\d{9}$/)
    .withMessage('رقم الهوية الوطنية للمسافر غير صحيح'),
  
  body('passengers.*.dateOfBirth')
    .isISO8601()
    .withMessage('تاريخ الميلاد للمسافر غير صحيح'),
  
  body('passengers.*.gender')
    .isIn(['ذكر', 'أنثى'])
    .withMessage('جنس المسافر غير صحيح'),
  
  body('passengers.*.phone')
    .matches(/^(\+966|966|0)?5[0-9]{8}$/)
    .withMessage('رقم الهاتف للمسافر غير صحيح'),
  
  body('passengers.*.seatNumber')
    .trim()
    .notEmpty()
    .withMessage('رقم المقعد مطلوب'),
  
  body('specialRequests')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('الطلبات الخاصة لا يمكن أن تتجاوز 500 حرف'),
  
  body('notes')
    .optional()
    .trim()
    .isLength({ max: 500 })
    .withMessage('الملاحظات لا يمكن أن تتجاوز 500 حرف'),
  
  handleValidationErrors
];

// Validation rules for ID parameters
const validateId = [
  param('id')
    .isMongoId()
    .withMessage('معرف غير صحيح'),
  
  handleValidationErrors
];

// Validation rules for password change
const validatePasswordChange = [
  body('currentPassword')
    .notEmpty()
    .withMessage('كلمة المرور الحالية مطلوبة'),
  
  body('newPassword')
    .isLength({ min: 6 })
    .withMessage('كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل')
    .matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/)
    .withMessage('كلمة المرور الجديدة يجب أن تحتوي على حرف صغير وحرف كبير ورقم'),
  
  handleValidationErrors
];

// Validation rules for user update
const validateUserUpdate = [
  body('firstName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأول يجب أن يكون بين 2 و 50 حرف'),
  
  body('lastName')
    .optional()
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('الاسم الأخير يجب أن يكون بين 2 و 50 حرف'),
  
  body('phone')
    .optional()
    .matches(/^(\+966|966|0)?5[0-9]{8}$/)
    .withMessage('رقم الهاتف غير صحيح'),
  
  body('dateOfBirth')
    .optional()
    .isISO8601()
    .withMessage('تاريخ الميلاد غير صحيح'),
  
  body('gender')
    .optional()
    .isIn(['ذكر', 'أنثى'])
    .withMessage('الجنس غير صحيح'),
  
  handleValidationErrors
];

module.exports = {
  handleValidationErrors,
  validateUserRegistration,
  validateUserLogin,
  validatePasswordChange,
  validateTripCreation,
  validateTripSearch,
  validateBookingCreation,
  validateId,
  validateUserUpdate
};
