'use client';

import { useEffect, useState } from 'react';

export default function TestPage() {
  const [data, setData] = useState<object | null>(null);

  useEffect(() => {
    // Test localStorage
    console.log('Testing localStorage...');

    // Clear everything
    localStorage.clear();

    // Set test data
    localStorage.setItem('test', 'working');

    // Try to load items
    setTimeout(() => {
      const items = localStorage.getItem('freeo_items');
      setData({
        test: localStorage.getItem('test'),
        items: items ? JSON.parse(items).length : 'null',
        keys: Object.keys(localStorage).join(', ')
      });
    }, 500);
  }, []);

  return (
    <div className="p-8">
      <h1 className="text-2xl font-bold mb-4">Debug Page</h1>
      <pre className="bg-gray-100 p-4 rounded">
        {JSON.stringify(data, null, 2)}
      </pre>
    </div>
  );
}
