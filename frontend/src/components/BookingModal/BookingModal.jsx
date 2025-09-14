import React, { useState, useContext, useEffect } from 'react';
import { AppContext } from '../../Context/AppContext';

const BookingModal = ({ train, onClose }) => {
  const { users, paymentCards, bookTicket, loading } = useContext(AppContext);
  const [selectedUser, setSelectedUser] = useState('');
  const [selectedCard, setSelectedCard] = useState('');
  const [selectedClass, setSelectedClass] = useState('');
  const [seatPreference, setSeatPreference] = useState('');
  const [bookingDetails, setBookingDetails] = useState({
    passengers: 1,
    quotaType: 'GENERAL',
    mealPreference: 'VEG'
  });

  useEffect(() => {
    if (train.classes && train.classes.length > 0) {
      setSelectedClass(train.classes[0].name);
    }
  }, [train]);

  const handleInputChange = (e) => {
    setBookingDetails({
      ...bookingDetails,
      [e.target.name]: e.target.value
    });
  };

  const handleBooking = async () => {
    if (!selectedUser || !selectedCard || !selectedClass) {
      alert('Please select user, payment card, and class');
      return;
    }

    const bookingData = {
      trainNumber: train.trainNumber,
      trainName: train.trainName,
      sourceStation: train.sourceStation,
      destinationStation: train.destinationStation,
      departureTime: train.departureTime,
      arrivalTime: train.arrivalTime,
      userId: selectedUser,
      paymentCardId: selectedCard,
      classOfTravel: selectedClass,
      seatPreference,
      quotaType: bookingDetails.quotaType,
      mealPreference: bookingDetails.mealPreference,
      numberOfPassengers: parseInt(bookingDetails.passengers)
    };
    console.log("Final booking data:", bookingData);
    const booking = await bookTicket(bookingData);
    if (booking) {
      onClose();
    }
  };

  const getSelectedClassPrice = () => {
    if (train.classes && selectedClass) {
      const classInfo = train.classes.find(c => c.name === selectedClass);
      return classInfo?.price || 0;
    }
    return 0;
  };

  const getTotalPrice = () => {
    const basePrice = getSelectedClassPrice();
    return basePrice * parseInt(bookingDetails.passengers);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl max-h-screen overflow-y-auto">
        <div className="p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-2xl font-bold text-gray-900">Book Ticket</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600 text-2xl"
            >
              ×
            </button>
          </div>

          {/* Train Information */}
          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h3 className="font-semibold text-gray-900 mb-2">{train.trainName}</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm text-gray-600">
              <div>
                <span className="font-medium">From:</span> {train.sourceStation}
                <br />
                <span className="font-medium">Departure:</span> {train.departureTime}
              </div>
              <div>
                <span className="font-medium">To:</span> {train.destinationStation}
                <br />
                <span className="font-medium">Arrival:</span> {train.arrivalTime}
              </div>
              <div>
                <span className="font-medium">Train #:</span> {train.trainNumber}
              </div>
            </div>
          </div>

          <div className="space-y-6">
            {/* User Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select User *
              </label>
              <select
                value={selectedUser}
                onChange={(e) => setSelectedUser(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose a user...</option>
                {users.map((user) => (
                  <option key={user._id} value={user._id}>
                    {user.name} ({user.email})
                  </option>
                ))}
              </select>
              {users.length === 0 && (
                <p className="text-sm text-red-600 mt-1">
                  No users found. Please add a user first.
                </p>
              )}
            </div>

            {/* Payment Card Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Select Payment Card *
              </label>
              <select
                value={selectedCard}
                onChange={(e) => setSelectedCard(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                required
              >
                <option value="">Choose a payment card...</option>
                {paymentCards.map((card) => (
                  <option key={card._id} value={card._id}>
                    {card.bankName} - ****{card.cardNumber.slice(-4)} ({card.cardType})
                  </option>
                ))}
              </select>
              {paymentCards.length === 0 && (
                <p className="text-sm text-red-600 mt-1">
                  No payment cards found. Please add a card first.
                </p>
              )}
            </div>

            {/* Class Selection */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Travel Class *
              </label>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {train.classes?.map((trainClass) => (
                  <label
                    key={trainClass.name}
                    className={`border rounded-lg p-3 cursor-pointer transition-colors ${
                      selectedClass === trainClass.name
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-300 hover:border-gray-400'
                    }`}
                  >
                    <input
                      type="radio"
                      name="class"
                      value={trainClass.name}
                      checked={selectedClass === trainClass.name}
                      onChange={(e) => setSelectedClass(e.target.value)}
                      className="sr-only"
                    />
                    <div className="text-center">
                      <div className="font-semibold">{trainClass.name}</div>
                      {trainClass.price && (
                        <div className="text-sm text-gray-600">₹{trainClass.price}</div>
                      )}
                      {trainClass.available && (
                        <div className="text-xs text-green-600">
                          {trainClass.available} seats available
                        </div>
                      )}
                    </div>
                  </label>
                ))}
              </div>
            </div>

            {/* Booking Details */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Number of Passengers
                </label>
                <select
                  name="passengers"
                  value={bookingDetails.passengers}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  {[1, 2, 3, 4, 5, 6].map(num => (
                    <option key={num} value={num}>{num}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Seat Preference
                </label>
                <select
                  value={seatPreference}
                  onChange={(e) => setSeatPreference(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">No Preference</option>
                  <option value="WINDOW">Window</option>
                  <option value="AISLE">Aisle</option>
                  <option value="LOWER">Lower Berth</option>
                  <option value="MIDDLE">Middle Berth</option>
                  <option value="UPPER">Upper Berth</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Quota Type
                </label>
                <select
                  name="quotaType"
                  value={bookingDetails.quotaType}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="GENERAL">General</option>
                  <option value="TATKAL">Tatkal</option>
                  <option value="LADIES">Ladies</option>
                  <option value="SENIOR_CITIZEN">Senior Citizen</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Meal Preference
                </label>
                <select
                  name="mealPreference"
                  value={bookingDetails.mealPreference}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="VEG">Vegetarian</option>
                  <option value="NON_VEG">Non-Vegetarian</option>
                  <option value="JAIN">Jain</option>
                </select>
              </div>
            </div>

            {/* Price Summary */}
            <div className="bg-gray-50 rounded-lg p-4">
              <h4 className="font-semibold text-gray-900 mb-3">Booking Summary</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Base Fare ({selectedClass}):</span>
                  <span>₹{getSelectedClassPrice()}</span>
                </div>
                <div className="flex justify-between">
                  <span>Number of Passengers:</span>
                  <span>{bookingDetails.passengers}</span>
                </div>
                <div className="flex justify-between">
                  <span>Booking Fee:</span>
                  <span>₹40</span>
                </div>
                <div className="flex justify-between">
                  <span>Service Tax:</span>
                  <span>₹{Math.round(getTotalPrice() * 0.05)}</span>
                </div>
                <hr className="my-2" />
                <div className="flex justify-between font-semibold text-lg">
                  <span>Total Amount:</span>
                  <span>₹{getTotalPrice() + 40 + Math.round(getTotalPrice() * 0.05)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex gap-4 mt-6 pt-6 border-t border-gray-200">
            <button
              onClick={onClose}
              className="flex-1 bg-gray-300 text-gray-700 py-3 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500 transition-colors"
            >
              Cancel
            </button>
            <button
              onClick={handleBooking}
              disabled={loading || !selectedUser || !selectedCard || !selectedClass}
              className="flex-1 bg-blue-600 text-white py-3 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? "Booking..." : "Confirm Booking"}
            </button>
          </div>

          {/* Terms and Conditions */}
          <div className="mt-4 text-xs text-gray-500">
            <p>
              * By proceeding with this booking, you agree to IRCTC terms and conditions.
              Cancellation charges may apply as per IRCTC policy.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingModal;