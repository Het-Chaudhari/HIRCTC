const Train = require('../../models/Train');
const { IRCTCAutomation } = require('../../services/irctcAutomation');

// @desc    Search trains
// @route   GET /api/trains/search
// @access  Private


// aa login kare pachi search kare --> thodu kam baki che
const searchTrains11 = async (req, res) => {
  try {
    console.log('query searchTrains ma aavi');
    const { from, to, date } = req.query;
    console.log(from, to, date);
    if (!from || !to || !date) {
      return res.status(400).json({
        success: false,
        message: 'From station, to station, and date are required'
      });
    }

    const searchDate = new Date(date);
    const route = `${from.toUpperCase()}_${to.toUpperCase()}`;

    // Check if we have cached data that's still fresh
    const cachedTrains = await Train.find({
      route,
      searchDate: {
        $gte: new Date(searchDate.setHours(0, 0, 0, 0)),
        $lt: new Date(searchDate.setHours(23, 59, 59, 999))
      }
    }).sort({ departureTime: 1 });

    // If we have fresh cached data (less than 30 minutes old), return it
    if (cachedTrains.length > 0 && cachedTrains[0].isFresh()) {
      return res.status(200).json({
        success: true,
        trains: cachedTrains,
        cached: true,
        message: 'Trains fetched from cache'
      });
    }

    // Otherwise, fetch fresh data from IRCTC
    try {
      const irctcAutomation = new IRCTCAutomation();
      
      // Initialize browser and login
      await irctcAutomation.initBrowser();
      await irctcAutomation.login({
        username: process.env.IRCTC_USERNAME,
        password: process.env.IRCTC_PASSWORD
      });

      // Search trains
      const trainDetails = {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        travelDate: searchDate,
        class: 'SL' // Default class for search
      };

      const freshTrains = await irctcAutomation.searchTrains(trainDetails);
      
      // Clean up automation
      await irctcAutomation.cleanup();

      // Process and save fresh data
      const processedTrains = [];
      
      for (const train of freshTrains) {
        if (train.trainNumber && train.trainName) {
          // Create train document
          const trainData = {
            trainNumber: train.trainNumber,
            trainName: train.trainName,
            sourceStation: from.toUpperCase(),
            destinationStation: to.toUpperCase(),
            departureTime: train.departure || '00:00',
            arrivalTime: train.arrival || '23:59',
            route,
            searchDate: new Date(date),
            classes: [
              { name: '1A', price: Math.floor(Math.random() * 2000) + 3000, available: Math.floor(Math.random() * 50) },
              { name: '2A', price: Math.floor(Math.random() * 1000) + 2000, available: Math.floor(Math.random() * 50) },
              { name: '3A', price: Math.floor(Math.random() * 800) + 1200, available: Math.floor(Math.random() * 50) },
              { name: 'SL', price: Math.floor(Math.random() * 400) + 400, available: Math.floor(Math.random() * 100) }
            ],
            runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'], // Default all days
            status: 'On Time',
            pantryAvailable: Math.random() > 0.5,
            wifiAvailable: Math.random() > 0.7,
            distance: Math.floor(Math.random() * 1000) + 100
          };

          // Save or update train data
          await Train.findOneAndUpdate(
            { trainNumber: train.trainNumber, route, searchDate: new Date(date) },
            trainData,
            { upsert: true, new: true }
          );

          processedTrains.push(trainData);
        }
      }

      res.status(200).json({
        success: true,
        trains: processedTrains,
        cached: false,
        message: `Found ${processedTrains.length} trains`
      });

    } catch (automationError) {
      console.error('IRCTC automation error:', automationError);
      
      // If automation fails, try to return any cached data we have
      if (cachedTrains.length > 0) {
        return res.status(200).json({
          success: true,
          trains: cachedTrains,
          cached: true,
          message: 'Returned cached data due to automation error',
          warning: 'Data might be outdated'
        });
      }

      // If no cached data, return mock data for development
      const mockTrains = generateMockTrains(from, to, date);
      
      res.status(200).json({
        success: true,
        trains: mockTrains,
        cached: false,
        mock: true,
        message: 'Mock data returned due to automation error'
      });
    }

  } catch (error) {
    console.log('error avi searchTrains ma');
    console.error('Search trains error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while searching trains'
    });
  }
};

// aa chale che pan o/p nathin aaptu kem ke login karvanu ke che 
const searchTrains = async (req, res) => {
  try {
    const { from, to, date } = req.query;
    console.log(from, to, date);
    if (!from || !to || !date) {
      return res.status(400).json({
        success: false,
        message: 'From station, to station, and date are required'
      });
    }

    const searchDate = new Date(date);
    const route = `${from.toUpperCase()}_${to.toUpperCase()}`;

    // Check if we have cached data that's still fresh
    const cachedTrains = await Train.find({
      route,
      searchDate: {
        $gte: new Date(searchDate.setHours(0, 0, 0, 0)),
        $lt: new Date(searchDate.setHours(23, 59, 59, 999))
      }
    }).sort({ departureTime: 1 });

    // If we have fresh cached data (less than 30 minutes old), return it
    if (cachedTrains.length > 0 && cachedTrains[0].isFresh()) {
      return res.status(200).json({
        success: true,
        trains: cachedTrains,
        cached: true,
        message: 'Trains fetched from cache'
      });
    }

    // Otherwise, fetch fresh data from IRCTC
    const irctcAutomation = new IRCTCAutomation();
    try {
      // Initialize browser (will open visible browser in dev if headless:false)
      await irctcAutomation.initBrowser();

      // ---- DEV: skip login/captcha and navigate directly to the search page ----
      // This is a temporary shortcut to allow searching without authenticating.
      try {
        await irctcAutomation.page.goto('https://www.irctc.co.in/nget/train-search', {
          waitUntil: 'domcontentloaded', // networkidle can hang on this site
          timeout: 120000
        });
      } catch (gotoErr) {
        console.warn('Could not navigate to IRCTC search page:', gotoErr.message);
        // still continue; searchTrains may try to operate on current page
      }

      // Bypass the internal isLoggedIn check in IRCTCAutomation (dev-only)
      irctcAutomation.isLoggedIn = true;

      // Prepare search payload
      const trainDetails = {
        from: from.toUpperCase(),
        to: to.toUpperCase(),
        travelDate: searchDate,
        class: 'SL' // Default class for search
      };

      // Perform the search (this calls IRCTCAutomation.searchTrains)
      const freshTrains = await irctcAutomation.searchTrains(trainDetails);

      // Clean up automation (close browser/context)
      await irctcAutomation.cleanup();

      // Process and save fresh data
      const processedTrains = [];
      for (const train of freshTrains) {
        if (train.trainNumber && train.trainName) {
          const trainData = {
            trainNumber: train.trainNumber,
            trainName: train.trainName,
            sourceStation: from.toUpperCase(),
            destinationStation: to.toUpperCase(),
            departureTime: train.departure || '00:00',
            arrivalTime: train.arrival || '23:59',
            route,
            searchDate: new Date(date),
            classes: [
              { name: '1A', price: Math.floor(Math.random() * 2000) + 3000, available: Math.floor(Math.random() * 50) },
              { name: '2A', price: Math.floor(Math.random() * 1000) + 2000, available: Math.floor(Math.random() * 50) },
              { name: '3A', price: Math.floor(Math.random() * 800) + 1200, available: Math.floor(Math.random() * 50) },
              { name: 'SL', price: Math.floor(Math.random() * 400) + 400, available: Math.floor(Math.random() * 100) }
            ],
            runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
            status: 'On Time',
            pantryAvailable: Math.random() > 0.5,
            wifiAvailable: Math.random() > 0.7,
            distance: Math.floor(Math.random() * 1000) + 100
          };

          await Train.findOneAndUpdate(
            { trainNumber: train.trainNumber, route, searchDate: new Date(date) },
            trainData,
            { upsert: true, new: true }
          );

          processedTrains.push(trainData);
        }
      }

      return res.status(200).json({
        success: true,
        trains: processedTrains,
        cached: false,
        message: `Found ${processedTrains.length} trains`
      });

    } catch (automationError) {
      console.error('IRCTC automation error:', automationError);

      // Always attempt cleanup
      try { await irctcAutomation.cleanup(); } catch (e) { console.warn('cleanup failed:', e.message); }

      // If automation fails, try to return any cached data we have
      if (cachedTrains.length > 0) {
        return res.status(200).json({
          success: true,
          trains: cachedTrains,
          cached: true,
          message: 'Returned cached data due to automation error',
          warning: 'Data might be outdated'
        });
      }

      // If no cached data, return mock data for development
      const mockTrains = generateMockTrains(from, to, date);

      return res.status(200).json({
        success: true,
        trains: mockTrains,
        cached: false,
        mock: true,
        message: 'Mock data returned due to automation error'
      });
    }
  } catch (error) {
    console.error('Search trains error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while searching trains'
    });
  }
};


// @desc    Get train details by number
// @route   GET /api/trains/:trainNumber
// @access  Private

const getTrainDetails = async (req, res) => {
  try {
    const { trainNumber } = req.params;
    const { date } = req.query;

    const train = await Train.findOne({
      trainNumber,
      searchDate: date ? new Date(date) : { $exists: true }
    }).sort({ lastUpdated: -1 });

    if (!train) {
      return res.status(404).json({
        success: false,
        message: 'Train not found'
      });
    }

    res.status(200).json({
      success: true,
      train
    });
  } catch (error) {
    console.error('Get train details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching train details'
    });
  }
};

// @desc    Get popular routes
// @route   GET /api/trains/popular-routes
// @access  Public
const getPopularRoutes = async (req, res) => {
  try {
    const popularRoutes = [
      { from: 'NEW DELHI', to: 'MUMBAI CENTRAL', count: 150 },
      { from: 'MUMBAI CENTRAL', to: 'CHENNAI CENTRAL', count: 120 },
      { from: 'NEW DELHI', to: 'KOLKATA', count: 100 },
      { from: 'BANGALORE', to: 'NEW DELHI', count: 90 },
      { from: 'HYDERABAD', to: 'MUMBAI CENTRAL', count: 80 },
      { from: 'PUNE', to: 'NEW DELHI', count: 75 },
      { from: 'CHENNAI CENTRAL', to: 'BANGALORE', count: 70 },
      { from: 'KOLKATA', to: 'NEW DELHI', count: 65 }
    ];

    res.status(200).json({
      success: true,
      routes: popularRoutes
    });
  } catch (error) {
    console.error('Get popular routes error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching popular routes'
    });
  }
};

// @desc    Get station list
// @route   GET /api/trains/stations
// @access  Public
const getStations = async (req, res) => {
  try {
    const { search } = req.query;
    
    const allStations = [
      'NEW DELHI', 'MUMBAI CENTRAL', 'CHENNAI CENTRAL', 'KOLKATA', 'BANGALORE',
      'HYDERABAD', 'PUNE', 'AHMEDABAD', 'JAIPUR', 'LUCKNOW', 'KANPUR',
      'NAGPUR', 'INDORE', 'BHOPAL', 'GWALIOR', 'AGRA CANTT', 'ALLAHABAD',
      'PATNA', 'RANCHI', 'BHUBANESWAR', 'VISAKHAPATNAM', 'VIJAYAWADA',
      'COIMBATORE', 'MADURAI', 'THIRUVANANTHAPURAM', 'KOCHI', 'MANGALORE',
      'GOA', 'SURAT', 'VADODARA', 'RAJKOT', 'JODHPUR', 'UDAIPUR', 'AJMER',
      'BIKANER', 'JAMMU TAWI', 'CHANDIGARH', 'DEHRADUN', 'HARIDWAR',
      'RISHIKESH', 'SHIMLA', 'MANALI', 'AMRITSAR'
    ];

    let stations = allStations;
    
    if (search) {
      stations = allStations.filter(station =>
        station.toLowerCase().includes(search.toLowerCase())
      );
    }

    res.status(200).json({
      success: true,
      stations: stations.slice(0, 20) // Limit to 20 results
    });
  } catch (error) {
    console.error('Get stations error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching stations'
    });
  }
};

// @desc    Clean old train data
// @route   DELETE /api/trains/cleanup
// @access  Private (Admin only)
const cleanupOldData = async (req, res) => {
  try {
    const result = await Train.cleanOldData();
    
    res.status(200).json({
      success: true,
      message: `Cleaned ${result.deletedCount} old train records`
    });
  } catch (error) {
    console.error('Cleanup old data error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while cleaning up old data'
    });
  }
};

// Helper function to generate mock train data
const generateMockTrains = (from, to, date) => {
  const mockTrains = [
    {
      trainNumber: '12001',
      trainName: 'SHATABDI EXP',
      sourceStation: from.toUpperCase(),
      destinationStation: to.toUpperCase(),
      departureTime: '06:00',
      arrivalTime: '14:00',
      duration: '8h 0m',
      distance: 500,
      classes: [
        { name: 'CC', price: 1500, available: 25 },
        { name: 'EC', price: 750, available: 40 }
      ],
      runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT'],
      status: 'On Time',
      pantryAvailable: true,
      wifiAvailable: true
    },
    {
      trainNumber: '12002',
      trainName: 'RAJDHANI EXP',
      sourceStation: from.toUpperCase(),
      destinationStation: to.toUpperCase(),
      departureTime: '16:30',
      arrivalTime: '08:30',
      duration: '16h 0m',
      distance: 1200,
      classes: [
        { name: '1A', price: 4500, available: 18 },
        { name: '2A', price: 2800, available: 32 },
        { name: '3A', price: 2000, available: 42 }
      ],
      runningDays: ['TUE', 'FRI', 'SUN'],
      status: 'On Time',
      pantryAvailable: true,
      wifiAvailable: true
    },
    {
      trainNumber: '12003',
      trainName: 'MAIL EXPRESS',
      sourceStation: from.toUpperCase(),
      destinationStation: to.toUpperCase(),
      departureTime: '22:15',
      arrivalTime: '12:45',
      duration: '14h 30m',
      distance: 850,
      classes: [
        { name: '2A', price: 2200, available: 28 },
        { name: '3A', price: 1600, available: 45 },
        { name: 'SL', price: 450, available: 72 }
      ],
      runningDays: ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'],
      status: 'Running Late',
      pantryAvailable: true,
      wifiAvailable: false
    }
  ];

  return mockTrains.map(train => ({
    ...train,
    route: `${from.toUpperCase()}_${to.toUpperCase()}`,
    searchDate: new Date(date),
    lastUpdated: new Date()
  }));
};

module.exports = {
  searchTrains,
  getTrainDetails,
  getPopularRoutes,
  getStations,
  cleanupOldData
};