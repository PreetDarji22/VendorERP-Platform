import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, addDoc, doc, updateDoc, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/authStore';
import { useForm, useFieldArray } from 'react-hook-form';
import toast from 'react-hot-toast';
import { Plus, XCircle, Calendar, Users, List, Send, Trash2 } from 'lucide-react';
import { format } from 'date-fns';

export default function RFQs() {
  const { user } = useAuthStore();
  const [rfqs, setRfqs] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedRfq, setSelectedRfq] = useState(null); // For Vendor submitting quote
  const [filterStatus, setFilterStatus] = useState('all');

  const { register, control, handleSubmit, reset } = useForm({
    defaultValues: { items: [{ name: '', qty: 1, unit: 'pcs' }] }
  });
  const { fields, append, remove } = useFieldArray({ control, name: "items" });

  const { register: qRegister, handleSubmit: qHandleSubmit, reset: qReset, watch: qWatch } = useForm();

  useEffect(() => {
    let unsubs = [];
    
    if (user?.role === 'vendor') {
      // First find any vendor documents matching the user's email (to link dummy records to this auth user)
      const vQuery = query(collection(db, 'vendors'), where('email', '==', user.email));
      const unsubV = onSnapshot(vQuery, (vSnap) => {
        const vendorDocIds = vSnap.docs.map(d => d.id);
        vendorDocIds.push(user.uid); // Also include their direct auth UID

        // Fetch all published/closed RFQs and filter client-side
        const rfqQuery = query(collection(db, 'rfqs'), where('status', 'in', ['published', 'closed']));
        const unsubR = onSnapshot(rfqQuery, (rfqSnap) => {
          const data = rfqSnap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          // Filter RFQs where any of the assigned IDs match the user's known vendor IDs
          const assigned = data.filter(r => r.assignedVendorIds?.some(id => vendorDocIds.includes(id)));
          setRfqs(assigned.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
        });
        unsubs.push(unsubR);
      });
      unsubs.push(unsubV);
    } else {
      // Admin / Procurement sees all
      const unsubAll = onSnapshot(collection(db, 'rfqs'), (snapshot) => {
        const data = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setRfqs(data.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
      });
      unsubs.push(unsubAll);
    }

    const unsubVendors = onSnapshot(query(collection(db, 'vendors'), where('status', '==', 'verified')), (snapshot) => {
      setVendors(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
    });
    unsubs.push(unsubVendors);

    return () => unsubs.forEach(fn => fn());
  }, [user]);

  const onSubmitRFQ = async (data) => {
    try {
      const vendorArray = Array.isArray(data.assignedVendorIds) ? data.assignedVendorIds : [data.assignedVendorIds];
      await addDoc(collection(db, 'rfqs'), {
        ...data,
        assignedVendorIds: vendorArray,
        status: data.publishNow ? 'published' : 'draft',
        createdBy: user.uid,
        createdAt: new Date().toISOString()
      });
      toast.success(data.publishNow ? 'RFQ Published!' : 'Draft Saved');
      setShowAddModal(false);
      reset();
    } catch (error) {
      toast.error('Failed to create RFQ');
    }
  };

  const publishRFQ = async (id) => {
    try {
      await updateDoc(doc(db, 'rfqs', id), { status: 'published' });
      toast.success('RFQ Published successfully');
    } catch (error) {
      toast.error('Failed to publish RFQ');
    }
  };

  const onSubmitQuotation = async (data) => {
    try {
      // Calculate total amount
      let total = 0;
      const pricedItems = selectedRfq.items.map((item, index) => {
        const unitPrice = Number(data[`price_${index}`]) || 0;
        total += (unitPrice * item.qty);
        return { ...item, unitPrice, total: unitPrice * item.qty };
      });

      // Check if vendor already submitted for this RFQ
      const existQ = await getDocs(query(collection(db, 'quotations'), where('rfqId', '==', selectedRfq.id), where('vendorId', '==', user.uid)));
      if (!existQ.empty) {
        toast.error('You have already submitted a quotation for this RFQ.');
        return;
      }

      await addDoc(collection(db, 'quotations'), {
        rfqId: selectedRfq.id,
        vendorId: user.uid,
        vendorName: user.displayName || 'Vendor',
        items: pricedItems,
        totalAmount: total,
        status: 'pending',
        createdAt: new Date().toISOString()
      });
      toast.success('Quotation submitted successfully!');
      setSelectedRfq(null);
      qReset();
    } catch (error) {
      toast.error('Failed to submit quotation');
    }
  };

  const filteredRfqs = rfqs.filter(r => filterStatus === 'all' || r.status === filterStatus);

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Requests for Quotation (RFQs)</h1>
        {(user?.role === 'admin' || user?.role === 'procurement_officer') && (
          <button onClick={() => setShowAddModal(true)} className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium transition-colors">
            <Plus size={20} /> Create RFQ
          </button>
        )}
      </div>

      <div className="flex border-b border-gray-700 space-x-6">
        {['all', 'draft', 'published', 'closed'].map(tab => (
          <button key={tab} onClick={() => setFilterStatus(tab)} className={`pb-3 text-sm font-medium capitalize border-b-2 transition-colors ${filterStatus === tab ? 'border-indigo-500 text-indigo-500' : 'border-transparent text-gray-400 hover:text-gray-300'}`}>
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredRfqs.length === 0 ? (
          <div className="col-span-full text-center py-12 text-gray-500 bg-gray-800 rounded-xl border border-gray-700">No RFQs found for this filter.</div>
        ) : filteredRfqs.map(rfq => (
          <div key={rfq.id} className="bg-gray-800 rounded-xl border border-gray-700 p-5 flex flex-col hover:border-gray-600 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-lg font-bold text-white">{rfq.title}</h3>
              <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${rfq.status === 'published' ? 'bg-indigo-500/10 text-indigo-400 border-indigo-500/20' : rfq.status === 'closed' ? 'bg-gray-500/10 text-gray-400 border-gray-500/20' : 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'}`}>
                {rfq.status.charAt(0).toUpperCase() + rfq.status.slice(1)}
              </span>
            </div>
            <p className="text-sm text-gray-400 line-clamp-2 mb-4 flex-1">{rfq.description}</p>
            
            <div className="space-y-2 text-sm text-gray-300 mb-6">
              <div className="flex items-center gap-2"><List size={16} className="text-gray-500" /><span>{rfq.items?.length || 0} Line Items</span></div>
              <div className="flex items-center gap-2"><Calendar size={16} className="text-gray-500" /><span>Due: {rfq.deadline ? format(new Date(rfq.deadline), 'MMM dd, yyyy') : 'N/A'}</span></div>
              <div className="flex items-center gap-2"><Users size={16} className="text-gray-500" /><span>{rfq.assignedVendorIds?.length || 0} Vendors Assigned</span></div>
            </div>

            <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-700">
              <span className="text-xs text-gray-500">Created: {format(new Date(rfq.createdAt), 'MMM dd')}</span>
              <div className="flex gap-2">
                {rfq.status === 'draft' && (user?.role === 'admin' || user?.role === 'procurement_officer') && (
                  <button onClick={() => publishRFQ(rfq.id)} className="flex items-center gap-1 text-sm text-indigo-500 hover:text-indigo-400"><Send size={16} /> Publish</button>
                )}
                {rfq.status === 'published' && user?.role === 'vendor' && (
                  <button onClick={() => setSelectedRfq(rfq)} className="text-sm text-indigo-500 hover:text-indigo-400 font-medium">Submit Quotation</button>
                )}
                {(user?.role === 'admin' || user?.role === 'procurement_officer') && (
                  <button className="text-sm text-gray-300 hover:text-white font-medium">View</button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Admin/Procurement Add RFQ Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center sticky top-0 bg-gray-800 z-10">
              <h2 className="text-xl font-bold text-white">Create New RFQ</h2>
              <button onClick={() => setShowAddModal(false)} className="text-gray-400 hover:text-white"><XCircle size={24} /></button>
            </div>
            <form onSubmit={handleSubmit(onSubmitRFQ)} className="p-6 space-y-6">
              {/* Add RFQ Form Fields... */}
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">RFQ Title</label>
                  <input {...register('title', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-300 mb-1">Description</label>
                  <textarea rows="3" {...register('description', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500"></textarea>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Deadline</label>
                    <input type="date" {...register('deadline', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500 [&::-webkit-calendar-picker-indicator]:filter [&::-webkit-calendar-picker-indicator]:invert" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-300 mb-1">Assign Vendors</label>
                    <select multiple {...register('assignedVendorIds', { required: true })} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500 min-h-[100px]">
                      {vendors.map(v => <option key={v.id} value={v.id}>{v.name}</option>)}
                    </select>
                  </div>
                </div>
              </div>

              <div className="border-t border-gray-700 pt-6">
                <div className="flex justify-between items-center mb-4">
                  <h3 className="text-lg font-medium text-white">Line Items</h3>
                  <button type="button" onClick={() => append({ name: '', qty: 1, unit: 'pcs' })} className="text-sm text-indigo-500 hover:text-indigo-400 flex items-center gap-1"><Plus size={16} /> Add Item</button>
                </div>
                <div className="space-y-3">
                  {fields.map((item, index) => (
                    <div key={item.id} className="flex gap-3 items-start">
                      <div className="flex-1">
                        <input {...register(`items.${index}.name`, { required: true })} placeholder="Item Name" className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500" />
                      </div>
                      <div className="w-24">
                        <input type="number" {...register(`items.${index}.qty`, { required: true, min: 1 })} placeholder="Qty" className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500" />
                      </div>
                      <div className="w-32">
                        <select {...register(`items.${index}.unit`)} className="w-full px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500">
                          <option value="pcs">Pieces</option><option value="kg">KG</option><option value="liters">Liters</option><option value="boxes">Boxes</option><option value="hours">Hours</option>
                        </select>
                      </div>
                      {fields.length > 1 && <button type="button" onClick={() => remove(index)} className="p-2 text-gray-500 hover:text-red-500 mt-1"><Trash2 size={20} /></button>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex justify-between items-center pt-6 border-t border-gray-700">
                <div className="flex items-center gap-2">
                  <input type="checkbox" id="publishNow" {...register('publishNow')} className="w-4 h-4 rounded border-gray-600 bg-gray-700 text-indigo-500 focus:ring-indigo-500" />
                  <label htmlFor="publishNow" className="text-sm text-gray-300">Publish immediately to vendors</label>
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 border border-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium">Cancel</button>
                  <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium flex items-center gap-2"><Send size={18} /> Save RFQ</button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Vendor Submit Quotation Modal */}
      {selectedRfq && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="bg-gray-800 rounded-xl border border-gray-700 w-full max-w-3xl max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-700 flex justify-between items-center sticky top-0 bg-gray-800 z-10">
              <div>
                <h2 className="text-xl font-bold text-white">Submit Quotation</h2>
                <p className="text-sm text-gray-400 mt-1">{selectedRfq.title}</p>
              </div>
              <button onClick={() => setSelectedRfq(null)} className="text-gray-400 hover:text-white"><XCircle size={24} /></button>
            </div>
            <form onSubmit={qHandleSubmit(onSubmitQuotation)} className="p-6">
              <div className="space-y-4 mb-6">
                <p className="text-sm text-gray-300 bg-gray-900/50 p-4 rounded-lg border border-gray-700">{selectedRfq.description}</p>
                <div className="bg-gray-900/30 rounded-lg border border-gray-700 overflow-hidden">
                  <table className="w-full text-left text-sm text-gray-300">
                    <thead className="bg-gray-900/50 text-gray-400 text-xs border-b border-gray-700">
                      <tr>
                        <th className="px-4 py-3">Item</th>
                        <th className="px-4 py-3">Quantity</th>
                        <th className="px-4 py-3">Unit Price (₹)</th>
                        <th className="px-4 py-3 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {selectedRfq.items.map((item, index) => {
                        const price = qWatch(`price_${index}`) || 0;
                        const itemTotal = price * item.qty;
                        return (
                          <tr key={index}>
                            <td className="px-4 py-3">{item.name}</td>
                            <td className="px-4 py-3">{item.qty} {item.unit}</td>
                            <td className="px-4 py-3">
                              <input type="number" step="0.01" {...qRegister(`price_${index}`, { required: true, min: 0 })} className="w-full px-2 py-1.5 bg-gray-700 border border-gray-600 rounded text-white focus:ring-indigo-500 focus:border-indigo-500" placeholder="0.00" />
                            </td>
                            <td className="px-4 py-3 text-right font-medium text-white">₹{itemTotal.toFixed(2)}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
              <div className="flex justify-end gap-3 pt-4 border-t border-gray-700">
                <button type="button" onClick={() => setSelectedRfq(null)} className="px-4 py-2 border border-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium">Cancel</button>
                <button type="submit" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium flex items-center gap-2"><Send size={18} /> Submit Quotation</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
