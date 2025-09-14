
const mongoose = require('mongoose');

const trainSchema = new mongoose.Schema({
  trainNumber: {
    type: String,
    required: true
    // Removed unique: true from here since we're defining it in index below
  },
  trainName: {
    type: String,
    required: true
  },
  sourceStation: {
    type: String,
    required: true
  },
  destinationStation: {
    type: String,
    required: true
  },
  departureTime: {
    type: String,
    required: true
  },
  arrivalTime: {
    type: String,
    required: true
  },
  duration: {
    type: String
  },
  distance: {
    type: Number
  },
  runningDays: [{
    type: String,
    enum: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN']
  }],
  classes: [{
    name: {
      type: String,
      enum: ['1A', '2A', '3A', 'CC', 'EC', 'SL', '2S']
    },
    price: {
      type: Number
    },
    available: {
      type: Number,
      default: 0
    }
  }],
  status: {
    type: String,
    default: 'On Time'
  },
  pantryAvailable: {
    type: Boolean,
    default: false
  },
  wifiAvailable: {
    type: Boolean,
    default: false
  },
  // Cache metadata
  lastUpdated: {
    type: Date,
    default: Date.now
  },
  searchDate: {
    type: Date,
    required: true
  },
  route: {
    type: String,
    required: true // "SOURCE_DESTINATION" format
  }
}, {
  timestamps: true
});

// Indexes for faster queries (fixed duplicates)
trainSchema.index({ trainNumber: 1 }, { unique: true, sparse: true });
trainSchema.index({ route: 1, searchDate: 1 });
trainSchema.index({ sourceStation: 1, destinationStation: 1 });
trainSchema.index({ lastUpdated: 1 }, { expireAfterSeconds: 604800 }); // TTL index

// Static method to find trains by route and date
trainSchema.statics.findByRoute = function(from, to, date) {
  const route = `${from}_${to}`;
  const searchDate = new Date(date);
  
  return this.find({
    route,
    searchDate: {
      $gte: new Date(searchDate.setHours(0, 0, 0, 0)),
      $lt: new Date(searchDate.setHours(23, 59, 59, 999))
    }
  }).sort({ departureTime: 1 });
};

// Method to check if data is fresh (less than 30 minutes old)
trainSchema.methods.isFresh = function() {
  const thirtyMinutesAgo = new Date(Date.now() - 30 * 60 * 1000);
  return this.lastUpdated > thirtyMinutesAgo;
};

// Static method to clean old data
trainSchema.statics.cleanOldData = async function() {
  const threeDaysAgo = new Date(Date.now() - 3 * 24 * 60 * 60 * 1000);
  
  const result = await this.deleteMany({
    lastUpdated: { $lt: threeDaysAgo }
  });
  
  console.log(`Cleaned ${result.deletedCount} old train records`);
  return result;
};

module.exports = mongoose.model('Train', trainSchema);