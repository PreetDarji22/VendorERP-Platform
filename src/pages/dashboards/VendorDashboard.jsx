import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { useAuthStore } from '../../store/authStore';
import { Link } from 'react-router-dom';

export default function VendorDashboard() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    rfqsReceived: 0, openRfqs: 0,
    quotationsSubmitted: 0, acceptedQuotations: 0, rejectedQuotations: 0,
    posReceived: 0, outstandingPayments: 0
  });

  useEffect(() => {
    if (!user) return;

    // Filter RFQs strictly for this vendor by matching email
    const vQuery = query(collection(db, 'vendors'), where('email', '==', user.email));
    const unsubV = onSnapshot(vQuery, (vSnap) => {
      const vendorDocIds = vSnap.docs.map(d => d.id);
      vendorDocIds.push(user.uid);

      const rfqQuery = query(collection(db, 'rfqs'), where('status', '==', 'published'));
      const unsubR = onSnapshot(rfqQuery, (rfqSnap) => {
        const data = rfqSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        const assigned = data.filter(r => r.assignedVendorIds?.some(id => vendorDocIds.includes(id)));
        setStats(s => ({ ...s, rfqsReceived: assigned.length, openRfqs: assigned.length }));
      });
      // Handle cleanup properly in production, for now just overwriting the unsubs works okay
    });

    // Quotations strictly belonging to this vendor
    const unsubQuots = onSnapshot(query(collection(db, 'quotations'), where('vendorId', '==', user.uid)), snap => {
      let sub = 0, acc = 0, rej = 0;
      snap.docs.forEach(doc => {
        sub++;
        const status = doc.data().status;
        if (status === 'selected') acc++;
        if (status === 'rejected') rej++;
      });
      setStats(s => ({ ...s, quotationsSubmitted: sub, acceptedQuotations: acc, rejectedQuotations: rej }));
    });

    // Purchase Orders strictly belonging to this vendor
    const unsubPOs = onSnapshot(query(collection(db, 'purchaseOrders'), where('vendorId', '==', user.uid)), snap => {
      let val = 0;
      snap.docs.forEach(doc => {
        if (doc.data().status === 'pending_payment') {
          val += (Number(doc.data().totalAmount) || 0);
        }
      });
      setStats(s => ({ ...s, posReceived: snap.size, outstandingPayments: val }));
    });

    return () => {
      if (typeof unsubV === 'function') unsubV();
      unsubQuots();
      unsubPOs();
    };
  }, [user]);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Vendor Portal</h1>
        <Link to="/rfqs" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium">Browse Open RFQs</Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { label: 'RFQs Received', value: stats.rfqsReceived },
          { label: 'Open RFQs', value: stats.openRfqs },
          { label: 'Quotes Submitted', value: stats.quotationsSubmitted },
          { label: 'Accepted Quotes', value: stats.acceptedQuotations, color: 'text-green-500' },
          { label: 'Rejected Quotes', value: stats.rejectedQuotations, color: 'text-red-500' },
          { label: 'POs Received', value: stats.posReceived },
        ].map((stat, i) => (
          <div key={i} className="bg-gray-800 p-4 rounded-xl border border-gray-700 hover:border-indigo-500/50 transition-colors">
            <p className="text-sm font-medium text-gray-400">{stat.label}</p>
            <p className={`text-2xl font-bold mt-1 ${stat.color || 'text-white'}`}>{stat.value}</p>
          </div>
        ))}
        
        <div className="bg-indigo-900/20 p-4 rounded-xl border border-indigo-500/30 md:col-span-2">
          <p className="text-sm font-medium text-indigo-300">Outstanding Payments</p>
          <p className="text-3xl font-bold text-indigo-400 mt-1">₹{stats.outstandingPayments.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-gray-800 p-6 rounded-xl border border-gray-700 flex items-center justify-center flex-col gap-2 h-64">
          <h3 className="font-semibold text-white self-start w-full">Win Rate Analytics</h3>
          <div className="w-32 h-32 rounded-full border-[16px] border-indigo-600 border-r-green-500 border-t-indigo-400 border-l-indigo-800 mb-4"></div>
          <p className="text-sm text-gray-400">Mock Data Visualization</p>
      </div>
    </div>
  );
}
