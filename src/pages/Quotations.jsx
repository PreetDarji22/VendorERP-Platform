import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, updateDoc, doc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { FileCheck, ShieldCheck, Truck, Star, IndianRupee } from 'lucide-react';

export default function Quotations() {
  const { user } = useAuthStore();
  const [rfqs, setRfqs] = useState([]);
  const [quotations, setQuotations] = useState([]);
  const [selectedRfq, setSelectedRfq] = useState(null);

  useEffect(() => {
    // Only show published or closed RFQs for quotation comparison
    const unsubRfqs = onSnapshot(query(collection(db, 'rfqs'), where('status', 'in', ['published', 'closed'])), (snapshot) => {
      setRfqs(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });

    return () => unsubRfqs();
  }, []);

  useEffect(() => {
    if (!selectedRfq) return;
    const unsubQuots = onSnapshot(query(collection(db, 'quotations'), where('rfqId', '==', selectedRfq)), (snapshot) => {
      setQuotations(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubQuots();
  }, [selectedRfq]);

  const selectQuotation = async (quotation) => {
    try {
      // Create approval document
      await addDoc(collection(db, 'approvals'), {
        quotationId: quotation.id,
        rfqId: quotation.rfqId,
        vendorId: quotation.vendorId,
        totalAmount: quotation.totalAmount || quotation.grandTotal || 0,
        steps: [
          { approverName: user.displayName || 'System', role: 'procurement_officer', status: 'approved', remarks: 'Selected as L1', timestamp: new Date().toISOString() },
          { approverName: 'Pending', role: 'manager', status: 'pending', remarks: '', timestamp: null },
          { approverName: 'Pending', role: 'system', status: 'pending', remarks: 'PO Generation', timestamp: null }
        ],
        currentStep: 1,
        overallStatus: 'pending',
        createdAt: new Date().toISOString()
      });

      // Update the selected quotation Status
      await updateDoc(doc(db, 'quotations', quotation.id), { status: 'selected' });
      
      // Mark all other quotations for this RFQ as rejected
      const otherQuots = quotations.filter(q => q.id !== quotation.id);
      for (const oq of otherQuots) {
        await updateDoc(doc(db, 'quotations', oq.id), { status: 'rejected' });
      }

      // Update RFQ Status
      await updateDoc(doc(db, 'rfqs', quotation.rfqId), { status: 'closed' });

      toast.success('Quotation selected! Others rejected.');
    } catch (error) {
      toast.error('Failed to select quotation');
    }
  };

  const isRfqClosed = quotations.some(q => q.status === 'selected');

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Quotation Comparison</h1>
      </div>

      <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
        <label className="block text-sm font-medium text-gray-300 mb-2">Select RFQ to Compare Quotations</label>
        <select 
          className="w-full md:w-1/2 px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500"
          value={selectedRfq || ''}
          onChange={(e) => setSelectedRfq(e.target.value)}
        >
          <option value="">-- Choose an RFQ --</option>
          {rfqs.map(rfq => (
            <option key={rfq.id} value={rfq.id}>{rfq.title} ({rfq.status})</option>
          ))}
        </select>
      </div>

      {selectedRfq && (
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden overflow-x-auto">
          {quotations.length === 0 ? (
            <div className="p-8 text-center text-gray-500">No quotations received for this RFQ yet.</div>
          ) : (
            <table className="w-full text-left text-sm text-gray-300">
              <thead className="bg-gray-900/50 text-gray-400 uppercase text-xs">
                <tr>
                  <th className="px-6 py-4 font-semibold w-48">Criteria</th>
                  {quotations.map((q, i) => (
                    <th key={q.id} className="px-6 py-4 font-semibold min-w-[250px]">
                      <div className="flex flex-col gap-1">
                        <span className="text-white text-base">Vendor {i + 1}</span>
                        <span className="text-indigo-500">{q.vendorName}</span>
                        {q.status === 'selected' && <span className="mt-2 inline-block px-2 py-1 bg-green-500/20 text-green-500 rounded text-[10px] w-fit">SELECTED</span>}
                        {q.status === 'rejected' && <span className="mt-2 inline-block px-2 py-1 bg-red-500/20 text-red-500 rounded text-[10px] w-fit">REJECTED</span>}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-700">
                <tr className="hover:bg-gray-700/30">
                  <td className="px-6 py-4 font-medium flex items-center gap-2"><IndianRupee size={16}/> Grand Total</td>
                  {quotations.map(q => (
                    <td key={q.id} className="px-6 py-4 text-lg font-bold text-white">
                      ₹{q.totalAmount ? q.totalAmount.toLocaleString() : (q.grandTotal ? q.grandTotal.toLocaleString() : '0')}
                    </td>
                  ))}
                </tr>
                <tr className="hover:bg-gray-700/30">
                  <td className="px-6 py-4 font-medium flex items-center gap-2"><Truck size={16}/> Delivery Time</td>
                  {quotations.map(q => (
                    <td key={q.id} className="px-6 py-4">{q.deliveryDays || 'N/A'}</td>
                  ))}
                </tr>
                <tr className="hover:bg-gray-700/30">
                  <td className="px-6 py-4 font-medium flex items-center gap-2"><FileCheck size={16}/> Payment Terms</td>
                  {quotations.map(q => (
                    <td key={q.id} className="px-6 py-4 text-xs">{q.paymentTerms || 'Standard'}</td>
                  ))}
                </tr>
                <tr className="bg-gray-900/30">
                  <td className="px-6 py-4"></td>
                  {quotations.map(q => (
                    <td key={q.id} className="px-6 py-4">
                      {(user?.role === 'admin' || user?.role === 'procurement_officer') && !isRfqClosed && q.status === 'pending' ? (
                        <button 
                          onClick={() => selectQuotation(q)}
                          className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors flex items-center justify-center gap-2"
                        >
                          <ShieldCheck size={18} /> Select & Approve
                        </button>
                      ) : q.status === 'selected' ? (
                        <div className="text-green-500 font-medium flex items-center gap-2 justify-center py-2">
                          <ShieldCheck size={18} /> Approved
                        </div>
                      ) : q.status === 'rejected' ? (
                        <div className="text-red-500 font-medium flex items-center gap-2 justify-center py-2">
                          Rejected
                        </div>
                      ) : (
                        <div className="text-gray-500 py-2 text-center">Pending Selection</div>
                      )}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}
