const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const config = require('./config');

// Import routes
const authRoutes = require('./routes/auth');
const tripRoutes = require('./routes/trips');
const bookingRoutes = require('./routes/bookings');
const userRoutes = require('./routes/users');

const app = express();

// Security middleware
app.use(helmet());

// CORS middleware
app.use(cors({
  origin: process.env.NODE_ENVs === 'production' 
    ? ['https://yourdomain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Rate limiting
const limiter = rateLimit({
  windowMs: config.RATE_LIMIT_WINDOW_MS,
  max: config.RATE_LIMIT_MAX_REQUESTS,
  message: {
    error: 'Too many requests from this IP, please try again later.'
  }
});
app.use('/api/', limiter);

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Database connection with graceful handling
let isDatabaseConnected = false;

const connectToDatabase = async () => {
  try {
    console.log('🔌 محاولة الاتصال بـ MongoDB Atlas...');
    await mongoose.connect(config.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('✅ تم الاتصال بـ MongoDB Atlas بنجاح');
    isDatabaseConnected = true;
    
    // Load routes after successful database connection
    app.use('/api/auth', authRoutes);
    app.use('/api/trips', tripRoutes);
    app.use('/api/bookings', bookingRoutes);
    app.use('/api/users', userRoutes);
    
    console.log('✅ تم تحميل جميع المسارات بنجاح');
    
  } catch (err) {
    console.error('❌ خطأ في الاتصال بـ MongoDB Atlas:', err.message);
    console.log('⚠️  الخادم سيعمل بدون قاعدة البيانات');
    console.log('💡 تأكد من:');
    console.log('   1. صحة رابط الاتصال');
    console.log('   2. إعدادات الشبكة');
    console.log('   3. صلاحيات المستخدم في Atlas');
    isDatabaseConnected = false;
    
    // Mock routes for testing without database
    app.use('/api/auth', (req, res) => {
      res.status(503).json({
        error: 'Database not available',
        message: 'MongoDB Atlas is not connected. Please check your connection settings.',
        instructions: [
          '1. Check your MongoDB Atlas connection string',
          '2. Verify network access settings in Atlas',
          '3. Ensure user has proper permissions'
        ]
      });
    });
    
    app.use('/api/trips', (req, res) => {
      res.status(503).json({
        error: 'Database not available',
        message: 'MongoDB Atlas is not connected'
      });
    });
    
    app.use('/api/bookings', (req, res) => {
      res.status(503).json({
        error: 'Database not available',
        message: 'MongoDB Atlas is not connected'
      });
    });
    
    app.use('/api/users', (req, res) => {
      res.status(503).json({
        error: 'Database not available',
        message: 'MongoDB Atlas is not connected'
      });
    });
  }
};

// Connect to database
connectToDatabase();

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({
    status: 'OK',
    message: 'Transportation Booking API is running',
    timestamp: new Date().toISOString(),
    environment: config.NODE_ENVs,
    saad: "saad",
    database: isDatabaseConnected ? 'Connected to MongoDB Atlas' : 'Not Connected',
    databaseType: 'MongoDB Atlas',
    instructions: isDatabaseConnected ? null : [
      'To enable full functionality:',
      '1. Check your MongoDB Atlas connection string',
      '2. Verify network access settings in Atlas',
      '3. Ensure user has proper permissions'
    ]
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    error: `Route not found ${req.originalUrl} ${req.method} ` ,
    message: 'The requested route does not exist'
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err);
  
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  
  res.status(statusCode).json({
    error: message,
    ...(config.NODE_ENVs === 'development' && { stack: err.stack })
  });
});

// Start server
const PORT = config.PORT;
app.listen(PORT, () => {
  console.log(`🚀 Server is running on port ${PORT}`);
  console.log(`🌍 Environment: ${config.NODE_ENVs}`);
  console.log(`📱 API Base URL: http://localhost:${PORT}/api`);
  console.log(`🗄️  Database: ${isDatabaseConnected ? 'Connected to MongoDB Atlas' : 'Not Connected'}`);
  console.log(`🔗 MongoDB Atlas: ${isDatabaseConnected ? 'Connected' : 'Connection Failed'}`);
  
  if (!isDatabaseConnected) {
    console.log('\n⚠️  IMPORTANT: Database is not connected!');
    console.log('💡 To enable full functionality:');
    console.log('   1. Check your MongoDB Atlas connection string');
    console.log('   2. Verify network access settings in Atlas');
    console.log('   3. Ensure user has proper permissions');
    console.log('\n🔗 MongoDB Atlas Dashboard: https://cloud.mongodb.com');
  } else {
    console.log('\n🎉 النظام جاهز للاستخدام!');
    console.log('💡 يمكنك الآن:');
    console.log('   1. تسجيل المستخدمين');
    console.log('   2. إنشاء الرحلات');
    console.log('   3. إدارة الحجوزات');
    console.log('   4. اختبار النظام: npm test');
  }
});

module.exports = app;
