import React, { useState, useContext } from 'react';
import { AppContext } from '../../Context/AppContext';
import TrainCard from '../../components/TrainCard/TrainCard';
import BookingModal from '../../components/BookingModal/BookingModal';

const TrainSearch = () => {
  const { searchTrains, trains, loading, setTrains } = useContext(AppContext);
  const [searchData, setSearchData] = useState({
    from: '',
    to: '',
    date: ''
  });
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [selectedTrain, setSelectedTrain] = useState(null);

  const handleInputChange = (e) => {
    setSearchData({
      ...searchData,
      [e.target.name]: e.target.value
    });
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    await searchTrains(searchData.from, searchData.to, searchData.date);
  };

  const handleBookTrain = (train) => {
    setSelectedTrain(train);
    setShowBookingModal(true);
  };

  const handleCloseBookingModal = () => {
    setShowBookingModal(false);
    setSelectedTrain(null);
  };

  // Get tomorrow's date as minimum date
  const getTomorrowDate = () => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split('T')[0];
  };

  // Popular stations for quick selection
  const popularStations = [
    'NEW DELHI',
    'MUMBAI CENTRAL',
    'CHENNAI CENTRAL',
    'KOLKATA',
    'BANGALORE',
    'HYDERABAD',
    'PUNE',
    'AHMEDABAD',
    'JAIPUR',
    'LUCKNOW'
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-bold text-gray-900 mb-8">Search Trains</h1>

      {/* Search Form */}
      <div className="bg-white rounded-lg shadow-md p-6 mb-8">
        <form onSubmit={handleSearch} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">From Station</label>
              <input
                type="text"
                name="from"
                value={searchData.from}
                onChange={handleInputChange}
                required
                list="fromStations"
                placeholder="Enter departure station"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <datalist id="fromStations">
                {popularStations.map((station, index) => (
                  <option key={index} value={station} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">To Station</label>
              <input
                type="text"
                name="to"
                value={searchData.to}
                onChange={handleInputChange}
                required
                list="toStations"
                placeholder="Enter destination station"
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <datalist id="toStations">
                {popularStations.map((station, index) => (
                  <option key={index} value={station} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Journey Date</label>
              <input
                type="date"
                name="date"
                value={searchData.date}
                onChange={handleInputChange}
                required
                min={getTomorrowDate()}
                className="w-full px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div className="flex justify-center">
            <button
              type="submit"
              disabled={loading}
              className="bg-blue-600 text-white px-8 py-3 rounded-lg font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:opacity-50 disabled:cursor-not-allowed min-w-[200px]"
            >
              {loading ? "Searching..." : "Search Trains"}
            </button>
          </div>
        </form>
      </div>

      {/* Quick Actions */}
      <div className="bg-gray-50 rounded-lg p-4 mb-8">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Station Swap</h3>
        <div className="flex flex-wrap gap-2">
          <button
            onClick={() => setSearchData({
              ...searchData,
              from: searchData.to,
              to: searchData.from
            })}
            className="bg-blue-100 text-blue-700 px-4 py-2 rounded-md hover:bg-blue-200 transition-colors text-sm"
          >
            ⇄ Swap Stations
          </button>
          <button
            onClick={() => setSearchData({ from: '', to: '', date: '' })}
            className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md hover:bg-gray-200 transition-colors text-sm"
          >
            Clear All
          </button>
        </div>
      </div>

      {/* Search Results */}
      {trains.length > 0 && (
        <div>
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">
              Search Results ({trains.length} trains found)
            </h2>
            <button
              onClick={() => setTrains([])}
              className="text-gray-500 hover:text-gray-700"
            >
              Clear Results
            </button>
          </div>
          
          <div className="space-y-4">
            {trains.map((train, index) => (
              <TrainCard
                key={`${train.trainNumber}-${index}`}
                train={train}
                onBook={handleBookTrain}
              />
            ))}
          </div>
        </div>
      )}

      {/* No Results Message */}
      {trains.length === 0 && searchData.from && searchData.to && searchData.date && !loading && (
        <div className="text-center py-12">
          <div className="text-6xl mb-4">🚂</div>
          <p className="text-gray-500 text-lg mb-2">No trains found for your search criteria</p>
          <p className="text-gray-400">Please try different stations or dates</p>
        </div>
      )}

      {/* Booking Modal */}
      {showBookingModal && selectedTrain && (
        <BookingModal
          train={selectedTrain}
          onClose={handleCloseBookingModal}
        />
      )}

      {/* Popular Routes Section */}
      {trains.length === 0 && (
        <div className="mt-12">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Popular Routes</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              { from: 'NEW DELHI', to: 'MUMBAI CENTRAL' },
              { from: 'MUMBAI CENTRAL', to: 'CHENNAI CENTRAL' },
              { from: 'NEW DELHI', to: 'KOLKATA' },
              { from: 'BANGALORE', to: 'NEW DELHI' },
              { from: 'HYDERABAD', to: 'MUMBAI CENTRAL' },
              { from: 'PUNE', to: 'NEW DELHI' }
            ].map((route, index) => (
              <button
                key={index}
                onClick={() => setSearchData({
                  ...searchData,
                  from: route.from,
                  to: route.to
                })}
                className="bg-white p-4 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow text-left"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-gray-900">{route.from}</p>
                    <p className="text-gray-600 text-sm">to {route.to}</p>
                  </div>
                  <div className="text-gray-400">
                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                    </svg>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default TrainSearch;