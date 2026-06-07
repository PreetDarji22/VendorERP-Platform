import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { format } from 'date-fns';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';
import { ShoppingCart, CheckCircle, FileText } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function PurchaseOrders() {
  const { user } = useAuthStore();
  const [purchaseOrders, setPurchaseOrders] = useState([]);

  useEffect(() => {
    let q = collection(db, 'purchaseOrders');
    if (user?.role === 'vendor') {
      q = query(q, where('vendorId', '==', user.uid));
    }
    const unsub = onSnapshot(q, snap => {
      setPurchaseOrders(snap.docs.map(d => ({ id: d.id, ...d.data() })).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
    });
    return () => unsub();
  }, [user]);

  const markAsPaid = async (poId) => {
    try {
      await updateDoc(doc(db, 'purchaseOrders', poId), { status: 'paid' });
      toast.success('Purchase Order marked as paid');
    } catch (error) {
      toast.error('Failed to update PO status');
    }
  };

  const generatePDF = (po) => {
    const doc = new jsPDF();
    
    // Header
    doc.setFontSize(22);
    doc.setTextColor(79, 70, 229); // Indigo 600
    doc.text('VendorBridge', 14, 22);
    
    doc.setFontSize(10);
    doc.setTextColor(100, 100, 100);
    doc.text('Enterprise Procurement System', 14, 28);
    
    doc.setFontSize(16);
    doc.setTextColor(0, 0, 0);
    doc.text('PURCHASE ORDER', 14, 45);
    
    // PO Details
    doc.setFontSize(11);
    doc.text(`PO Number: ${po.poNumber}`, 14, 55);
    doc.text(`Date: ${format(new Date(po.createdAt), 'MMM dd, yyyy')}`, 14, 62);
    doc.text(`Status: ${po.status.replace('_', ' ').toUpperCase()}`, 14, 69);
    
    // Table
    doc.autoTable({
      startY: 80,
      head: [['Description', 'Amount']],
      body: [
        ['Procurement Items as per approved Quotation', `Rs. ${po.totalAmount.toLocaleString()}`],
      ],
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 11, cellPadding: 6 },
    });
    
    // Total
    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text(`Grand Total: Rs. ${po.totalAmount.toLocaleString()}`, 14, doc.lastAutoTable.finalY + 15);
    
    // Footer
    doc.setFontSize(10);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(150, 150, 150);
    doc.text('This is a computer-generated document. No signature is required.', 14, 280);
    
    doc.save(`${po.poNumber}.pdf`);
    toast.success('PDF Downloaded successfully!');
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Purchase Orders</h1>
      </div>

      <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
        {purchaseOrders.length === 0 ? (
          <div className="p-8 text-center text-gray-500">No Purchase Orders found.</div>
        ) : (
          <table className="w-full text-left text-sm text-gray-300">
            <thead className="bg-gray-900/50 text-gray-400 uppercase text-xs border-b border-gray-700">
              <tr>
                <th className="px-6 py-4 font-semibold">PO Number</th>
                <th className="px-6 py-4 font-semibold">Date</th>
                <th className="px-6 py-4 font-semibold">Total Amount</th>
                <th className="px-6 py-4 font-semibold">Status</th>
                <th className="px-6 py-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-700">
              {purchaseOrders.map(po => (
                <tr key={po.id} className="hover:bg-gray-700/30 transition-colors">
                  <td className="px-6 py-4 font-medium text-indigo-400 flex items-center gap-2">
                    <ShoppingCart size={16} /> {po.poNumber}
                  </td>
                  <td className="px-6 py-4">{po.createdAt ? format(new Date(po.createdAt), 'MMM dd, yyyy') : 'N/A'}</td>
                  <td className="px-6 py-4 font-bold text-white">₹{po.totalAmount?.toLocaleString() || 0}</td>
                  <td className="px-6 py-4">
                    <span className={`px-2 py-1 text-[10px] font-bold uppercase rounded ${
                      po.status === 'paid' ? 'bg-indigo-500/10 text-indigo-500 border border-indigo-500/20' : 'bg-yellow-500/10 text-yellow-500 border border-yellow-500/20'
                    }`}>
                      {po.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col items-end gap-2">
                      <div className="flex items-center justify-end gap-2 w-full">
                        {user?.role === 'admin' && po.status !== 'paid' && (
                          <button onClick={() => markAsPaid(po.id)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-xs font-medium transition-colors flex items-center justify-end gap-1 w-fit">
                            <CheckCircle size={14}/> Mark Paid
                          </button>
                        )}
                        {user?.role === 'vendor' && po.status !== 'paid' && (
                          <Link to="/invoices" className="px-3 py-1.5 bg-gray-700 hover:bg-gray-600 border border-gray-600 text-white rounded text-xs font-medium transition-colors flex items-center justify-end gap-1 w-fit">
                            <FileText size={14}/> Generate Invoice
                          </Link>
                        )}
                        {po.status === 'paid' && <span className="text-gray-500 text-xs italic">Completed</span>}
                      </div>
                      <button onClick={() => generatePDF(po)} className="px-3 py-1.5 bg-gray-800 hover:bg-gray-700 border border-gray-600 text-gray-300 hover:text-white rounded text-xs font-medium transition-colors flex items-center justify-end gap-1 w-fit">
                        <FileText size={14}/> Download PDF
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
