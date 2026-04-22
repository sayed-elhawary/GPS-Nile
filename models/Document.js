const mongoose = require('mongoose');

const documentSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
    trim: true
  },
  content: {
    type: String,        // HTML content
    required: true
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',         // لو عندك نظام مستخدمين
    required: false      // حالياً هنخليه optional
  },
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

documentSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Document', documentSchema);