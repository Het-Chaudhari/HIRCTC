import React from 'react';

const UserCard = ({ user, onEdit, onDelete }) => {
  return (
    <div className="bg-white rounded-lg shadow-md border border-gray-200 p-6 hover:shadow-lg transition-shadow">
      <div className="flex justify-between items-start mb-4">
        <div>
          <h3 className="text-xl font-semibold text-gray-900">{user.name}</h3>
          <p className="text-gray-600">{user.email}</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(user)}
            className="text-blue-600 hover:text-blue-800 p-1"
            title="Edit User"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
          </button>
          <button
            onClick={() => onDelete(user._id)}
            className="text-red-600 hover:text-red-800 p-1"
            title="Delete User"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
      
      <div className="space-y-2 text-sm">
        <div className="flex justify-between">
          <span className="text-gray-500">Phone:</span>
          <span className="text-gray-900">{user.phone}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Age:</span>
          <span className="text-gray-900">{user.age} years</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Gender:</span>
          <span className="text-gray-900">{user.gender}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">Aadhaar:</span>
          <span className="text-gray-900">****{user.aadhaarNumber.slice(-4)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-gray-500">PAN:</span>
          <span className="text-gray-900">{user.panNumber}</span>
        </div>
      </div>
      
      <div className="mt-4 pt-4 border-t border-gray-200">
        <p className="text-xs text-gray-500 mb-1">Address:</p>
        <p className="text-sm text-gray-700">{user.address}</p>
      </div>
    </div>
  );
};

export default UserCard;