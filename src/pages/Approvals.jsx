import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, doc, updateDoc, query, where, addDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { useAuthStore } from '../store/authStore';
import toast from 'react-hot-toast';
import { CheckCircle, XCircle, Clock, ArrowRight, ShieldCheck } from 'lucide-react';
import { format } from 'date-fns';

export default function Approvals() {
  const { user } = useAuthStore();
  const [approvals, setApprovals] = useState([]);
  const [selectedApproval, setSelectedApproval] = useState(null);
  const [remarks, setRemarks] = useState('');

  useEffect(() => {
    // Managers/Admins see all approvals, Procurement sees relevant
    const unsub = onSnapshot(query(collection(db, 'approvals'), where('overallStatus', 'in', ['pending', 'approved'])), (snapshot) => {
      setApprovals(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })).sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt)));
    });
    return () => unsub();
  }, []);

  const handleApprove = async (approvalId, stepIndex, isFinal) => {
    try {
      const approvalRef = doc(db, 'approvals', approvalId);
      const updatedSteps = [...selectedApproval.steps];
      updatedSteps[stepIndex] = {
        ...updatedSteps[stepIndex],
        status: 'approved',
        approverName: user.displayName || 'Manager',
        remarks: remarks || 'Approved',
        timestamp: new Date().toISOString()
      };

      const updateData = {
        steps: updatedSteps,
        currentStep: stepIndex + 1
      };

      if (isFinal) {
        updateData.overallStatus = 'approved';
        // Generate PO logic here
        await addDoc(collection(db, 'purchaseOrders'), {
          approvalId,
          quotationId: selectedApproval.quotationId,
          rfqId: selectedApproval.rfqId,
          vendorId: selectedApproval.vendorId,
          poNumber: `PO-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
          totalAmount: selectedApproval.totalAmount,
          status: 'pending_payment',
          poDate: new Date().toISOString(),
          createdAt: new Date().toISOString()
        });
      }

      await updateDoc(approvalRef, updateData);
      toast.success(isFinal ? 'Final Approval Granted. PO Generated!' : 'Approval Step Completed');
      setSelectedApproval(null);
      setRemarks('');
    } catch (error) {
      toast.error('Failed to process approval');
      console.error(error);
    }
  };

  const handleReject = async (approvalId, stepIndex) => {
    if (!remarks) {
      toast.error('Remarks are required for rejection');
      return;
    }
    try {
      const updatedSteps = [...selectedApproval.steps];
      updatedSteps[stepIndex] = {
        ...updatedSteps[stepIndex],
        status: 'rejected',
        approverName: user.displayName || 'Manager',
        remarks,
        timestamp: new Date().toISOString()
      };

      await updateDoc(doc(db, 'approvals', approvalId), {
        steps: updatedSteps,
        overallStatus: 'rejected'
      });
      toast.success('Approval Rejected');
      setSelectedApproval(null);
      setRemarks('');
    } catch (error) {
      toast.error('Failed to reject');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-white">Approval Workflow</h1>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Approvals List */}
        <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden h-[calc(100vh-180px)] flex flex-col">
          <div className="p-4 border-b border-gray-700 bg-gray-900/50">
            <h3 className="font-semibold text-white">Pending Approvals</h3>
          </div>
          <div className="overflow-y-auto flex-1 p-2 space-y-2">
            {approvals.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No approvals found.</p>
            ) : approvals.map(app => (
              <button
                key={app.id}
                onClick={() => setSelectedApproval(app)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  selectedApproval?.id === app.id 
                    ? 'bg-gray-700 border-indigo-500' 
                    : 'bg-gray-800 border-gray-700 hover:border-gray-600'
                }`}
              >
                <div className="flex justify-between items-start mb-2">
                  <span className="text-sm font-medium text-white truncate pr-2">Quotation #{app.quotationId.slice(-6)}</span>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-medium ${
                    app.overallStatus === 'approved' ? 'bg-indigo-500/10 text-indigo-500' :
                    app.overallStatus === 'rejected' ? 'bg-red-500/10 text-red-500' :
                    'bg-yellow-500/10 text-yellow-500'
                  }`}>
                    {app.overallStatus.toUpperCase()}
                  </span>
                </div>
                <div className="text-sm text-gray-400 mb-2">₹{app.totalAmount.toLocaleString()}</div>
                <div className="flex items-center gap-1 text-xs text-gray-500">
                  <Clock size={12} />
                  {format(new Date(app.createdAt), 'MMM dd, h:mm a')}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Approval Detail / Stepper */}
        <div className="lg:col-span-2 bg-gray-800 rounded-xl border border-gray-700 h-[calc(100vh-180px)] flex flex-col">
          {selectedApproval ? (
            <>
              <div className="p-6 border-b border-gray-700 flex justify-between items-center bg-gray-900/50">
                <div>
                  <h2 className="text-xl font-bold text-white mb-1">Approval Workflow</h2>
                  <p className="text-sm text-gray-400">Total Value: <span className="text-indigo-500 font-semibold">₹{selectedApproval.totalAmount.toLocaleString()}</span></p>
                </div>
                <ShieldCheck size={32} className="text-gray-600" />
              </div>

              <div className="p-6 flex-1 overflow-y-auto">
                <div className="space-y-8 relative before:absolute before:inset-0 before:ml-5 before:-translate-x-px md:before:mx-auto md:before:translate-x-0 before:h-full before:w-0.5 before:bg-gradient-to-b before:from-indigo-500 before:via-gray-600 before:to-gray-800">
                  {selectedApproval.steps.map((step, index) => {
                    const isCurrent = selectedApproval.currentStep === index;
                    const isCompleted = selectedApproval.currentStep > index;
                    
                    return (
                      <div key={index} className="relative flex items-center justify-between md:justify-normal md:odd:flex-row-reverse group is-active">
                        <div className={`flex items-center justify-center w-10 h-10 rounded-full border-4 border-gray-800 shrink-0 md:order-1 md:group-odd:-translate-x-1/2 md:group-even:translate-x-1/2 shadow transition-colors ${
                          isCompleted ? 'bg-indigo-500' : isCurrent ? 'bg-yellow-500 animate-pulse' : 'bg-gray-600'
                        }`}>
                          {isCompleted ? <CheckCircle size={16} className="text-white" /> : 
                           step.status === 'rejected' ? <XCircle size={16} className="text-white" /> :
                           <Clock size={16} className="text-white" />}
                        </div>
                        <div className="w-[calc(100%-4rem)] md:w-[calc(50%-2.5rem)] p-4 rounded-xl border border-gray-700 bg-gray-900/50 shadow-sm">
                          <div className="flex items-center justify-between mb-1">
                            <h4 className="font-bold text-white capitalize">{step.role.replace('_', ' ')}</h4>
                            {step.timestamp && <span className="text-xs text-gray-500">{format(new Date(step.timestamp), 'MMM dd')}</span>}
                          </div>
                          <div className="text-sm text-gray-400 mb-2">
                            {step.approverName}
                          </div>
                          {step.remarks && (
                            <div className="text-sm italic text-gray-500 bg-gray-800 p-2 rounded border border-gray-700">
                              "{step.remarks}"
                            </div>
                          )}
                          
                          {/* Action Form for Current Step */}
                          {isCurrent && selectedApproval.overallStatus === 'pending' && (user?.role === step.role || user?.role === 'admin') && (
                            <div className="mt-4 pt-4 border-t border-gray-700 space-y-3">
                              <textarea
                                placeholder="Add remarks (required for rejection)"
                                className="w-full bg-gray-800 border border-gray-600 rounded p-2 text-sm text-white focus:ring-indigo-500 focus:border-indigo-500"
                                rows="2"
                                value={remarks}
                                onChange={(e) => setRemarks(e.target.value)}
                              ></textarea>
                              <div className="flex gap-2">
                                <button 
                                  onClick={() => handleApprove(selectedApproval.id, index, index === selectedApproval.steps.length - 1)}
                                  className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-medium py-2 rounded transition-colors"
                                >
                                  {index === selectedApproval.steps.length - 1 ? 'Final Approve' : 'Approve'}
                                </button>
                                <button 
                                  onClick={() => handleReject(selectedApproval.id, index)}
                                  className="flex-1 bg-gray-700 hover:bg-red-600 text-white text-sm font-medium py-2 rounded transition-colors"
                                >
                                  Reject
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="flex-1 flex items-center justify-center text-gray-500 flex-col gap-4">
              <ShieldCheck size={64} className="text-gray-700" />
              <p>Select an approval request to view details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
