const mongoose = require('mongoose');

/**
 * نموذج الرموز الملغاة (Blacklisted Tokens)
 * يستخدم لتخزين JWT التي تم إلغاؤها عند تسجيل الخروج
 */
const blacklistedTokenSchema = new mongoose.Schema({
  // الرمز الملغى
  token: {
    type: String,
    required: true,
    unique: true,
    index: true
  },
  
  // معرف المستخدم الذي ألغى الرمز
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
    index: true
  },
  
  // وقت إلغاء الرمز
  blacklistedAt: {
    type: Date,
    default: Date.now,
    expires: 7 * 24 * 60 * 60 * 1000 // انتهاء الصلاحية بعد 7 أيام
  },
  
  // سبب الإلغاء
  reason: {
    type: String,
    enum: ['logout', 'password_change', 'security_breach', 'admin_revoke'],
    default: 'logout'
  },
  
  // معلومات إضافية
  userAgent: String,
  ipAddress: String,
  
  // حالة الرمز
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Index للبحث السريع
blacklistedTokenSchema.index({ token: 1 });
blacklistedTokenSchema.index({ userId: 1 });
blacklistedTokenSchema.index({ blacklistedAt: 1 });

// دالة للتحقق من وجود الرمز في القائمة السوداء
blacklistedTokenSchema.statics.isBlacklisted = async function(token) {
  const blacklistedToken = await this.findOne({ 
    token, 
    isActive: true 
  });
  return !!blacklistedToken;
};

// دالة لإضافة رمز للقائمة السوداء
blacklistedTokenSchema.statics.blacklistToken = async function(tokenData) {
  try {
    const blacklistedToken = new this(tokenData);
    await blacklistedToken.save();
    return blacklistedToken;
  } catch (error) {
    // إذا كان الرمز موجود بالفعل، نحدثه
    if (error.code === 11000) {
      return await this.findOneAndUpdate(
        { token: tokenData.token },
        { 
          $set: { 
            isActive: true,
            blacklistedAt: new Date(),
            reason: tokenData.reason || 'logout'
          }
        },
        { new: true, upsert: true }
      );
    }
    throw error;
  }
};

// دالة لتنظيف الرموز القديمة
blacklistedTokenSchema.statics.cleanupOldTokens = async function() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const result = await this.deleteMany({
    blacklistedAt: { $lt: sevenDaysAgo }
  });
  return result;
};

// دالة للحصول على إحصائيات الرموز الملغاة
blacklistedTokenSchema.statics.getStats = async function() {
  const stats = await this.aggregate([
    {
      $group: {
        _id: '$reason',
        count: { $sum: 1 },
        lastBlacklisted: { $max: '$blacklistedAt' }
      }
    }
  ]);
  
  const total = await this.countDocuments();
  
  return {
    total,
    byReason: stats,
    lastCleanup: new Date()
  };
};

module.exports = mongoose.model('BlacklistedToken', blacklistedTokenSchema);
