import React, { useState, useEffect } from 'react';
import { collection, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { Activity, ShoppingCart, FileText, CheckCircle } from 'lucide-react';
import { format } from 'date-fns';

export default function ActivityLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchLogs = async () => {
      const activities = [];
      
      // Fetch RFQs
      const rfqSnap = await getDocs(collection(db, 'rfqs'));
      rfqSnap.forEach(doc => {
        const d = doc.data();
        if (d.createdAt) {
          activities.push({
            id: `rfq-${doc.id}`,
            type: 'rfq',
            title: `RFQ Published: ${d.title}`,
            description: `A new Request for Quotation was published by ${d.createdBy || 'System'}.`,
            timestamp: new Date(d.createdAt),
            icon: <FileText size={18} className="text-blue-500" />
          });
        }
      });

      // Fetch Approvals
      const appSnap = await getDocs(collection(db, 'approvals'));
      appSnap.forEach(doc => {
        const d = doc.data();
        if (d.createdAt) {
          activities.push({
            id: `app-${doc.id}`,
            type: 'approval',
            title: `Quotation Selected & Workflow Initiated`,
            description: `Approval workflow started for Quotation #${d.quotationId.slice(-6).toUpperCase()}.`,
            timestamp: new Date(d.createdAt),
            icon: <CheckCircle size={18} className="text-yellow-500" />
          });
        }
        if (d.overallStatus === 'approved') {
          activities.push({
            id: `app-final-${doc.id}`,
            type: 'approval_final',
            title: `Quotation Final Approval`,
            description: `Quotation #${d.quotationId.slice(-6).toUpperCase()} was fully approved.`,
            // Mock timestamp for final approval to appear slightly after creation
            timestamp: new Date(new Date(d.createdAt).getTime() + 1000 * 60 * 60), 
            icon: <CheckCircle size={18} className="text-green-500" />
          });
        }
      });

      // Fetch Purchase Orders
      const poSnap = await getDocs(collection(db, 'purchaseOrders'));
      poSnap.forEach(doc => {
        const d = doc.data();
        if (d.createdAt) {
          activities.push({
            id: `po-${doc.id}`,
            type: 'po',
            title: `Purchase Order Generated: ${d.poNumber}`,
            description: `A PO of ₹${d.totalAmount} was generated.`,
            timestamp: new Date(d.createdAt),
            icon: <ShoppingCart size={18} className="text-indigo-500" />
          });
        }
      });

      // Sort by timestamp descending
      activities.sort((a, b) => b.timestamp - a.timestamp);
      setLogs(activities);
      setLoading(false);
    };

    fetchLogs();
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Activity size={24} className="text-indigo-500"/> System Activity Logs
        </h1>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 p-6">
        {loading ? (
          <p className="text-gray-500 text-center py-8">Aggregating logs...</p>
        ) : logs.length === 0 ? (
          <p className="text-gray-500 text-center py-8">No activity found in the system yet.</p>
        ) : (
          <div className="relative border-l border-gray-700 ml-4 space-y-8 pb-4">
            {logs.map((log, index) => (
              <div key={log.id} className="relative pl-8">
                <div className="absolute -left-3.5 top-1 bg-gray-800 border-2 border-gray-700 rounded-full p-1 shadow-lg shadow-gray-900 z-10">
                  {log.icon}
                </div>
                <div className="bg-gray-900/50 p-4 rounded-lg border border-gray-700 hover:border-indigo-500/30 transition-colors">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className="font-bold text-white">{log.title}</h4>
                    <span className="text-xs text-gray-500 whitespace-nowrap ml-4">
                      {format(log.timestamp, 'MMM dd, yyyy h:mm a')}
                    </span>
                  </div>
                  <p className="text-sm text-gray-400">{log.description}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
