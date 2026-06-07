import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../../firebase';
import { Link } from 'react-router-dom';
import { Clock, ShieldCheck, XCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function ManagerDashboard() {
  const [stats, setStats] = useState({
    pending: 0, approved: 0, rejected: 0, waitingValue: 0
  });
  const [pendingApprovals, setPendingApprovals] = useState([]);

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'approvals'), snap => {
      let p = 0, a = 0, r = 0, val = 0;
      const pendingList = [];
      snap.docs.forEach(doc => {
        const data = doc.data();
        if (data.overallStatus === 'pending') {
          p++;
          val += (Number(data.totalAmount) || 0);
          pendingList.push({ id: doc.id, ...data });
        }
        else if (data.overallStatus === 'approved') a++;
        else if (data.overallStatus === 'rejected') r++;
      });
      setStats({ pending: p, approved: a, rejected: r, waitingValue: val });
      setPendingApprovals(pendingList.sort((x, y) => new Date(y.createdAt) - new Date(x.createdAt)).slice(0, 5));
    });
    return () => unsub();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Manager Approvals</h1>
        <Link to="/approvals" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors text-sm font-medium">Review All Approvals</Link>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gray-800 p-6 rounded-xl border border-yellow-500/30">
          <p className="text-sm font-medium text-yellow-500 flex items-center gap-2"><Clock size={16}/> Pending</p>
          <p className="text-3xl font-bold text-white mt-2">{stats.pending}</p>
        </div>
        <div className="bg-gray-800 p-6 rounded-xl border border-green-500/30">
          <p className="text-sm font-medium text-green-500 flex items-center gap-2"><ShieldCheck size={16}/> Approved</p>
          <p className="text-3xl font-bold text-white mt-2">{stats.approved}</p>
        </div>
        <div className="bg-gray-800 p-6 rounded-xl border border-red-500/30">
          <p className="text-sm font-medium text-red-500 flex items-center gap-2"><XCircle size={16}/> Rejected</p>
          <p className="text-3xl font-bold text-white mt-2">{stats.rejected}</p>
        </div>
        <div className="bg-indigo-900/20 p-6 rounded-xl border border-indigo-500/30">
          <p className="text-sm font-medium text-indigo-400">Value Waiting</p>
          <p className="text-3xl font-bold text-indigo-300 mt-2">₹{stats.waitingValue.toLocaleString()}</p>
        </div>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700">
        <div className="p-4 border-b border-gray-700 bg-gray-900/50 flex justify-between items-center">
          <h3 className="font-semibold text-white">High Priority Approval Queue</h3>
          <span className="text-xs text-indigo-400 bg-indigo-500/10 px-2 py-1 rounded">Needs Action</span>
        </div>
        <div className="p-4">
          {pendingApprovals.length === 0 ? (
             <p className="text-gray-500 text-sm text-center py-4">No approvals pending</p>
          ) : (
            <div className="space-y-2">
              {pendingApprovals.map(app => (
                <div key={app.id} className="flex justify-between items-center p-4 bg-gray-900/30 border border-gray-700 rounded-lg hover:border-indigo-500/50 transition-colors">
                  <div>
                    <p className="text-sm font-bold text-white">Quotation #{app.quotationId.slice(-6).toUpperCase()}</p>
                    <p className="text-xs text-gray-500 mt-1">Submitted: {format(new Date(app.createdAt), 'MMM dd, h:mm a')}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-lg font-bold text-indigo-400">₹{app.totalAmount.toLocaleString()}</p>
                    <Link to="/approvals" className="text-xs text-indigo-500 hover:text-indigo-400 font-medium">Review &rarr;</Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
