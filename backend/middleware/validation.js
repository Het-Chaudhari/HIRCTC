


const Joi = require('joi');

// Validation middleware factory
// const validate = (schema, property = 'body') => {
//   return (req, res, next) => {
//     console.log('req is',req);
//     const { error, value } = schema.validate(req[property], { 
//       abortEarly: false,
//       stripUnknown: true
//     });

//     if (error) {
//       console.log('Validation error:', error);
//       const errors = error.details.map(detail => ({
//         field: detail.path.join('.'),
//         message: detail.message
//       }));

//       return res.status(400).json({
//         success: false,
//         message: 'Validation error',
//         errors
//       });
//     }

//     req[property] = value;
//     next();
//   };
// };

// middleware/validate.js (replace your existing validate)
const validate = (schema, property = 'body') => {
  return (req, res, next) => {
    // choose where to validate: respect explicit `property`, but treat GET body as query
    const actualProperty = (property === 'body' && req.method === 'GET') ? 'query' : property;
    const data = req[actualProperty] || {};

    // small helpful debug (not full req dump)
    console.log(`Validating ${actualProperty}:`, data);

    const { error, value } = schema.validate(data, {
      abortEarly: false,
      stripUnknown: true
    });

    if (error) {
      const errors = error.details.map(detail => ({
        field: detail.path.join('.'),
        message: detail.message
      }));

      console.log('Validation error:', errors);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    // write the sanitized value back to the same place
    req[actualProperty] = value;
    next();
  };
};

module.exports = validate;


// Auth validation schemas
const authSchemas = {
  signup: Joi.object({
    name: Joi.string().min(2).max(100).required().messages({
      'string.min': 'Name must be at least 2 characters long',
      'string.max': 'Name cannot exceed 100 characters',
      'any.required': 'Name is required'
    }),
    email: Joi.string().email().required().messages({
      'string.email': 'Please provide a valid email address',
      'any.required': 'Email is required'
    }),
    password: Joi.string().min(6).required().messages({
      'string.min': 'Password must be at least 6 characters long',
      'any.required': 'Password is required'
    })
  }),

  login: Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().required()
  })
};

// Passenger user validation schema
const passengerUserSchema = Joi.object({
  name: Joi.string().min(2).max(100).required(),
  email: Joi.string().email().required(),
  phone: Joi.string().pattern(/^[6-9]\d{9}$/).required().messages({
    'string.pattern.base': 'Please provide a valid Indian phone number'
  }),
  age: Joi.number().integer().min(1).max(120).required(),
  gender: Joi.string().valid('Male', 'Female', 'Other').required(),
  aadhaarNumber: Joi.string().pattern(/^\d{12}$/).required().messages({
    'string.pattern.base': 'Aadhaar number must be 12 digits'
  }),
  panNumber: Joi.string().pattern(/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/).required().messages({
    'string.pattern.base': 'Please provide a valid PAN number (e.g., ABCDE1234F)'
  }),
  address: Joi.string().min(10).max(500).required(),
  preferredBerth: Joi.string().valid('Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper', 'No Preference').default('No Preference'),
  foodPreference: Joi.string().valid('Veg', 'Non-Veg', 'Jain', 'No Meal').default('Veg')
});

// Payment card validation schema
const paymentCardSchema = Joi.object({
  cardholderName: Joi.string().min(2).max(100).required(),
  cardNumber: Joi.string().min(13).max(19).required().custom((value, helpers) => {
    // Remove spaces and validate length
    const cleanNumber = value.replace(/\s/g, '');
    if (cleanNumber.length < 13 || cleanNumber.length > 19) {
      return helpers.error('any.invalid');
    }
    // Basic digit check
    if (!/^\d+$/.test(cleanNumber)) {
      return helpers.error('any.invalid');
    }
    return cleanNumber;
  }).messages({
    'any.invalid': 'Please provide a valid card number'
  }),
  expiryMonth: Joi.string().pattern(/^(0[1-9]|1[0-2])$/).required().messages({
    'string.pattern.base': 'Expiry month must be between 01-12'
  }),
  expiryYear: Joi.string().custom((value, helpers) => {
    const year = parseInt(value);
    const currentYear = new Date().getFullYear();
    if (year < currentYear || year > currentYear + 20) {
      return helpers.error('any.invalid');
    }
    return value;
  }).required().messages({
    'any.invalid': 'Expiry year must be valid and not expired'
  }),
  cvv: Joi.string().pattern(/^\d{3,4}$/).required().messages({
    'string.pattern.base': 'CVV must be 3 or 4 digits'
  }),
  cardType: Joi.string().valid('credit', 'debit').required(),
  bankName: Joi.string().min(2).max(100).required()
});

// Train search validation schema
const trainSearchSchema = Joi.object({
  from: Joi.string().min(2).required(),
  to: Joi.string().min(2).required(),
  date: Joi.date().min('now').required().messages({
    'date.min': 'Journey date cannot be in the past'
  })
});

// Booking validation schema
const bookingSchema = Joi.object({
  trainNumber: Joi.string().required(),
  trainName: Joi.string().required(),
  sourceStation: Joi.string().required(),
  destinationStation: Joi.string().required(),
  departureTime: Joi.string().required(),
  arrivalTime: Joi.string().required(),
  userId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Invalid user ID format'
  }),
  paymentCardId: Joi.string().pattern(/^[0-9a-fA-F]{24}$/).required().messages({
    'string.pattern.base': 'Invalid payment card ID format'
  }),
  classOfTravel: Joi.string().valid('1A', '2A', '3A', 'CC', 'EC', 'SL', '2S').required(),
  seatPreference: Joi.string().valid('WINDOW', 'AISLE', 'LOWER', 'MIDDLE', 'UPPER', 'NO_PREFERENCE').default('NO_PREFERENCE'),
  quotaType: Joi.string().valid('GENERAL', 'TATKAL', 'LADIES', 'SENIOR_CITIZEN', 'PHYSICALLY_HANDICAPPED').default('GENERAL'),
  mealPreference: Joi.string().valid('VEG', 'NON_VEG', 'JAIN', 'NO_MEAL').default('VEG'),
  numberOfPassengers: Joi.number().integer().min(1).max(6).default(1)
});

// Validation middleware functions
const validateSignup = validate(authSchemas.signup);
const validateLogin = validate(authSchemas.login);
const validatePassengerUser = validate(passengerUserSchema);
const validatePaymentCard = validate(paymentCardSchema);
const validateTrainSearch = validate(trainSearchSchema);
const validateBooking = validate(bookingSchema);

// Legacy booking validation (for your existing code)
const validateBookingRequest = (req, res, next) => {
  const schema = Joi.object({
    passengers: Joi.array().items(Joi.object({
      name: Joi.string().required(),
      age: Joi.number().integer().min(1).max(120).required(),
      gender: Joi.string().valid('Male', 'Female', 'Other').required(),
      mobile: Joi.string().pattern(/^[6-9]\d{9}$/).required(),
      email: Joi.string().email().required(),
      berthPreference: Joi.string().valid('Lower', 'Middle', 'Upper', 'Side Lower', 'Side Upper').optional()
    })).min(1).max(6).required(),
    
    trainDetails: Joi.object({
      trainNumber: Joi.string().required(),
      from: Joi.string().required(),
      to: Joi.string().required(),
      travelDate: Joi.date().min('now').required(),
      class: Joi.string().valid('1A', '2A', '3A', 'CC', 'EC', 'SL', '2S').required()
    }).required(),
    
    paymentDetails: Joi.object({
      cardNumber: Joi.string().required(),
      expiryMonth: Joi.string().pattern(/^(0[1-9]|1[0-2])$/).required(),
      expiryYear: Joi.string().required(),
      cvv: Joi.string().pattern(/^\d{3,4}$/).required(),
      cardHolderName: Joi.string().required()
    }).required(),
    
    irctcCredentials: Joi.object({
      username: Joi.string().required(),
      password: Joi.string().required()
    }).required()
  });

  const { error } = schema.validate(req.body);
  
  if (error) {
    const errors = error.details.map(detail => detail.message);
    return res.status(400).json({
      success: false,
      message: 'Validation error',
      errors
    });
  }
  
  next();
};

module.exports = {
  validate,
  validateSignup,
  validateLogin,
  validatePassengerUser,
  validatePaymentCard,
  validateTrainSearch,
  validateBooking,
  validateBookingRequest
};