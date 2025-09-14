import React from 'react';

const Footer = () => {
  return (
    <footer className="fixed bottom-0 left-0 right-0 bg-gray-800 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex justify-between items-center">
          <div className="text-sm">
            © 2025 IRCTC Auto Booking. All rights reserved.
          </div>
          <div className="text-sm">
            Made with ❤️ for automated train booking
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;