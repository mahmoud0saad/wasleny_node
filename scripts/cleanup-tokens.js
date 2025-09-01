#!/usr/bin/env node

/**
 * سكريبت تنظيف الرموز الملغاة القديمة
 * يحذف الرموز التي انتهت صلاحيتها من قاعدة البيانات
 */

const mongoose = require('mongoose');
const config = require('../src/config');
const BlacklistedToken = require('../src/models/BlacklistedToken');

// دالة تنظيف الرموز القديمة
async function cleanupOldTokens() {
  try {
    console.log('🧹 بدء تنظيف الرموز الملغاة القديمة...');
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    
    // تنظيف الرموز القديمة
    const result = await BlacklistedToken.cleanupOldTokens();
    
    console.log(`🗑️  تم حذف ${result.deletedCount} رمز قديم`);
    
    // عرض الإحصائيات
    const stats = await BlacklistedToken.getStats();
    console.log('\n📊 إحصائيات الرموز الملغاة:');
    console.log(`   إجمالي الرموز: ${stats.total}`);
    
    if (stats.byReason.length > 0) {
      console.log('   حسب السبب:');
      stats.byReason.forEach(item => {
        console.log(`     ${item._id}: ${item.count} رمز`);
      });
    }
    
    console.log('\n🎉 تم تنظيف الرموز بنجاح!');
    
  } catch (error) {
    console.error('❌ خطأ في تنظيف الرموز:', error);
  } finally {
    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('\n🔌 تم إغلاق الاتصال بقاعدة البيانات');
    process.exit(0);
  }
}

// دالة عرض الإحصائيات فقط
async function showStats() {
  try {
    console.log('📊 عرض إحصائيات الرموز الملغاة...');
    
    // الاتصال بقاعدة البيانات
    await mongoose.connect(config.MONGODB_URI);
    console.log('✅ تم الاتصال بقاعدة البيانات');
    
    // عرض الإحصائيات
    const stats = await BlacklistedToken.getStats();
    
    console.log('\n📊 إحصائيات الرموز الملغاة:');
    console.log(`   إجمالي الرموز: ${stats.total}`);
    
    if (stats.byReason.length > 0) {
      console.log('   حسب السبب:');
      stats.byReason.forEach(item => {
        console.log(`     ${item._id}: ${item.count} رمز`);
      });
    }
    
    // عرض الرموز الحالية
    const currentTokens = await BlacklistedToken.find({ isActive: true })
      .select('token userId reason blacklistedAt')
      .limit(10);
    
    if (currentTokens.length > 0) {
      console.log('\n🔑 الرموز الحالية (أول 10):');
      currentTokens.forEach(token => {
        console.log(`   ${token.token.substring(0, 20)}... - ${token.reason} - ${token.blacklistedAt.toLocaleDateString()}`);
      });
    }
    
  } catch (error) {
    console.error('❌ خطأ في عرض الإحصائيات:', error);
  } finally {
    // إغلاق الاتصال
    await mongoose.connection.close();
    console.log('\n🔌 تم إغلاق الاتصال بقاعدة البيانات');
    process.exit(0);
  }
}

// معالجة الأوامر
const command = process.argv[2];

switch (command) {
  case 'cleanup':
    cleanupOldTokens();
    break;
  case 'stats':
    showStats();
    break;
  default:
    console.log('🚀 Transportation Booking API - تنظيف الرموز');
    console.log('');
    console.log('📋 الأوامر المتاحة:');
    console.log('   npm run cleanup-tokens cleanup  - تنظيف الرموز القديمة');
    console.log('   npm run cleanup-tokens stats    - عرض إحصائيات الرموز');
    console.log('');
    console.log('💡 أمثلة:');
    console.log('   npm run cleanup-tokens cleanup');
    console.log('   npm run cleanup-tokens stats');
    console.log('');
    console.log('⚠️  ملاحظة: يتم تنظيف الرموز القديمة تلقائياً بعد 7 أيام');
    break;
}
