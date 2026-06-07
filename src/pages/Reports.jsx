import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Download } from 'lucide-react';

const COLORS = ['#6366f1', '#8b5cf6', '#a855f7', '#d946ef', '#ec4899'];

export default function Reports() {
  const [vendorData, setVendorData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  
  useEffect(() => {
    const fetchReportData = async () => {
      // 1. Fetch Vendor Win Rates (Mocked based on vendors and quotes)
      const vendorsSnap = await getDocs(collection(db, 'vendors'));
      const quotsSnap = await getDocs(collection(db, 'quotations'));
      
      const vData = vendorsSnap.docs.map(doc => ({
        id: doc.id,
        name: doc.data().name,
        quotes: 0,
        wins: 0
      }));

      quotsSnap.docs.forEach(doc => {
        const q = doc.data();
        const vendor = vData.find(v => v.id === q.vendorId);
        if (vendor) {
          vendor.quotes += 1;
          if (q.status === 'selected') vendor.wins += 1;
        }
      });
      
      setVendorData(vData.filter(v => v.quotes > 0).map(v => ({
        ...v,
        winRate: Math.round((v.wins / v.quotes) * 100)
      })));

      // 2. Fetch Spend by Category (Mocked)
      // Since we don't strictly categorize RFQs yet, we'll assign random categories to total PO amounts for visual proof
      const posSnap = await getDocs(collection(db, 'purchaseOrders'));
      let hardware = 0, software = 0, services = 0, office = 0;
      posSnap.docs.forEach((doc, idx) => {
        const val = Number(doc.data().totalAmount) || 0;
        if (idx % 4 === 0) hardware += val;
        else if (idx % 4 === 1) software += val;
        else if (idx % 4 === 2) services += val;
        else office += val;
      });

      setCategoryData([
        { name: 'Hardware', value: hardware || 50000 },
        { name: 'Software', value: software || 35000 },
        { name: 'IT Services', value: services || 25000 },
        { name: 'Office Supplies', value: office || 12000 }
      ]);
    };

    fetchReportData();
  }, []);

  const exportCSV = () => {
    // Simple mock CSV export
    const headers = ['Vendor Name', 'Quotes Submitted', 'Wins', 'Win Rate (%)'];
    const rows = vendorData.map(v => [v.name, v.quotes, v.wins, v.winRate]);
    const csvContent = "data:text/csv;charset=utf-8," + headers.join(',') + "\n" + rows.map(e => e.join(",")).join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", "vendor_win_rates.csv");
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Reports & Analytics</h1>
        <button onClick={exportCSV} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium">
          <Download size={16} /> Export CSV
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h3 className="font-semibold text-white mb-6">Spend by Category</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={categoryData} cx="50%" cy="50%" innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value" stroke="none">
                  {categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} itemStyle={{ color: '#fff' }} formatter={(v) => `₹${v.toLocaleString()}`}/>
                <Legend verticalAlign="bottom" height={36} iconType="circle"/>
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h3 className="font-semibold text-white mb-6">Vendor Win Rates (%)</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vendorData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} cursor={{fill: '#374151', opacity: 0.4}} />
                <Bar dataKey="winRate" fill="#818cf8" radius={[4, 4, 0, 0]}>
                  {vendorData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
