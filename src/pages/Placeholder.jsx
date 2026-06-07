import React from 'react';

export default function Placeholder({ title }) {
  return (
    <div className="p-6">
      <h1 className="text-2xl font-bold text-white mb-4">{title}</h1>
      <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 text-gray-400">
        This module is under construction.
      </div>
    </div>
  );
}
