


import React, { useState, useContext, useEffect, useRef } from 'react';
import { AppContext } from '../../Context/AppContext';
import PaymentCard from '../../components/PaymentCard/PaymentCard';

const MIN_FETCH_INTERVAL_MS = 5000; // minimum interval between API calls (tune this)

const PaymentCards = () => {
  const { paymentCards, fetchPaymentCards, addPaymentCard, deletePaymentCard } = useContext(AppContext);
  const [showAddCard, setShowAddCard] = useState(false);
  const [formData, setFormData] = useState({
    cardholderName: '',
    cardNumber: '',
    expiryMonth: '',
    expiryYear: '',
    cvv: '',
    cardType: 'credit',
    bankName: ''
  });

  // Keep ref to latest fetchPaymentCards function (in case context updates it)
  const fetchPaymentCardsRef = useRef(fetchPaymentCards);
  useEffect(() => {
    fetchPaymentCardsRef.current = fetchPaymentCards;
  }, [fetchPaymentCards]);

  // Local guard to avoid re-calls within short time window
  const lastFetchRef = useRef(0);

  const guardedFetchPaymentCards = async () => {
    const now = Date.now();

    // Local in-memory guard (per component instance)
    if (now - lastFetchRef.current < MIN_FETCH_INTERVAL_MS) {
      // Too soon, skip
      return;
    }

    // Window/global guard so other instances/remounts won't re-fire too often
    if (typeof window !== 'undefined') {
      const lastGlobal = window.__lastPaymentCardsFetch || 0;
      if (now - lastGlobal < MIN_FETCH_INTERVAL_MS) {
        // Another component or earlier mount did a recent fetch - skip
        lastFetchRef.current = now; // update local too so we don't re-enter immediately
        return;
      }
      // Update global timestamp
      window.__lastPaymentCardsFetch = now;
    }

    lastFetchRef.current = now;

    try {
      // call the latest function from ref (so we don't depend on identity in effect deps)
      if (fetchPaymentCardsRef.current) {
        await fetchPaymentCardsRef.current();
      }
    } catch (err) {
      // swallow for now or log
      // console.error('fetchPaymentCards failed', err);
    }
  };

  // Run guarded fetch once on mount. We use an empty deps array so it doesn't re-run every render.
  useEffect(() => {
    // Small microtask delay to avoid coupling to immediate re-renders
    const id = setTimeout(() => {
      guardedFetchPaymentCards();
    }, 0);

    return () => {
      clearTimeout(id);
    };
    // Intentionally empty deps: we rely on fetchPaymentCardsRef to call the latest function
  }, []);

  const handleInputChange = (e) => {
    let value = e.target.value;

    // Format card number with spaces
    if (e.target.name === 'cardNumber') {
      value = value.replace(/\s/g, '').replace(/(.{4})/g, '$1 ').trim();
    }

    setFormData({
      ...formData,
      [e.target.name]: value
    });
  };

  const resetForm = () => {
    setFormData({
      cardholderName: '',
      cardNumber: '',
      expiryMonth: '',
      expiryYear: '',
      cvv: '',
      cardType: 'credit',
      bankName: ''
    });
    setShowAddCard(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    // Remove spaces from card number before submitting
    const cardData = {
      ...formData,
      cardNumber: formData.cardNumber.replace(/\s/g, '')
    };

    const success = await addPaymentCard(cardData);
    if (success) {
      resetForm();
      // after adding a card, refresh the list — but use the guarded fetch so we don't spam
      guardedFetchPaymentCards();
    }
  };

  const handleDelete = async (cardId) => {
    if (window.confirm('Are you sure you want to delete this payment card?')) {
      await deletePaymentCard(cardId);
      // refresh (guarded)
      guardedFetchPaymentCards();
    }
  };

  // Generate year options (current year + 10 years)
  const currentYear = new Date().getFullYear();
  const yearOptions = [];
  for (let i = 0; i < 10; i++) {
    yearOptions.push(currentYear + i);
  }

  // Generate month options
  const monthOptions = [];
  for (let i = 1; i <= 12; i++) {
    monthOptions.push(i.toString().padStart(2, '0'));
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Payment Cards</h1>
        <button
          onClick={() => setShowAddCard(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
        >
          Add New Card
        </button>
      </div>

      {/* Add Card Form */}
      {showAddCard && (
        <div className="fixed inset-0 bg-black bg-opacity-50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-md">
            <form onSubmit={handleSubmit} className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">Add New Card</h2>
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-gray-400 hover:text-gray-600 text-2xl"
                >
                  ×
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Cardholder Name</label>
                  <input
                    type="text"
                    name="cardholderName"
                    value={formData.cardholderName}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Card Number</label>
                  <input
                    type="text"
                    name="cardNumber"
                    value={formData.cardNumber}
                    onChange={handleInputChange}
                    required
                    maxLength="19"
                    placeholder="1234 5678 9012 3456"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Month</label>
                    <select
                      name="expiryMonth"
                      value={formData.expiryMonth}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">MM</option>
                      {monthOptions.map(month => (
                        <option key={month} value={month}>{month}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Expiry Year</label>
                    <select
                      name="expiryYear"
                      value={formData.expiryYear}
                      onChange={handleInputChange}
                      required
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">YYYY</option>
                      {yearOptions.map(year => (
                        <option key={year} value={year}>{year}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">CVV</label>
                  <input
                    type="text"
                    name="cvv"
                    value={formData.cvv}
                    onChange={handleInputChange}
                    required
                    maxLength="4"
                    placeholder="123"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Card Type</label>
                  <select
                    name="cardType"
                    value={formData.cardType}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="credit">Credit Card</option>
                    <option value="debit">Debit Card</option>
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Bank Name</label>
                  <input
                    type="text"
                    name="bankName"
                    value={formData.bankName}
                    onChange={handleInputChange}
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="submit"
                  className="flex-1 bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  Add Card
                </button>
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 bg-gray-300 text-gray-700 py-2 px-4 rounded-md hover:bg-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-500"
                >
                  Cancel
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Cards Grid */}
      {paymentCards.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No payment cards found. Add your first card to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {paymentCards.map((card) => (
            <PaymentCard
              key={card._id}
              card={card}
              onDelete={handleDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default PaymentCards;
