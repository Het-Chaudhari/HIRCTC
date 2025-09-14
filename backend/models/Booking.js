
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  bookingId: {
    type: String,
    required: true
    // Removed unique: true from here since we're defining it in index below
  },
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  passengerUser: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PassengerUser',
    required: true
  },
  paymentCard: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'PaymentCard',
    required: true
  },
  // Train Details
  trainNumber: {
    type: String,
    required: [true, 'Train number is required']
  },
  trainName: {
    type: String,
    required: [true, 'Train name is required']
  },
  sourceStation: {
    type: String,
    required: [true, 'Source station is required']
  },
  destinationStation: {
    type: String,
    required: [true, 'Destination station is required']
  },
  departureTime: {
    type: String,
    required: [true, 'Departure time is required']
  },
  arrivalTime: {
    type: String,
    required: [true, 'Arrival time is required']
  },
  journeyDate: {
    type: Date,
    required: [true, 'Journey date is required']
  },
  classOfTravel: {
    type: String,
    required: [true, 'Class of travel is required'],
    enum: ['1A', '2A', '3A', 'CC', 'EC', 'SL', '2S']
  },
  // Booking Preferences
  seatPreference: {
    type: String,
    enum: ['WINDOW', 'AISLE', 'LOWER', 'MIDDLE', 'UPPER', 'NO_PREFERENCE'],
    default: 'NO_PREFERENCE'
  },
  quotaType: {
    type: String,
    enum: ['GENERAL', 'TATKAL', 'LADIES', 'SENIOR_CITIZEN', 'PHYSICALLY_HANDICAPPED'],
    default: 'GENERAL'
  },
  mealPreference: {
    type: String,
    enum: ['VEG', 'NON_VEG', 'JAIN', 'NO_MEAL'],
    default: 'VEG'
  },
  numberOfPassengers: {
    type: Number,
    required: true,
    min: 1,
    max: 6,
    default: 1
  },
  // Booking Status and Results
  status: {
    type: String,
    enum: ['PENDING', 'PROCESSING', 'CONFIRMED', 'WAITLISTED', 'CANCELLED', 'FAILED'],
    default: 'PENDING'
  },
  pnrNumber: {
    type: String
    // Removed sparse: true since we're defining it in index below
  },
  seatNumbers: {
    type: [String],
    default: []
  },
  coachPosition: {
    type: String
  },
  waitlistPosition: {
    type: Number
  },
  // Payment Information
  totalAmount: {
    type: Number
  },
  transactionId: {
    type: String
  },
  paymentStatus: {
    type: String,
    enum: ['PENDING', 'SUCCESS', 'FAILED', 'REFUNDED'],
    default: 'PENDING'
  },
  // Booking Process Tracking
  statusHistory: [{
    status: {
      type: String,
      required: true
    },
    message: {
      type: String
    },
    timestamp: {
      type: Date,
      default: Date.now
    },
    data: {
      type: mongoose.Schema.Types.Mixed
    }
  }],
  // Error Information
  errorMessage: {
    type: String
  },
  // Ticket Information
  ticketPath: {
    type: String
  },
  ticketGenerated: {
    type: Boolean,
    default: false
  },
  // Booking Metadata
  bookingAttempts: {
    type: Number,
    default: 1
  },
  automationData: {
    type: mongoose.Schema.Types.Mixed
  },
  // Cancellation
  cancellationReason: {
    type: String
  },
  cancelledAt: {
    type: Date
  },
  refundAmount: {
    type: Number
  }
}, {
  timestamps: true
});

// Indexes for faster queries (fixed duplicates)
bookingSchema.index({ bookingId: 1 }, { unique: true });
bookingSchema.index({ createdBy: 1, createdAt: -1 });
bookingSchema.index({ passengerUser: 1 });
bookingSchema.index({ pnrNumber: 1 }, { sparse: true });
bookingSchema.index({ status: 1 });
bookingSchema.index({ journeyDate: 1 });
bookingSchema.index({ trainNumber: 1 });

// Pre-save middleware to generate booking ID
bookingSchema.pre('save', function(next) {
  if (!this.bookingId) {
    this.bookingId = `BKG_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }
  next();
});

// Method to update booking status
bookingSchema.methods.updateStatus = async function(status, message = '', data = {}) {
  this.status = status;
  
  // Add to status history
  this.statusHistory.push({
    status,
    message,
    timestamp: new Date(),
    data
  });
  
  // Handle specific status updates
  switch (status) {
    case 'CONFIRMED':
      if (data.pnr) this.pnrNumber = data.pnr;
      if (data.amount) this.totalAmount = data.amount;
      if (data.seatNumbers) this.seatNumbers = data.seatNumbers;
      if (data.coachPosition) this.coachPosition = data.coachPosition;
      this.paymentStatus = 'SUCCESS';
      break;
    case 'WAITLISTED':
      if (data.waitlistPosition) this.waitlistPosition = data.waitlistPosition;
      break;
    case 'FAILED':
      if (message) this.errorMessage = message;
      this.paymentStatus = 'FAILED';
      break;
    case 'CANCELLED':
      this.cancelledAt = new Date();
      if (message) this.cancellationReason = message;
      if (data.refundAmount) this.refundAmount = data.refundAmount;
      break;
  }
  
  await this.save();
};

// Method to get latest status
bookingSchema.methods.getLatestStatus = function() {
  if (this.statusHistory.length === 0) return null;
  return this.statusHistory[this.statusHistory.length - 1];
};

// Static method to get bookings by date range
bookingSchema.statics.findByDateRange = function(startDate, endDate, createdBy) {
  return this.find({
    createdBy,
    journeyDate: {
      $gte: startDate,
      $lte: endDate
    }
  }).populate('passengerUser paymentCard').sort({ createdAt: -1 });
};

// Static method to get booking statistics
bookingSchema.statics.getBookingStats = async function(createdBy, days = 30) {
  const startDate = new Date();
  startDate.setDate(startDate.getDate() - days);
  
  const stats = await this.aggregate([
    {
      $match: {
        createdBy: new mongoose.Types.ObjectId(createdBy),
        createdAt: { $gte: startDate }
      }
    },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalAmount: { $sum: '$totalAmount' }
      }
    }
  ]);
  
  const result = {
    total: 0,
    confirmed: 0,
    waitlisted: 0,
    cancelled: 0,
    failed: 0,
    totalRevenue: 0
  };
  
  stats.forEach(stat => {
    result.total += stat.count;
    result[stat._id.toLowerCase()] = stat.count;
    if (stat._id === 'CONFIRMED') {
      result.totalRevenue = stat.totalAmount || 0;
    }
  });
  
  return result;
};

// Virtual for booking age
bookingSchema.virtual('bookingAge').get(function() {
  return Math.floor((Date.now() - this.createdAt) / (1000 * 60 * 60 * 24));
});

// Method to check if booking can be cancelled
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const journey = new Date(this.journeyDate);
  const hoursUntilJourney = (journey - now) / (1000 * 60 * 60);
  
  return this.status === 'CONFIRMED' && hoursUntilJourney > 4; // 4 hours before journey
};

// Method to format for frontend
bookingSchema.methods.toClientFormat = function() {
  const booking = this.toObject({ virtuals: true });
  
  return {
    ...booking,
    canCancel: this.canBeCancelled(),
    latestStatus: this.getLatestStatus(),
    bookingAge: this.bookingAge
  };
};

module.exports = mongoose.model('Booking', bookingSchema);