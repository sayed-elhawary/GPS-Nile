const mongoose = require('mongoose');

const deductionSchema = new mongoose.Schema({
  employeeCode: { type: String, required: true, trim: true },
  employeeName: { type: String, required: true, trim: true },
  deductionDate: { type: Date, required: true },
  amount: { type: Number, required: true, min: 0 },
  notes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model('Deduction', deductionSchema);
