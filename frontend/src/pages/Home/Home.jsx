import React, { useContext } from 'react';
import { Link } from 'react-router-dom';
import { AppContext } from '../../Context/AppContext';

const Home = ({ setShowLogin }) => {
  const { token } = useContext(AppContext);

  const features = [
    {
      title: "Automated Booking",
      description: "Book train tickets automatically with pre-saved user details and payment cards",
      icon: "🚄"
    },
    {
      title: "User Management",
      description: "Store multiple user profiles with all necessary booking information",
      icon: "👥"
    },
    {
      title: "Payment Cards",
      description: "Securely save multiple payment methods for quick transactions",
      icon: "💳"
    },
    {
      title: "Train Search",
      description: "Search trains by route and date with real-time availability",
      icon: "🔍"
    },
    {
      title: "Booking History",
      description: "View all your past bookings and download tickets instantly",
      icon: "📋"
    },
    {
      title: "Quick Booking",
      description: "Select saved user and card for instant ticket booking",
      icon: "⚡"
    }
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
          IRCTC Auto Booking
        </h1>
        <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
          Automate your train ticket booking process. Save user details, payment cards, 
          and book tickets with just a few clicks.
        </p>
        
        {!token ? (
          <button
            onClick={() => setShowLogin(true)}
            className="bg-blue-600 text-white px-8 py-4 rounded-lg text-lg font-semibold hover:bg-blue-700 transition-colors shadow-lg"
          >
            Get Started - Login
          </button>
        ) : (
          <div className="flex flex-wrap justify-center gap-4">
            <Link
              to="/train-search"
              className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Search Trains
            </Link>
            <Link
              to="/users"
              className="bg-green-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-green-700 transition-colors"
            >
              Manage Users
            </Link>
          </div>
        )}
      </div>

      {/* Features Section */}
      <div className="mb-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-12">
          Key Features
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {features.map((feature, index) => (
            <div key={index} className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow">
              <div className="text-4xl mb-4">{feature.icon}</div>
              <h3 className="text-xl font-semibold mb-3 text-gray-900">
                {feature.title}
              </h3>
              <p className="text-gray-600">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* How It Works Section */}
      <div className="bg-gray-100 rounded-lg p-8 mb-16">
        <h2 className="text-3xl font-bold text-center text-gray-900 mb-8">
          How It Works
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <div className="text-center">
            <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              1
            </div>
            <h3 className="font-semibold mb-2">Add Users</h3>
            <p className="text-sm text-gray-600">Store user details with booking information</p>
          </div>
          <div className="text-center">
            <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              2
            </div>
            <h3 className="font-semibold mb-2">Add Payment Cards</h3>
            <p className="text-sm text-gray-600">Save payment methods securely</p>
          </div>
          <div className="text-center">
            <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              3
            </div>
            <h3 className="font-semibold mb-2">Search Trains</h3>
            <p className="text-sm text-gray-600">Find available trains for your route</p>
          </div>
          <div className="text-center">
            <div className="bg-blue-600 text-white rounded-full w-12 h-12 flex items-center justify-center mx-auto mb-4 text-xl font-bold">
              4
            </div>
            <h3 className="font-semibold mb-2">Book Instantly</h3>
            <p className="text-sm text-gray-600">Select user and card to book automatically</p>
          </div>
        </div>
      </div>

      {/* Quick Access Section (for logged in users) */}
      {token && (
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900 mb-8">
            Quick Access
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <Link
              to="/users"
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow text-center"
            >
              <div className="text-3xl mb-4">👥</div>
              <h3 className="font-semibold text-gray-900">Users</h3>
              <p className="text-sm text-gray-600 mt-2">Manage user profiles</p>
            </Link>
            <Link
              to="/payment-cards"
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow text-center"
            >
              <div className="text-3xl mb-4">💳</div>
              <h3 className="font-semibold text-gray-900">Payment Cards</h3>
              <p className="text-sm text-gray-600 mt-2">Manage payment methods</p>
            </Link>
            <Link
              to="/train-search"
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow text-center"
            >
              <div className="text-3xl mb-4">🚄</div>
              <h3 className="font-semibold text-gray-900">Search Trains</h3>
              <p className="text-sm text-gray-600 mt-2">Find and book trains</p>
            </Link>
            <Link
              to="/bookings"
              className="bg-white p-6 rounded-lg shadow-md border border-gray-200 hover:shadow-lg transition-shadow text-center"
            >
              <div className="text-3xl mb-4">📋</div>
              <h3 className="font-semibold text-gray-900">My Bookings</h3>
              <p className="text-sm text-gray-600 mt-2">View booking history</p>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
};

export default Home;