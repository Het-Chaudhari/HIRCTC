import React from 'react';

const BookingCard = ({ booking, onDownloadTicket }) => {
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case 'confirmed':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'waitlisted':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'cancelled':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'pending':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const formatDate = (dateString) => { // 2025-09-13 -> 13 Sep 2025
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const formatTime = (timeString) => { // "14:30" -> "02:30 PM"
    return new Date(`2000-01-01T${timeString}`).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow">
      <div className="p-6">
        {/* Header */}
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="text-xl font-bold text-gray-900">{booking.trainName}</h3>
            <p className="text-gray-600">PNR: {booking.pnrNumber || booking._id.slice(-10)}</p>
          </div>
          <div className="flex items-center gap-3">
            <span className={`px-3 py-1 rounded-full text-sm font-medium border ${getStatusColor(booking.status)}`}>
              {booking.status || 'PENDING'}
            </span>
            {booking.status === 'CONFIRMED' && (
              <button
                onClick={() => onDownloadTicket(booking._id)}
                className="text-blue-600 hover:text-blue-800 p-2 rounded-full hover:bg-blue-50 transition-colors"
                title="Download Ticket"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* Route Information */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {formatTime(booking.departureTime)}
            </p>
            <p className="text-sm text-gray-600">{booking.sourceStation}</p>
            <p className="text-xs text-gray-500">
              {formatDate(booking.journeyDate || booking.createdAt)}
            </p>
          </div>

          <div className="flex flex-col items-center justify-center">
            <div className="flex items-center w-full mb-2">
              <div className="flex-1 border-t-2 border-dashed border-gray-300"></div>
              <div className="px-4 py-1 bg-gray-100 rounded-full text-sm font-medium text-gray-700">
                {booking.trainNumber}
              </div>
              <div className="flex-1 border-t-2 border-dashed border-gray-300"></div>
            </div>
            <p className="text-xs text-gray-500">{booking.classOfTravel}</p>
          </div>

          <div className="text-center">
            <p className="text-2xl font-bold text-gray-900">
              {formatTime(booking.arrivalTime)}
            </p>
            <p className="text-sm text-gray-600">{booking.destinationStation}</p>
            <p className="text-xs text-gray-500">
              {booking.arrivalDate ? formatDate(booking.arrivalDate) : 'Same Day'}
            </p>
          </div>
        </div>

        {/* Booking Details */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
          <div>
            <p className="text-xs text-gray-500 mb-1">Passengers</p>
            <p className="text-sm font-semibold text-gray-900">
              {booking.numberOfPassengers || 1}
            </p>
          </div>
          
          <div>
            <p className="text-xs text-gray-500 mb-1">Class</p>
            <p className="text-sm font-semibold text-gray-900">
              {booking.classOfTravel}
            </p>
          </div>
          
          <div>
            <p className="text-xs text-gray-500 mb-1">Seat Preference</p>
            <p className="text-sm font-semibold text-gray-900">
              {booking.seatPreference || 'No Preference'}
            </p>
          </div>
          
          <div>
            <p className="text-xs text-gray-500 mb-1">Total Fare</p>
            <p className="text-sm font-semibold text-gray-900">
              ₹{booking.totalAmount || 'N/A'}
            </p>
          </div>
        </div>

        {/* Additional Information */}
        {(booking.seatNumbers || booking.coachPosition || booking.quotaType) && (
          <div className="bg-gray-50 rounded-lg p-3 mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              {booking.seatNumbers && (
                <div>
                  <span className="text-gray-500">Seat Numbers:</span>
                  <span className="ml-2 font-semibold">{booking.seatNumbers}</span>
                </div>
              )}
              {booking.coachPosition && (
                <div>
                  <span className="text-gray-500">Coach:</span>
                  <span className="ml-2 font-semibold">{booking.coachPosition}</span>
                </div>
              )}
              {booking.quotaType && (
                <div>
                  <span className="text-gray-500">Quota:</span>
                  <span className="ml-2 font-semibold">{booking.quotaType}</span>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="flex justify-between items-center pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-500">
            Booked: {formatDate(booking.createdAt)}
            {booking.bookedBy && (
              <span className="ml-2">by {booking.bookedBy.name}</span>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            {booking.status === 'CONFIRMED' && (
              <span className="text-green-600 text-sm font-medium">
                ✓ Booking Confirmed
              </span>
            )}
            {booking.status === 'WAITLISTED' && booking.waitlistPosition && (
              <span className="text-yellow-600 text-sm font-medium">
                WL {booking.waitlistPosition}
              </span>
            )}
            {booking.status === 'CANCELLED' && (
              <span className="text-red-600 text-sm font-medium">
                ✗ Cancelled
              </span>
            )}
          </div>
        </div>

        {/* Action Buttons for different statuses */}
        <div className="mt-4 flex gap-2">
          {booking.status === 'CONFIRMED' && (
            <>
              <button
                onClick={() => onDownloadTicket(booking._id)}
                className="bg-blue-600 text-white px-4 py-2 rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                Download Ticket
              </button>
              <button className="bg-gray-100 text-gray-700 px-4 py-2 rounded-md text-sm font-medium hover:bg-gray-200 transition-colors">
                View Details
              </button>
            </>
          )}
          
          {booking.status === 'WAITLISTED' && (
            <button className="bg-yellow-100 text-yellow-700 px-4 py-2 rounded-md text-sm font-medium">
              Check Status
            </button>
          )}
          
          {booking.status === 'PENDING' && (
            <button className="bg-blue-100 text-blue-700 px-4 py-2 rounded-md text-sm font-medium">
              Track Booking
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default BookingCard;