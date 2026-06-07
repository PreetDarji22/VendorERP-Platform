import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const spendData = [
  { month: 'Jan', spend: 450000 },
  { month: 'Feb', spend: 680000 },
  { month: 'Mar', spend: 520000 },
  { month: 'Apr', spend: 940000 },
  { month: 'May', spend: 1150000 },
  { month: 'Jun', spend: 890000 },
];

export default function ProcurementDashboard() {
  const [stats, setStats] = useState({
    activeRfqs: 0, draftRfqs: 0,
    quotationsReceived: 0, quotationsAwaiting: 0,
    rfqsAwaitingApproval: 0, recentPOs: 0, recentInvoices: 0
  });

  const [recentPOs, setRecentPOs] = useState([]);

  useEffect(() => {
    const unsubscribes = [
      onSnapshot(query(collection(db, 'rfqs'), where('status', '==', 'published')), snap => setStats(s => ({ ...s, activeRfqs: snap.size }))),
      onSnapshot(query(collection(db, 'rfqs'), where('status', '==', 'draft')), snap => setStats(s => ({ ...s, draftRfqs: snap.size }))),
      onSnapshot(collection(db, 'quotations'), snap => setStats(s => ({ ...s, quotationsReceived: snap.size }))),
      onSnapshot(query(collection(db, 'approvals'), where('overallStatus', '==', 'pending')), snap => setStats(s => ({ ...s, rfqsAwaitingApproval: snap.size }))),
      onSnapshot(collection(db, 'purchaseOrders'), snap => {
        setStats(s => ({ ...s, recentPOs: snap.size }));
        const pos = snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
        setRecentPOs(pos.slice(0, 5));
      })
    ];
    return () => unsubscribes.forEach(u => u());
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Procurement Operations</h1>
        <div className="flex gap-2">
          <Link to="/rfqs" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium">Create RFQ</Link>
          <Link to="/quotations" className="px-4 py-2 bg-gray-800 hover:bg-gray-700 border border-gray-600 text-white rounded-lg transition-colors text-sm font-medium">Compare Quotes</Link>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'Active RFQs', value: stats.activeRfqs },
          { label: 'Draft RFQs', value: stats.draftRfqs },
          { label: 'Quotations Received', value: stats.quotationsReceived },
          { label: 'Awaiting Compare', value: stats.quotationsAwaiting },
          { label: 'Awaiting Approval', value: stats.rfqsAwaitingApproval },
          { label: 'Recent POs', value: stats.recentPOs },
          { label: 'Recent Invoices', value: stats.recentInvoices }
        ].map((stat, i) => (
          <div key={i} className="bg-gray-800 p-4 rounded-xl border border-gray-700 hover:border-indigo-500/50 transition-colors">
            <p className="text-sm font-medium text-gray-400">{stat.label}</p>
            <p className="text-2xl font-bold text-white mt-1">{stat.value}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
          <h3 className="font-semibold text-white mb-4">Recently Generated POs</h3>
          {recentPOs.length === 0 ? (
            <p className="text-gray-500 text-sm">No recent POs</p>
          ) : (
            <div className="space-y-3">
              {recentPOs.map(po => (
                <div key={po.id} className="flex justify-between items-center p-3 bg-gray-900/50 rounded-lg border border-gray-700">
                  <div>
                    <p className="text-sm font-medium text-indigo-400">{po.poNumber}</p>
                    <p className="text-xs text-gray-500">{format(new Date(po.createdAt), 'MMM dd, yyyy')}</p>
                  </div>
                  <p className="text-sm font-bold text-white">₹{po.totalAmount?.toLocaleString()}</p>
                </div>
              ))}
            </div>
          )}
        </div>
        
        <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 flex flex-col h-80">
          <h3 className="font-semibold text-white mb-4">Monthly Procurement Spend</h3>
          <div className="flex-1 w-full min-h-0">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={spendData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorSpend" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.5}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#374151" vertical={false} />
                <XAxis dataKey="month" stroke="#9ca3af" axisLine={false} tickLine={false} tick={{fontSize: 12}} />
                <YAxis stroke="#9ca3af" axisLine={false} tickLine={false} tick={{fontSize: 12}} tickFormatter={(value) => `₹${value/1000}k`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1f2937', border: '1px solid #374151', borderRadius: '0.5rem', color: '#fff' }}
                  itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                  formatter={(value) => [`₹${value.toLocaleString()}`, 'Spend']}
                />
                <Area type="monotone" dataKey="spend" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorSpend)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
