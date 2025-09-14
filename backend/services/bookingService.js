


const { IRCTCAutomation } = require('./irctcAutomation');
const { PaymentService } = require('./paymentService');
const Booking = require('../models/Booking');

class BookingService {
  constructor() {
    this.irctcAutomation = new IRCTCAutomation();
    this.paymentService = new PaymentService();
    this.bookingStatuses = new Map();
  }

  async bookTicket(bookingData) {
    const { bookingId, passengers, trainDetails, paymentDetails } = bookingData;

    // Update status to processing
    this.updateBookingStatus(bookingId, 'processing', 'Booking initiated');

    try {
      // Validate payment details first
      const paymentValidation = this.paymentService.validateCardDetails({
        cardNumber: paymentDetails.cardNumber,
        cvv: paymentDetails.cvv,
        expiryMonth: paymentDetails.expiryMonth,
        expiryYear: paymentDetails.expiryYear
      });

      if (!paymentValidation.isValid) {
        throw new Error(`Payment validation failed: ${paymentValidation.errors.join(', ')}`);
      }

      // Step 1: Login to IRCTC
      this.updateBookingStatus(bookingId, 'processing', 'Logging into IRCTC');
      await this.irctcAutomation.login(bookingData.irctcCredentials);

      // Step 2: Search for trains
      this.updateBookingStatus(bookingId, 'processing', 'Searching for trains');
      const availableTrains = await this.irctcAutomation.searchTrains(trainDetails);

      if (!availableTrains || availableTrains.length === 0) {
        throw new Error('No trains available for the specified route and date');
      }

      // Step 3: Select train and class
      this.updateBookingStatus(bookingId, 'processing', 'Selecting train and class');
      await this.irctcAutomation.selectTrain(trainDetails);

      // Step 4: Fill passenger details
      this.updateBookingStatus(bookingId, 'processing', 'Filling passenger details');
      await this.irctcAutomation.fillPassengerDetails(passengers);

      // Step 5: Review booking
      this.updateBookingStatus(bookingId, 'processing', 'Reviewing booking details');
      const bookingSummary = await this.irctcAutomation.reviewBooking();

      // Step 6: Make payment
      this.updateBookingStatus(bookingId, 'processing', 'Processing payment');
      const paymentResult = await this.irctcAutomation.makePayment(paymentDetails);

      // Log payment attempt
      this.paymentService.logPaymentAttempt(bookingId, paymentDetails, paymentResult);

      if (paymentResult.success) {
        this.updateBookingStatus(bookingId, 'completed', 'Ticket booked successfully', {
          pnr: paymentResult.pnr,
          amount: paymentResult.amount
        });

        // Update booking in database
        await this.updateBookingInDatabase(bookingId, {
          status: 'CONFIRMED',
          pnrNumber: paymentResult.pnr,
          totalAmount: paymentResult.amount,
          transactionId: paymentResult.transactionId,
          paymentStatus: 'SUCCESS'
        });

        return {
          pnr: paymentResult.pnr,
          amount: paymentResult.amount,
          bookingSummary,
          transactionId: paymentResult.transactionId
        };
      } else {
        throw new Error('Payment failed: ' + paymentResult.error);
      }

    } catch (error) {
      console.error(`Booking ${bookingId} failed:`, error.message);
      
      this.updateBookingStatus(bookingId, 'failed', error.message);
      
      // Update booking in database
      await this.updateBookingInDatabase(bookingId, {
        status: 'FAILED',
        errorMessage: error.message,
        paymentStatus: 'FAILED'
      });

      throw error;
    } finally {
      await this.irctcAutomation.cleanup();
    }
  }

  // Enhanced status update with database sync
  async updateBookingStatus(bookingId, status, message, data = {}) {
    const statusUpdate = {
      status,
      message,
      timestamp: new Date().toISOString(),
      ...data
    };

    // Update in-memory status
    this.bookingStatuses.set(bookingId, statusUpdate);

    // Update database if booking exists
    try {
      const booking = await Booking.findOne({ bookingId });
      if (booking) {
        await booking.updateStatus(status.toUpperCase(), message, data);
      }
    } catch (error) {
      console.error('Error updating booking status in database:', error);
    }

    console.log(`Booking ${bookingId}: ${status} - ${message}`);
  }

  // Update booking details in database
  async updateBookingInDatabase(bookingId, updates) {
    try {
      const booking = await Booking.findOne({ bookingId });
      if (booking) {
        Object.assign(booking, updates);
        await booking.save();
      }
    } catch (error) {
      console.error('Error updating booking in database:', error);
    }
  }

  getBookingStatus(bookingId) {
    const status = this.bookingStatuses.get(bookingId);
    if (!status) {
      throw new Error('Booking not found');
    }
    return status;
  }

  // Get booking status from database
  async getBookingStatusFromDB(bookingId) {
    try {
      const booking = await Booking.findOne({ bookingId });
      if (!booking) {
        throw new Error('Booking not found');
      }
      
      return {
        bookingId: booking.bookingId,
        status: booking.status,
        latestUpdate: booking.getLatestStatus(),
        statusHistory: booking.statusHistory,
        pnrNumber: booking.pnrNumber,
        totalAmount: booking.totalAmount,
        errorMessage: booking.errorMessage
      };
    } catch (error) {
      throw new Error('Error fetching booking status from database');
    }
  }

  // Retry failed booking
  async retryBooking(bookingId) {
    try {
      const booking = await Booking.findOne({ bookingId })
        .populate('passengerUser')
        .populate('paymentCard');

      if (!booking) {
        throw new Error('Booking not found');
      }

      if (booking.status !== 'FAILED') {
        throw new Error('Only failed bookings can be retried');
      }

      // Get decrypted payment card details
      const cardDetails = booking.paymentCard.getDecryptedCardDetails();

      // Prepare booking data for retry
      const bookingData = {
        bookingId: booking.bookingId,
        passengers: [{
          name: booking.passengerUser.name,
          age: booking.passengerUser.age,
          gender: booking.passengerUser.gender,
          mobile: booking.passengerUser.phone,
          email: booking.passengerUser.email,
          berthPreference: booking.passengerUser.preferredBerth
        }],
        trainDetails: {
          trainNumber: booking.trainNumber,
          from: booking.sourceStation,
          to: booking.destinationStation,
          travelDate: booking.journeyDate,
          class: booking.classOfTravel
        },
        paymentDetails: {
          cardNumber: cardDetails.cardNumber,
          expiryMonth: booking.paymentCard.expiryMonth,
          expiryYear: booking.paymentCard.expiryYear,
          cvv: cardDetails.cvv,
          cardHolderName: booking.paymentCard.cardholderName
        },
        irctcCredentials: {
          username: process.env.IRCTC_USERNAME,
          password: process.env.IRCTC_PASSWORD
        }
      };

      // Update booking attempts
      booking.bookingAttempts += 1;
      await booking.save();

      // Retry booking
      return await this.bookTicket(bookingData);

    } catch (error) {
      console.error('Retry booking error:', error);
      throw error;
    }
  }

  // Get booking statistics
  async getBookingStatistics(userId, days = 30) {
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - days);

      const stats = await Booking.aggregate([
        {
          $match: {
            createdBy: userId,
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
        period: `Last ${days} days`,
        total: 0,
        confirmed: 0,
        failed: 0,
        cancelled: 0,
        processing: 0,
        totalRevenue: 0,
        successRate: 0
      };

      stats.forEach(stat => {
        result.total += stat.count;
        result[stat._id.toLowerCase()] = stat.count;
        if (stat._id === 'CONFIRMED') {
          result.totalRevenue = stat.totalAmount || 0;
        }
      });

      if (result.total > 0) {
        result.successRate = ((result.confirmed / result.total) * 100).toFixed(2);
      }

      return result;
    } catch (error) {
      console.error('Error getting booking statistics:', error);
      throw error;
    }
  }

  // Clean up old status data from memory
  cleanupOldStatuses(hoursOld = 24) {
    const cutoffTime = new Date(Date.now() - (hoursOld * 60 * 60 * 1000));
    
    for (const [bookingId, status] of this.bookingStatuses.entries()) {
      if (new Date(status.timestamp) < cutoffTime) {
        this.bookingStatuses.delete(bookingId);
      }
    }

    // Also clean payment service logs
    this.paymentService.clearOldLogs(hoursOld);
  }

  async cleanup() {
    await this.irctcAutomation.cleanup();
    this.cleanupOldStatuses();
  }
}

module.exports = { BookingService };