// backend/createAdmin.js
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const dotenv = require('dotenv');
const path = require('path');

// تحميل الـ .env
dotenv.config({ path: path.join(__dirname, '.env') });

const User = require('./models/User');

async function createAdminUser() {
  try {
    // الاتصال بالداتابيز
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB successfully');

    // بيانات اليوزر (غيّرها حسب رغبتك)
    const email = "admin@nilemix.com";      // ← غيّر الإيميل
    const password = "123456";              // ← غيّر كلمة السر (هتتحول لهاش)
    const name = "الأدمن";                  // اسم اختياري

    // تحقق لو الإيميل موجود مسبقاً
    const existingUser = await User.findOne({ email });
    if (existingUser) {
      console.log('⚠️  اليوزر ده موجود بالفعل!');
      console.log('الإيميل:', email);
      process.exit(0);
    }

    // هاش الباسورد (نفس الطريقة المستخدمة في الـ login)
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // إنشاء اليوزر الجديد
    const newUser = new User({
      name: name,                    // لو عندك حقل name في الموديل
      email: email.toLowerCase(),
      password: hashedPassword,
      // لو عندك حقل role أضفه هنا، مثال:
      // role: "admin"
    });

    await newUser.save();

    console.log('🎉 تم إنشاء الأدمن بنجاح!');
    console.log('=============================');
    console.log('📧 الإيميل     :', email);
    console.log('🔑 كلمة السر   :', password);
    console.log('🔐 الباسورد مخزن مشفر');
    console.log('=============================');

  } catch (error) {
    console.error('❌ خطأ أثناء إنشاء اليوزر:');
    console.error(error.message);
  } finally {
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

createAdminUser();