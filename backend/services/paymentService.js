// services/paymentService.js
const crypto = require('crypto');

class PaymentService {
  constructor() {
    this.paymentLogs = new Map();
  }

  // Validate card details before sending to IRCTC
  validateCardDetails(paymentDetails) {
    const errors = [];

    // Basic Luhn algorithm check for card number
    if (!this.luhnCheck(paymentDetails.cardNumber)) {
      errors.push('Invalid card number');
    }

    // Check CVV format based on card type
    const cardType = this.getCardType(paymentDetails.cardNumber);
    if (cardType === 'amex' && paymentDetails.cvv.length !== 4) {
      errors.push('American Express cards require 4-digit CVV');
    } else if (cardType !== 'amex' && paymentDetails.cvv.length !== 3) {
      errors.push('Most cards require 3-digit CVV');
    }

    // Check expiry date
    const currentDate = new Date();
    const expiry = new Date(2000 + parseInt(paymentDetails.expiryYear), parseInt(paymentDetails.expiryMonth) - 1);
    
    if (expiry <= currentDate) {
      errors.push('Card has expired');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Luhn algorithm for card number validation
  luhnCheck(cardNumber) {
    let sum = 0;
    let alternate = false;
    
    for (let i = cardNumber.length - 1; i >= 0; i--) {
      let n = parseInt(cardNumber.charAt(i), 10);
      
      if (alternate) {
        n *= 2;
        if (n > 9) {
          n = (n % 10) + 1;
        }
      }
      
      sum += n;
      alternate = !alternate;
    }
    
    return (sum % 10) === 0;
  }

  // Detect card type based on card number
  getCardType(cardNumber) {
    const firstDigit = cardNumber.charAt(0);
    const firstTwoDigits = cardNumber.substring(0, 2);
    const firstFourDigits = cardNumber.substring(0, 4);

    if (firstDigit === '4') {
      return 'visa';
    } else if (firstTwoDigits >= '51' && firstTwoDigits <= '55') {
      return 'mastercard';
    } else if (firstTwoDigits === '34' || firstTwoDigits === '37') {
      return 'amex';
    } else if (firstFourDigits === '6011' || firstTwoDigits === '65') {
      return 'discover';
    } else {
      return 'unknown';
    }
  }

  // Mask card number for logging (show only first 4 and last 4 digits)
  maskCardNumber(cardNumber) {
    if (cardNumber.length < 8) return '*'.repeat(cardNumber.length);
    
    const first4 = cardNumber.substring(0, 4);
    const last4 = cardNumber.substring(cardNumber.length - 4);
    const middle = '*'.repeat(cardNumber.length - 8);
    
    return `${first4}${middle}${last4}`;
  }

  // Log payment attempt
  logPaymentAttempt(bookingId, paymentDetails, result) {
    const logEntry = {
      bookingId,
      timestamp: new Date().toISOString(),
      cardNumber: this.maskCardNumber(paymentDetails.cardNumber),
      cardType: this.getCardType(paymentDetails.cardNumber),
      amount: result.amount,
      success: result.success,
      transactionId: result.transactionId || null,
      error: result.error || null
    };

    this.paymentLogs.set(bookingId, logEntry);
    console.log('Payment attempt logged:', logEntry);
  }

  // Encrypt sensitive data (for storage if needed)
  encryptSensitiveData(data, key = process.env.ENCRYPTION_KEY || 'default-key') {
    const cipher = crypto.createCipher('aes-256-cbc', key);
    let encrypted = cipher.update(data, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    return encrypted;
  }

  // Decrypt sensitive data
  decryptSensitiveData(encryptedData, key = process.env.ENCRYPTION_KEY || 'default-key') {
    const decipher = crypto.createDecipher('aes-256-cbc', key);
    let decrypted = decipher.update(encryptedData, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }

  // Generate secure payment reference
  generatePaymentReference() {
    return `PAY_${Date.now()}_${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
  }

  // Get payment log for a booking
  getPaymentLog(bookingId) {
    return this.paymentLogs.get(bookingId);
  }

  // Clear old payment logs (for memory management)
  clearOldLogs(hoursOld = 24) {
    const cutoffTime = new Date(Date.now() - (hoursOld * 60 * 60 * 1000));
    
    for (const [bookingId, log] of this.paymentLogs.entries()) {
      if (new Date(log.timestamp) < cutoffTime) {
        this.paymentLogs.delete(bookingId);
      }
    }
  }
}

module.exports = { PaymentService };