import React from 'react';

export default function PaymentCard({ card, onDelete }) {
  const cardNumber = card?.cardNumber || '';

  const getCardBrandColor = (cardNumber) => {
    const firstDigit = cardNumber.charAt(0);
    switch (firstDigit) {
      case '4':
        return 'from-blue-500 to-blue-700'; // Visa
      case '5':
        return 'from-red-500 to-red-700'; // Mastercard
      case '3':
        return 'from-green-500 to-green-700'; // American Express
      default:
        return 'from-gray-500 to-gray-700';
    }
  };

  const getCardBrand = (cardNumber) => {
    const firstDigit = cardNumber.charAt(0);
    switch (firstDigit) {
      case '4':
        return 'Visa';
      case '5':
        return 'Mastercard';
      case '3':
        return 'American Express';
      default:
        return 'Unknown';
    }
  };

  const formatCardNumber = (cardNumber) => {
    if (!cardNumber) return '**** **** **** ****';
    const last4 = cardNumber.slice(-4);
    return `****  ****  ****  ${last4}`;
  };

  const formatExpiry = (m, y) => {
    if (!m || !y) return '--/--';
    const month = String(m).padStart(2, '0');
    const year = String(y).length === 4 ? String(y).slice(-2) : String(y);
    return `${month}/${year}`;
  };

  return (
    <div className="relative">
      {/* Credit Card Design */}
      <div
        className={`bg-gradient-to-br ${getCardBrandColor(cardNumber)} rounded-xl p-6 text-white shadow-lg transform hover:scale-105 transition-transform duration-200`}
        role="group"
        aria-label={`${getCardBrand(cardNumber)} ending ${cardNumber.slice(-4)}`}
      >
        <div className="flex justify-between items-start mb-6">
          <div>
            <p className="text-sm opacity-80">{card?.bankName || 'Bank'}</p>
            <p className="text-xs opacity-70 uppercase tracking-wide mt-1">{card?.cardType || 'Credit'}</p>
          </div>

          <div className="text-right">
            <p className="text-sm font-semibold">{getCardBrand(cardNumber)}</p>
            {/* subtle chip icon */}
            <div className="mt-2 w-10 h-6 rounded-sm bg-white bg-opacity-10 flex items-center justify-center text-xs">chip</div>
          </div>
        </div>

        <div className="mb-6">
          <p className="text-lg font-mono tracking-wider select-all">
            {formatCardNumber(cardNumber)}
          </p>
        </div>

        <div className="flex justify-between items-end">
          <div>
            <p className="text-xs opacity-70 uppercase tracking-wide mb-1">Cardholder</p>
            <p className="text-sm font-semibold">{card?.cardholderName || '—'}</p>
          </div>

          <div className="text-right">
            <p className="text-xs opacity-70 uppercase tracking-wide mb-1">Expires</p>
            <p className="text-sm font-semibold">{formatExpiry(card?.expiryMonth, card?.expiryYear)}</p>
          </div>
        </div>
      </div>

      {/* Delete Button */}
      <button
        onClick={() => onDelete?.(card?._id)}
        className="absolute -top-2 -right-2 bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center hover:bg-red-700 transition-colors shadow-lg"
        title="Delete Card"
        aria-label="Delete card"
        type="button"
      >
        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
        </svg>
      </button>
    </div>
  );
}
