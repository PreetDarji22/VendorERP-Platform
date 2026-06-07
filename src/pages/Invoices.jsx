import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, where, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { Receipt, CheckCircle, Plus } from 'lucide-react';
import { useForm } from 'react-hook-form';

export default function Invoices() {
  const { user } = useAuthStore();
  const [invoices, setInvoices] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { register, handleSubmit, reset } = useForm();

  useEffect(() => {
    let q = collection(db, 'invoices');
    if (user?.role === 'vendor') {
      q = query(q, where('vendorId', '==', user.uid));
    }
    const unsub = onSnapshot(q, snap => {
      setInvoices(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
    });

    if (user?.role === 'vendor') {
      const unsubPO = onSnapshot(query(collection(db, 'purchaseOrders'), where('vendorId', '==', user.uid), where('status', '==', 'pending_payment')), snap => {
        setPurchaseOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      });
      return () => { unsub(); unsubPO(); };
    }

    return () => unsub();
  }, [user]);

  const onSubmit = async (data) => {
    try {
      const po = purchaseOrders.find(p => p.id === data.poId);
      if (!po) return toast.error('Invalid PO selected');

      await addDoc(collection(db, 'invoices'), {
        invoiceNumber: data.invoiceNumber,
        poId: po.id,
        poNumber: po.poNumber,
        vendorId: user.uid,
        vendorName: user.displayName,
        amount: Number(data.amount),
        status: 'pending_approval',
        createdAt: new Date().toISOString()
      });
      toast.success('Invoice submitted successfully');
      setIsModalOpen(false);
      reset();
    } catch (error) {
      toast.error('Failed to submit invoice');
    }
  };

  const approveInvoice = async (invoiceId) => {
    try {
      await updateDoc(doc(db, 'invoices', invoiceId), { status: 'approved_for_payment' });
      toast.success('Invoice approved for payment');
    } catch (error) {
      toast.error('Failed to approve invoice');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Invoices</h1>
        {user?.role === 'vendor' && (
          <button onClick={() => setIsModalOpen(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">
            <Plus size={18} /> Submit Invoice
          </button>
        )}
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        {invoices.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No Invoices found.</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900/50 text-gray-400 uppercase text-xs border-b border-gray-700">
              <tr>
                <th className="px-6 py-4 font-semibold">Invoice #</th>
                <th className="px-6 py-4 font-semibold">PO Ref</th>
                {user?.role !== 'vendor' && <th className="px-6 py-4 font-semibold">Vendor</th>}
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Amount</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {invoices.map(inv => (
                <tr key={inv.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-white flex items-center gap-2">
                    <Receipt size={16} className="text-indigo-400"/> {inv.invoiceNumber}
                  </td>
                  <td className="px-6 py-4 text-indigo-400">{inv.poNumber}</td>
                  {user?.role !== 'vendor' && <td className="px-6 py-4">{inv.vendorName || 'Unknown'}</td>}
                  <td className="px-6 py-4">{inv.createdAt ? format(new Date(inv.createdAt), 'MMM dd, yyyy') : 'N/A'}</td>
                  <td className="px-6 py-4 font-bold text-white">₹{inv.amount?.toLocaleString()}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded ${
                      inv.status === 'approved_for_payment' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                    }`}>
                      {inv.status.replace(/_/g, ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-right">
                    {(user?.role === 'admin' || user?.role === 'procurement_officer') && inv.status === 'pending_approval' && (
                      <button onClick={() => approveInvoice(inv.id)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium transition-colors inline-flex items-center gap-1">
                        <CheckCircle size={14}/> Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {isModalOpen && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl w-full max-w-md border border-gray-700 shadow-2xl">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center bg-gray-900/50 rounded-t-xl">
              <h2 className="text-xl font-bold text-white">Submit Invoice</h2>
              <button onClick={() => setIsModalOpen(false)} className="text-gray-400 hover:text-white transition-colors">✕</button>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Select Purchase Order</label>
                <select {...register('poId', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500">
                  <option value="">-- Choose PO --</option>
                  {purchaseOrders.map(po => (
                    <option key={po.id} value={po.id}>{po.poNumber} - ₹{po.totalAmount}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Invoice Number</label>
                <input {...register('invoiceNumber', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500" placeholder="e.g. INV-2026-001" />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-300 mb-1">Amount (₹)</label>
                <input type="number" {...register('amount', { required: true, min: 1 })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500" placeholder="0.00" />
              </div>
              <div className="pt-4 flex gap-3">
                <button type="button" onClick={() => setIsModalOpen(false)} className="flex-1 px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg font-medium transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">Submit</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
