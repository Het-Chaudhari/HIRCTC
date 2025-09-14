

const mongoose = require('mongoose');

const PaymentCardSchema = new mongoose.Schema({
  cardholderName: { type: String, required: true },
  cardNumber: { type: String, required: true },
  expiryMonth: { type: String, required: true },
  expiryYear: { type: String, required: true },
  cvv: { type: String, required: true },
  cardType: { type: String },
  cardBrand: { type: String },
  bankName: { type: String },
  totalTransactions: { type: Number, default: 0 },
  successfulTransactions: { type: Number, default: 0 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  isActive: { type: Boolean, default: true }
}, { timestamps: true });

module.exports = mongoose.model('PaymentCard', PaymentCardSchema);
