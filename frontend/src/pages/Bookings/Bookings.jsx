


import React, { useState, useContext, useEffect, useRef } from 'react';
import { AppContext } from '../../Context/AppContext';
import BookingCard from '../../components/BookingCard/BookingCard';

const MIN_FETCH_INTERVAL_MS = 5000; // tune this (ms) - prevents repeated fetches

const Bookings = () => {
  const { bookings = [], fetchBookings, downloadTicket } = useContext(AppContext);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [filterStatus, setFilterStatus] = useState('ALL');
  const [sortBy, setSortBy] = useState('DATE_DESC');

  // keep ref to latest fetchBookings function
  const fetchBookingsRef = useRef(fetchBookings);
  useEffect(() => {
    fetchBookingsRef.current = fetchBookings;
  }, [fetchBookings]);

  // local timestamp guard for component instance
  const lastFetchRef = useRef(0);

  const guardedFetchBookings = async () => {
    const now = Date.now();

    // local guard
    if (now - lastFetchRef.current < MIN_FETCH_INTERVAL_MS) return;

    // global guard (prevents other instances/remounts from hammering)
    if (typeof window !== 'undefined') {
      const lastGlobal = window.__lastBookingsFetch || 0;
      if (now - lastGlobal < MIN_FETCH_INTERVAL_MS) {
        lastFetchRef.current = now;
        return;
      }
      window.__lastBookingsFetch = now;
    }

    lastFetchRef.current = now;

    try {
      if (fetchBookingsRef.current) {
        await fetchBookingsRef.current();
      }
    } catch (err) {
      // optionally log: console.error('fetchBookings failed', err);
    }
  };

  // call guarded fetch on mount (empty deps so it won't rerun on each render)
  useEffect(() => {
    const id = setTimeout(() => {
      guardedFetchBookings();
    }, 0);
    return () => clearTimeout(id);
  }, []);

  // Update filteredBookings whenever bookings/filter/sort changes
  useEffect(() => {
    let filtered = Array.isArray(bookings) ? [...bookings] : [];

    // Filter by status
    if (filterStatus !== 'ALL') {
      filtered = filtered.filter(booking => booking.status === filterStatus);
    }

    // Sort bookings (do non-mutating sort on copy)
    switch (sortBy) {
      case 'DATE_DESC':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'DATE_ASC':
        filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'TRAIN_NAME':
        filtered.sort((a, b) => (a.trainName || '').localeCompare(b.trainName || ''));
        break;
      case 'JOURNEY_DATE':
        filtered.sort((a, b) => new Date(a.journeyDate) - new Date(b.journeyDate));
        break;
      default:
        break;
    }

    setFilteredBookings(filtered);
  }, [bookings, filterStatus, sortBy]);

  // const getStatusColor = (status) => {
  //   switch ((status || '').toLowerCase()) {
  //     case 'confirmed':
  //       return 'bg-green-100 text-green-800';
  //     case 'waitlisted':
  //       return 'bg-yellow-100 text-yellow-800';
  //     case 'cancelled':
  //       return 'bg-red-100 text-red-800';
  //     case 'pending':
  //       return 'bg-blue-100 text-blue-800';
  //     default:
  //       return 'bg-gray-100 text-gray-800';
  //   }
  // };

  const handleDownloadTicket = async (bookingId) => {
    try {
      await downloadTicket(bookingId);
      // if download action changes backend state and you want to refresh:
      // guardedFetchBookings();
    } catch (err) {
      // handle error if needed
    }
  };

  const getBookingStats = () => {
    const list = Array.isArray(bookings) ? bookings : [];
    return {
      total: list.length,
      confirmed: list.filter(b => b.status === 'CONFIRMED').length,
      waitlisted: list.filter(b => b.status === 'WAITLISTED').length,
      cancelled: list.filter(b => b.status === 'CANCELLED').length,
      pending: list.filter(b => b.status === 'PENDING').length
    };
  };

  const stats = getBookingStats();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-bold text-gray-900">My Bookings</h1>
        <div className="text-sm text-gray-500">
          Total Bookings: {bookings.length}
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 mb-8">
        <div className="bg-white rounded-lg shadow-md p-4 text-center">
          <div className="text-2xl font-bold text-gray-900">{stats.total}</div>
          <div className="text-sm text-gray-600">Total</div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4 text-center">
          <div className="text-2xl font-bold text-green-600">{stats.confirmed}</div>
          <div className="text-sm text-gray-600">Confirmed</div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4 text-center">
          <div className="text-2xl font-bold text-yellow-600">{stats.waitlisted}</div>
          <div className="text-sm text-gray-600">Waitlisted</div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4 text-center">
          <div className="text-2xl font-bold text-blue-600">{stats.pending}</div>
          <div className="text-sm text-gray-600">Pending</div>
        </div>
        <div className="bg-white rounded-lg shadow-md p-4 text-center">
          <div className="text-2xl font-bold text-red-600">{stats.cancelled}</div>
          <div className="text-sm text-gray-600">Cancelled</div>
        </div>
      </div>

      {/* Filters and Sort */}
      <div className="bg-white rounded-lg shadow-md p-4 mb-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Filter by Status:</label>
            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="ALL">All</option>
              <option value="CONFIRMED">Confirmed</option>
              <option value="WAITLISTED">Waitlisted</option>
              <option value="PENDING">Pending</option>
              <option value="CANCELLED">Cancelled</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <label className="text-sm font-medium text-gray-700">Sort by:</label>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="px-3 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="DATE_DESC">Booking Date (Newest First)</option>
              <option value="DATE_ASC">Booking Date (Oldest First)</option>
              <option value="JOURNEY_DATE">Journey Date</option>
              <option value="TRAIN_NAME">Train Name</option>
            </select>
          </div>

          <div className="ml-auto text-sm text-gray-500">
            Showing {filteredBookings.length} of {bookings.length} bookings
          </div>
        </div>
      </div>

      {/* Bookings List */}
      {filteredBookings.length === 0 ? (
        <div className="text-center py-12">
          {bookings.length === 0 ? (
            <>
              <div className="text-6xl mb-4">🎫</div>
              <p className="text-gray-500 text-lg mb-2">No bookings found</p>
              <p className="text-gray-400">Your ticket bookings will appear here</p>
            </>
          ) : (
            <>
              <div className="text-6xl mb-4">🔍</div>
              <p className="text-gray-500 text-lg mb-2">No bookings match your filters</p>
              <p className="text-gray-400">Try adjusting your filter criteria</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {filteredBookings.map((booking) => (
            <BookingCard
              key={booking._id}
              booking={booking}
              onDownloadTicket={handleDownloadTicket}
            />
          ))}
        </div>
      )}

      {/* Quick Actions */}
      {bookings.length > 0 && (
        <div className="mt-8 bg-gray-50 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Actions</h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center">
              <div className="text-2xl mb-2">📊</div>
              <h4 className="font-medium text-gray-900">Booking Analytics</h4>
              <p className="text-sm text-gray-600">View detailed statistics</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">📱</div>
              <h4 className="font-medium text-gray-900">Mobile Tickets</h4>
              <p className="text-sm text-gray-600">Download mobile tickets</p>
            </div>
            <div className="text-center">
              <div className="text-2xl mb-2">🔔</div>
              <h4 className="font-medium text-gray-900">Notifications</h4>
              <p className="text-sm text-gray-600">Set booking alerts</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Bookings;
