const Booking = require('../../models/Booking');
const PassengerUser = require('../../models/PassengerUser');
const PaymentCard = require('../../models/PaymentCard');
const { BookingService } = require('../../services/bookingService');
const path = require('path');
const fs = require('fs');

// Initialize booking service
const bookingService = new BookingService();

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private
// const createBooking = async (req, res) => {
// //  console.log('Booking request body:', req.body);
//   try {
//     const {
//       trainNumber,
//       trainName,
//       sourceStation,
//       destinationStation,
//       departureTime,
//       arrivalTime,
//       userId,
//       paymentCardId,
//       classOfTravel,
//       seatPreference,
//       quotaType,
//       mealPreference,
//       numberOfPassengers
//     } = req.body;

//     // Verify user exists and belongs to the current user
//     const passengerUser = await PassengerUser.findOne({
//       _id: userId,
//       createdBy: req.user._id,
//       isActive: true
//     });

//     if (!passengerUser) {
//       return res.status(404).json({
//         success: false,
//         message: 'Passenger user not found'
//       });
//     }

//     // Verify payment card exists and belongs to the current user
//     const paymentCard = await PaymentCard.findOne({
//       _id: paymentCardId,
//       createdBy: req.user._id,
//       isActive: true
//     });

//     if (!paymentCard) {
//       return res.status(404).json({
//         success: false,
//         message: 'Payment card not found'
//       });
//     }

//     // Calculate journey date (assuming today if not provided)
//     const journeyDate = new Date();
//     journeyDate.setDate(journeyDate.getDate() + 1); // Tomorrow by default

//     // Create booking record
//     const booking = await Booking.create({
//       createdBy: req.user._id,
//       passengerUser: userId,
//       paymentCard: paymentCardId,
//       trainNumber,
//       trainName,
//       sourceStation,
//       destinationStation,
//       departureTime,
//       arrivalTime,
//       journeyDate,
//       classOfTravel,
//       seatPreference: seatPreference || 'NO_PREFERENCE',
//       quotaType: quotaType || 'GENERAL',
//       mealPreference: mealPreference || 'VEG',
//       numberOfPassengers: numberOfPassengers || 1
//     });

//     // Update booking status to processing
//     await booking.updateStatus('PROCESSING', 'Booking initiated');

//     // Start booking process asynchronously
//     processBookingAsync(booking._id, passengerUser, paymentCard);

//     res.status(201).json({
//       success: true,
//       message: 'Booking initiated successfully',
//       bookingId: booking.bookingId,
//       booking: booking.toClientFormat()
//     });
//   } catch (error) {
//     console.error('Create booking error:', error);
    
//     if (error.name === 'ValidationError') {
//       const errors = Object.values(error.errors).map(err => ({
//         field: err.path,
//         message: err.message
//       }));
      
//       return res.status(400).json({
//         success: false,
//         message: 'Validation error',
//         errors
//       });
//     }

//     res.status(500).json({
//       success: false,
//       message: 'Server error while creating booking'
//     });
//   }
// };



// helper to generate a reasonably unique booking id (no external lib)
const generateBookingId = () => {
  return `BK${Date.now().toString(36).toUpperCase()}${Math.random().toString(36).slice(2,7).toUpperCase()}`;
};

const createBooking = async (req, res) => {
  try {
    const {
      trainNumber,
      trainName,
      sourceStation,
      destinationStation,
      departureTime,
      arrivalTime,
      userId,
      paymentCardId,
      classOfTravel,
      seatPreference,
      quotaType,
      mealPreference,
      numberOfPassengers,
      journeyDate: journeyDateInput
    } = req.body;

    // Verify passenger user
    const passengerUser = await PassengerUser.findOne({
      _id: userId,
      createdBy: req.user._id,
      isActive: true
    });
    if (!passengerUser) {
      return res.status(404).json({ success: false, message: 'Passenger user not found' });
    }

    // Verify payment card
    const paymentCard = await PaymentCard.findOne({
      _id: paymentCardId,
      createdBy: req.user._id,
      isActive: true
    });
    if (!paymentCard) {
      return res.status(404).json({ success: false, message: 'Payment card not found' });
    }

    // Journey date: prefer client-provided, otherwise default to tomorrow
    let journeyDate = journeyDateInput ? new Date(journeyDateInput) : new Date();
    if (!journeyDateInput) {
      journeyDate.setDate(journeyDate.getDate() + 1); // tomorrow
    }

    // Ensure bookingId is provided (either from client or generated)
    const bookingId = req.body.bookingId || generateBookingId();

    // Create booking record (include bookingId)
    const booking = await Booking.create({
      bookingId,
      createdBy: req.user._id,
      passengerUser: userId,
      paymentCard: paymentCardId,
      trainNumber,
      trainName,
      sourceStation,
      destinationStation,
      departureTime,
      arrivalTime,
      journeyDate,
      classOfTravel,
      seatPreference: seatPreference || 'NO_PREFERENCE',
      quotaType: quotaType || 'GENERAL',
      mealPreference: mealPreference || 'VEG',
      numberOfPassengers: numberOfPassengers || 1
    });

    // If you have an instance method updateStatus, call it. Otherwise set status & save.
    if (typeof booking.updateStatus === 'function') {
      await booking.updateStatus('PROCESSING', 'Booking initiated');
    } else {
      booking.status = 'PROCESSING';
      booking.statusMessage = 'Booking initiated';
      await booking.save();
    }

    // Fire-and-forget background processing
    processBookingAsync(booking._id, passengerUser, paymentCard);

    return res.status(201).json({
      success: true,
      message: 'Booking initiated successfully',
      bookingId: booking.bookingId,
      booking: typeof booking.toClientFormat === 'function' ? booking.toClientFormat() : booking
    });
  } catch (error) {
    console.error('Create booking error:', error);

    if (error && error.name === 'ValidationError') {
      const errors = Object.values(error.errors || {}).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({ success: false, message: 'Validation error', errors });
    }

    return res.status(500).json({ success: false, message: 'Server error while creating booking' });
  }
};


// Async function to process booking
const processBookingAsync = async (bookingId, passengerUser, paymentCard) => {
  try {
    const booking = await Booking.findById(bookingId);
    
    if (!booking) {
      console.error('Booking not found for processing:', bookingId);
      return;
    }

    // Get decrypted payment card details
    const cardDetails = paymentCard.getDecryptedCardDetails();

    // Prepare booking data for automation service
    const bookingData = {
      bookingId: booking.bookingId,
      passengers: [{
        name: passengerUser.name,
        age: passengerUser.age,
        gender: passengerUser.gender,
        mobile: passengerUser.phone,
        email: passengerUser.email,
        berthPreference: passengerUser.preferredBerth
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
        expiryMonth: paymentCard.expiryMonth,
        expiryYear: paymentCard.expiryYear,
        cvv: cardDetails.cvv,
        cardHolderName: paymentCard.cardholderName
      },
      irctcCredentials: {
        username: process.env.IRCTC_USERNAME,
        password: process.env.IRCTC_PASSWORD
      }
    };

    // Process booking using your existing automation service
    await booking.updateStatus('PROCESSING', 'Starting automated booking process');
    
    const result = await bookingService.bookTicket(bookingData);

    if (result) {
      // Booking successful
      await booking.updateStatus('CONFIRMED', 'Booking completed successfully', {
        pnr: result.pnr,
        amount: result.amount,
        seatNumbers: result.bookingSummary?.passengers?.map(p => p.seat) || []
      });

      // Update user and card statistics
      await passengerUser.updateBookingStats(true);
      await paymentCard.updateTransactionStats(true);
      
      console.log(`Booking ${booking.bookingId} completed successfully with PNR: ${result.pnr}`);
    } else {
      throw new Error('Booking failed - no result returned');
    }
  } catch (error) {
    console.error('Booking processing error:', error);
    
    // Update booking status to failed
    const booking = await Booking.findById(bookingId);
    if (booking) {
      await booking.updateStatus('FAILED', error.message);
      
      // Update statistics for failed booking
      const passengerUser = await PassengerUser.findById(booking.passengerUser);
      const paymentCard = await PaymentCard.findById(booking.paymentCard);
      
      if (passengerUser) await passengerUser.updateBookingStats(false);
      if (paymentCard) await paymentCard.updateTransactionStats(false);
    }
  }
};

// @desc    Get all bookings for logged-in user
// @route   GET /api/bookings
// @access  Private
const getBookings = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, trainNumber } = req.query;
    
    // Build query
    let query = { createdBy: req.user._id };
    
    if (status && status !== 'ALL') {
      query.status = status;
    }
    
    if (trainNumber) {
      query.trainNumber = { $regex: trainNumber, $options: 'i' };
    }

    // Execute query with pagination
    const bookings = await Booking.find(query)
      .populate('passengerUser', 'name email')
      .populate('paymentCard', 'cardNumber bankName cardBrand')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    // Get total count
    const total = await Booking.countDocuments(query);

    // Format bookings for frontend
    const formattedBookings = bookings.map(booking => booking.toClientFormat());

    res.status(200).json({
      success: true,
      bookings: formattedBookings,
      pagination: {
        current: parseInt(page),
        pages: Math.ceil(total / limit),
        total
      }
    });
  } catch (error) {
    console.error('Get bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings'
    });
  }
};

// @desc    Get single booking by ID
// @route   GET /api/bookings/:id
// @access  Private
const getBooking = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    })
    .populate('passengerUser')
    .populate('paymentCard', '-encryptedCardNumber -encryptedCvv');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    res.status(200).json({
      success: true,
      booking: booking.toClientFormat()
    });
  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking'
    });
  }
};

// @desc    Get booking status
// @route   GET /api/bookings/:bookingId/status
// @access  Private
const getBookingStatus = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      bookingId: req.params.bookingId,
      createdBy: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    const latestStatus = booking.getLatestStatus();

    res.status(200).json({
      success: true,
      status: {
        bookingId: booking.bookingId,
        currentStatus: booking.status,
        latestUpdate: latestStatus,
        statusHistory: booking.statusHistory
      }
    });
  } catch (error) {
    console.error('Get booking status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking status'
    });
  }
};

// @desc    Download ticket
// @route   GET /api/bookings/:id/download
// @access  Private
const downloadTicket = async (req, res) => {
  try {
    const booking = await Booking.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    }).populate('passengerUser');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (booking.status !== 'CONFIRMED') {
      return res.status(400).json({
        success: false,
        message: 'Ticket can only be downloaded for confirmed bookings'
      });
    }

    // Generate PDF ticket (simplified version)
    const ticketData = {
      pnr: booking.pnrNumber,
      trainNumber: booking.trainNumber,
      trainName: booking.trainName,
      from: booking.sourceStation,
      to: booking.destinationStation,
      journeyDate: booking.journeyDate,
      passengerName: booking.passengerUser.name,
      classOfTravel: booking.classOfTravel,
      seatNumbers: booking.seatNumbers,
      amount: booking.totalAmount
    };

    // Create simple text ticket (in production, you'd generate a proper PDF)
    const ticketContent = `
IRCTC E-TICKET
==============
PNR: ${ticketData.pnr}
Train: ${ticketData.trainNumber} - ${ticketData.trainName}
From: ${ticketData.from}
To: ${ticketData.to}
Journey Date: ${new Date(ticketData.journeyDate).toDateString()}
Passenger: ${ticketData.passengerName}
Class: ${ticketData.classOfTravel}
Seats: ${ticketData.seatNumbers.join(', ')}
Amount: ₹${ticketData.amount}

Generated on: ${new Date().toLocaleString()}
    `;

    res.setHeader('Content-Type', 'text/plain');
    res.setHeader('Content-Disposition', `attachment; filename="ticket-${booking.pnrNumber}.txt"`);
    res.send(ticketContent);
  } catch (error) {
    console.error('Download ticket error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while downloading ticket'
    });
  }
};

// @desc    Cancel booking
// @route   PUT /api/bookings/:id/cancel
// @access  Private
const cancelBooking = async (req, res) => {
  try {
    const { reason } = req.body;
    
    const booking = await Booking.findOne({
      _id: req.params.id,
      createdBy: req.user._id
    });

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    if (!booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'Booking cannot be cancelled at this time'
      });
    }

    // Update booking status to cancelled
    await booking.updateStatus('CANCELLED', reason || 'Cancelled by user', {
      refundAmount: booking.totalAmount * 0.8 // 80% refund (example)
    });

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      booking: booking.toClientFormat()
    });
  } catch (error) {
    console.error('Cancel booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while cancelling booking'
    });
  }
};

// @desc    Get booking statistics
// @route   GET /api/bookings/stats
// @access  Private
const getBookingStats = async (req, res) => {
  try {
    const { days = 30 } = req.query;
    
    const stats = await Booking.getBookingStats(req.user._id, parseInt(days));
    
    // Additional stats
    const recentBookings = await Booking.find({
      createdBy: req.user._id
    })
    .sort({ createdAt: -1 })
    .limit(5)
    .populate('passengerUser', 'name');

    const upcomingJourneys = await Booking.find({
      createdBy: req.user._id,
      status: 'CONFIRMED',
      journeyDate: { $gte: new Date() }
    })
    .sort({ journeyDate: 1 })
    .limit(5)
    .populate('passengerUser', 'name');

    res.status(200).json({
      success: true,
      stats: {
        ...stats,
        recentBookings: recentBookings.map(booking => ({
          id: booking._id,
          bookingId: booking.bookingId,
          trainName: booking.trainName,
          passengerName: booking.passengerUser.name,
          status: booking.status,
          createdAt: booking.createdAt
        })),
        upcomingJourneys: upcomingJourneys.map(booking => ({
          id: booking._id,
          bookingId: booking.bookingId,
          trainName: booking.trainName,
          passengerName: booking.passengerUser.name,
          journeyDate: booking.journeyDate,
          pnrNumber: booking.pnrNumber
        }))
      }
    });
  } catch (error) {
    console.error('Get booking stats error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking statistics'
    });
  }
};

module.exports = {
  createBooking,
  getBookings,
  getBooking,
  getBookingStatus,
  downloadTicket,
  cancelBooking,
  getBookingStats
};