import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, Legend } from 'recharts';
import { format, subDays } from 'date-fns';
import { Link } from 'react-router-dom';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    vendors: 0, rfqs: 0, quotations: 0, pos: 0, invoices: 0,
    procurementValue: 0, activeUsers: 0, pendingApprovals: 0
  });
  const [chartData, setChartData] = useState([]);

  useEffect(() => {
    const unsubscibes = [
      onSnapshot(collection(db, 'vendors'), snap => setStats(s => ({ ...s, vendors: snap.size }))),
      onSnapshot(collection(db, 'rfqs'), snap => setStats(s => ({ ...s, rfqs: snap.size }))),
      onSnapshot(collection(db, 'quotations'), snap => setStats(s => ({ ...s, quotations: snap.size }))),
      onSnapshot(collection(db, 'users'), snap => setStats(s => ({ ...s, activeUsers: snap.size }))),
      onSnapshot(collection(db, 'approvals'), snap => {
        const pending = snap.docs.filter(d => d.data().overallStatus === 'pending').length;
        setStats(s => ({ ...s, pendingApprovals: pending }));
      }),
      onSnapshot(collection(db, 'purchaseOrders'), snap => {
        const pos = snap.docs.map(d => d.data());
        const total = pos.reduce((acc, po) => acc + (Number(po.totalAmount) || 0), 0);
        setStats(s => ({ ...s, pos: pos.length, procurementValue: total }));
        
        // Mock chart data based on POS
        const last7Days = Array.from({length: 7}, (_, i) => ({
          name: format(subDays(new Date(), 6 - i), 'MMM dd'),
          spend: 0
        }));
        pos.forEach(po => {
          if (!po.createdAt) return;
          const day = last7Days.find(d => d.name === format(new Date(po.createdAt), 'MMM dd'));
          if (day) day.spend += Number(po.totalAmount) || 0;
        });
        setChartData(last7Days);
      })
    ];
    return () => unsubscibes.forEach(u => u());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">System Overview</h1>
        <div className="flex gap-3">
          <Link to="/vendors" className="px-4 py-2 bg-gray-800 hover:bg-gray-700 text-white rounded-lg border border-gray-700 transition-colors">Add Vendor</Link>
          <Link to="/reports" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors">View Reports</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { label: 'Total Vendors', value: stats.vendors },
          { label: 'Total RFQs', value: stats.rfqs },
          { label: 'Total Quotations', value: stats.quotations },
          { label: 'Total POs', value: stats.pos },
          { label: 'Total Invoices', value: stats.invoices },
          { label: 'Active Users', value: stats.activeUsers },
          { label: 'Pending Approvals', value: stats.pendingApprovals },
          { label: 'Procurement Value', value: `₹${stats.procurementValue.toLocaleString()}`, highlight: true }
        ].map((stat, i) => (
          <div key={i} className={`p-5 rounded-xl border ${stat.highlight ? 'bg-indigo-900/20 border-indigo-500/30' : 'bg-gray-800 border-gray-700'}`}>
            <p className={`text-sm font-medium ${stat.highlight ? 'text-indigo-400' : 'text-gray-400'}`}>{stat.label}</p>
            <p className={`text-2xl font-bold mt-2 ${stat.highlight ? 'text-indigo-300' : 'text-white'}`}>{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h3 className="font-semibold text-white mb-6">Monthly Procurement Spend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#818cf8" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#818cf8" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v}`} />
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} itemStyle={{ color: '#818cf8' }} />
                <Area type="monotone" dataKey="spend" stroke="#818cf8" strokeWidth={3} fillOpacity={1} fill="url(#colorSpend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Mock Approval Analytics Chart */}
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h3 className="font-semibold text-white mb-6">Approval Statistics</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={[{name: 'IT', pending: 4, approved: 10}, {name: 'HR', pending: 1, approved: 3}, {name: 'Ops', pending: 8, approved: 15}]}>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="name" stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <YAxis stroke="#9ca3af" fontSize={12} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={{ backgroundColor: '#1f2937', borderColor: '#374151', color: '#fff' }} />
                <Legend />
                <Bar dataKey="approved" fill="#818cf8" radius={[4, 4, 0, 0]} />
                <Bar dataKey="pending" fill="#4b5563" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
