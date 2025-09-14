import React from 'react';

const TrainCard = ({ train, onBook }) => {
  const formatTime = (time) => {
    return new Date(`2000-01-01T${time}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const calculateDuration = (departureTime, arrivalTime) => {
    const departure = new Date(`2000-01-01T${departureTime}`);
    const arrival = new Date(`2000-01-01T${arrivalTime}`);
    
    if (arrival < departure) {
      arrival.setDate(arrival.getDate() + 1);
    }
    
    const diff = arrival - departure;
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
    
    return `${hours}h ${minutes}m`;
  };

  const getClassColor = (className) => {
    switch (className?.toLowerCase()) {
      case '3a':
        return 'bg-yellow-100 text-yellow-800';
      case '2a':
        return 'bg-green-100 text-green-800';
      case '1a':
        return 'bg-purple-100 text-purple-800';
      case 'sl':
        return 'bg-blue-100 text-blue-800';
      case 'cc':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">{train.trainName}</h3>
          <p className="text-gray-600">#{train.trainNumber}</p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2">
            <span className="text-2xl">🚂</span>
            {train.runningDays && (
              <span className="text-sm text-gray-500">
                Runs: {train.runningDays.join(', ')}
              </span>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
        {/* Departure */}
        <div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {formatTime(train.departureTime)}
            </p>
            <p className="text-sm text-gray-600">{train.sourceStation}</p>
            <p className="text-xs text-gray-500">Departure</p>
          </div>
        </div>

        {/* Duration & Route */}
        <div className="flex flex-col items-center justify-center">
          <div className="flex items-center w-full mb-2">
            <div className="flex-1 border-t-2 border-dashed border-gray-300"></div>
            <div className="px-4 py-1 bg-gray-100 rounded-full text-sm font-medium text-gray-700">
              {calculateDuration(train.departureTime, train.arrivalTime)}
            </div>
            <div className="flex-1 border-t-2 border-dashed border-gray-300"></div>
          </div>
          <p className="text-xs text-gray-500">
            {train.distance ? `${train.distance} km` : 'Direct'}
          </p>
        </div>

        {/* Arrival */}
        <div>
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {formatTime(train.arrivalTime)}
            </p>
            <p className="text-sm text-gray-600">{train.destinationStation}</p>
            <p className="text-xs text-gray-500">Arrival</p>
          </div>
        </div>
      </div>

      {/* Classes and Pricing */}
      {train.classes && train.classes.length > 0 && (
        <div className="mb-4">
          <h4 className="text-sm font-medium text-gray-700 mb-2">Available Classes:</h4>
          <div className="flex flex-wrap gap-2">
            {train.classes.map((trainClass, index) => (
              <div
                key={index}
                className={`px-3 py-1 rounded-full text-sm font-medium ${getClassColor(trainClass.name)}`}
              >
                {trainClass.name}
                {trainClass.price && (
                  <span className="ml-2">₹{trainClass.price}</span>
                )}
                {trainClass.available && (
                  <span className="ml-2 text-xs">
                    ({trainClass.available} seats)
                  </span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Train Status */}
      <div className="flex justify-between items-center mb-4">
        <div className="flex items-center gap-4 text-sm text-gray-600">
          {train.status && (
            <span className={`px-2 py-1 rounded-full text-xs font-medium ${
              train.status === 'On Time' 
                ? 'bg-green-100 text-green-800' 
                : 'bg-yellow-100 text-yellow-800'
            }`}>
              {train.status}
            </span>
          )}
          {train.pantryAvailable && (
            <span className="flex items-center gap-1">
              🍽️ Pantry Available
            </span>
          )}
          {train.wifiAvailable && (
            <span className="flex items-center gap-1">
              📶 WiFi Available
            </span>
          )}
        </div>
      </div>

      {/* Action Buttons */}
      <div className="flex justify-between items-center pt-4 border-t border-gray-200">
        <div className="text-sm text-gray-500">
          Updated: {new Date().toLocaleTimeString()}
        </div>
        <button
          onClick={() => onBook(train)}
          className="bg-blue-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 transition-colors"
        >
          Book Now
        </button>
      </div>
    </div>
  );
};

export default TrainCard;