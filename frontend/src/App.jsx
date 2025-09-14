


import React, { useState, useContext } from 'react';
import { Route, Routes, Navigate } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import Navbar from './components/Navbar/Navbar';
import Footer from './components/Footer/Footer';
import LoginPopup from './components/LoginPopup/LoginPopup';
import AIAgent from './components/AIAgent/AIAgent'; // Import AI Agent
import Home from './pages/Home/Home';
import Users from './pages/Users/Users';
import PaymentCards from './pages/PaymentCards/PaymentCards';
import TrainSearch from './pages/TrainSearch/TrainSearch';
import Bookings from './pages/Bookings/Bookings';
import { AppContext } from './Context/AppContext';

const App = () => {
  const [showLogin, setShowLogin] = useState(false);
  const { token } = useContext(AppContext);

  const ProtectedRoute = ({ children }) => {
    return token ? children : <Navigate to="/" replace />;
  };

  return (
    <>
      <ToastContainer 
        position="top-right"
        autoClose={3000}
        hideProgressBar={false}
        newestOnTop={false}
        closeOnClick
        rtl={false}
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme="light"
      />
      
      {showLogin && <LoginPopup setShowLogin={setShowLogin} />}
      
      <div className="min-h-screen bg-gray-50">
        <Navbar setShowLogin={setShowLogin} />
        
        <main className="pt-16 pb-20">
          <Routes>
            <Route path="/" element={<Home setShowLogin={setShowLogin} />} />
            <Route 
              path="/users" 
              element={
                <ProtectedRoute>
                  <Users />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/payment-cards" 
              element={
                <ProtectedRoute>
                  <PaymentCards />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/train-search" 
              element={
                <ProtectedRoute>
                  <TrainSearch />
                </ProtectedRoute>
              } 
            />
            <Route 
              path="/bookings" 
              element={
                <ProtectedRoute>
                  <Bookings />
                </ProtectedRoute>
              } 
            />
          </Routes>
        </main>
        
        <Footer />
        
        {/* AI Agent - Shows only when user is authenticated */}
        <AIAgent />
      </div>
    </>
  );
};

export default App;