
const mongoose = require('mongoose');

const passengerUserSchema = new mongoose.Schema({
  createdBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  name: {
    type: String,
    required: [true, 'Please provide passenger name'],
    trim: true,
    maxlength: [100, 'Name cannot be more than 100 characters']
  },
  email: {
    type: String,
    required: [true, 'Please provide email'],
    lowercase: true,
    match: [/^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/, 'Please provide a valid email']
  },
  phone: {
    type: String,
    required: [true, 'Please provide phone number'],
    match: [/^[6-9]\d{9}$/, 'Please provide a valid Indian phone number']
  },
  age: {
    type: Number,
    required: [true, 'Please provide age'],
    min: [1, 'Age must be at least 1'],
    max: [120, 'Age cannot be more than 120']
  },
  gender: {
    type: String,
    required: [true, 'Please specify gender'],
    enum: {
      values: ['Male', 'Female', 'Other'],
      message: 'Gender must be Male, Female, or Other'
    }
  },
  aadhaarNumber: {
    type: String,
    required: [true, 'Please provide Aadhaar number'],
    match: [/^\d{12}$/, 'Aadhaar number must be 12 digits']
    // Removed unique: true from here since we're defining it in index below
  },
  panNumber: {
    type: String,
    required: [true, 'Please provide PAN number'],
    uppercase: true,
    match: [/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/, 'Please provide a valid PAN number']
    // Removed unique: true from here since we're defining it in index below
  },
  address: {
    type: String,
    required: [true, 'Please provide address'],
    trim: true,
    maxlength: [500, 'Address cannot be more than 500 characters']
  },
  // Additional fields for booking preferences
  preferredBerth: {
    type: String,
    enum: ['Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper', 'No Preference'],
    default: 'No Preference'
  },
  foodPreference: {
    type: String,
    enum: ['Veg', 'Non-Veg', 'Jain', 'No Meal'],
    default: 'Veg'
  },
  // Booking statistics
  totalBookings: {
    type: Number,
    default: 0
  },
  successfulBookings: {
    type: Number,
    default: 0
  },
  isActive: {
    type: Boolean,
    default: true
  }
}, {
  timestamps: true
});

// Indexes for faster queries (removed duplicates and properly configured)
passengerUserSchema.index({ createdBy: 1 });
passengerUserSchema.index({ email: 1 });
passengerUserSchema.index({ aadhaarNumber: 1 }, { unique: true, sparse: true });
passengerUserSchema.index({ panNumber: 1 }, { unique: true, sparse: true });
passengerUserSchema.index({ name: 'text', email: 'text' });

// Pre-save middleware to format data
passengerUserSchema.pre('save', function(next) {
  if (this.panNumber) {
    this.panNumber = this.panNumber.toUpperCase();
  }
  if (this.name) {
    this.name = this.name.replace(/\b\w/g, l => l.toUpperCase());
  }
  next();
});

// Method to update booking stats
passengerUserSchema.methods.updateBookingStats = async function(success = false) {
  this.totalBookings += 1;
  if (success) {
    this.successfulBookings += 1;
  }
  await this.save({ validateBeforeSave: false });
};

// Method to get booking success rate
passengerUserSchema.methods.getSuccessRate = function() {
  if (this.totalBookings === 0) return 0;
  return ((this.successfulBookings / this.totalBookings) * 100).toFixed(2);
};

// Static method to get users by criteria
passengerUserSchema.statics.findByCreator = function(creatorId) {
  return this.find({ createdBy: creatorId, isActive: true }).sort({ createdAt: -1 });
};

module.exports = mongoose.model('PassengerUser', passengerUserSchema);