import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../AuthContext';
import { 
  Truck, CheckCircle, Clock, MapPin, 
  User, Box, Shield, ChevronRight, Brain,
  LogOut, Camera, Edit, CornerUpRight, X, Trash2, RefreshCcw, Bell,
  AlertTriangle, Package, Navigation, Eye
} from 'lucide-react';
import { Shipment } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate } from 'react-router-dom';
import SignatureCanvas from 'react-signature-canvas';
import RouteOptimizer from '../components/RouteOptimizer';

export default function DriverDashboard() {
  const { user, token, logout, updateUser } = useAuth();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState<Shipment[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTask, setSelectedTask] = useState<Shipment | null>(null);
  const [showOptimizer, setShowOptimizer] = useState(false);
  const [activityLogs, setActivityLogs] = useState<{ id: string; action: string; timestamp: string; type: 'delivery' | 'system' | 'custom' | 'maintenance' }[]>([
    { id: '1', action: 'Shift started', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2).toISOString(), type: 'system' },
    { id: '2', action: 'Vehicle check completed', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1.5).toISOString(), type: 'system' },
    { id: '3', action: 'Maintenance check: Tire pressure verified', timestamp: new Date(Date.now() - 1000 * 60 * 60 * 1).toISOString(), type: 'maintenance' },
  ]);
  const sigPad = useRef<SignatureCanvas>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [proofPhotos, setProofPhotos] = useState<string[]>([]);
  const [proofSignature, setProofSignature] = useState<string | null>(null);
  const [showSigModal, setShowSigModal] = useState(false);
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [offlineQueue, setOfflineQueue] = useState<any[]>(() => {
    const saved = localStorage.getItem('driver_sync_queue');
    return saved ? JSON.parse(saved) : [];
  });
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [assignedVehicle, setAssignedVehicle] = useState<any>(user?.assigned_vehicle || {
    plate_number: "NOT ASSIGNED",
    type: "Unlinked",
    model: "Please select a unit",
    status: 'inactive'
  });
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsShipment, setDetailsShipment] = useState<Shipment | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [isBulkCaptureOpen, setIsBulkCaptureOpen] = useState(false);
  const [updateForm, setUpdateForm] = useState({
    status: '',
    location: '',
    description: ''
  });

  const parseProofImages = (data: string | null): string[] => {
    if (!data) return [];
    try {
      const parsed = JSON.parse(data);
      if (Array.isArray(parsed)) return parsed;
      return [data];
    } catch {
      return [data];
    }
  };

  const getEstimatedArrival = (index: number) => {
    const now = new Date();
    // Simple heuristic: 45 mins per delivery for demo
    now.setMinutes(now.getMinutes() + (index + 1) * 45);
    return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  useEffect(() => {
    fetchTasks();
    fetchVehicles();
    fetchNotifications();
    
    const handleOnline = () => {
      setIsOnline(true);
      syncOfflineData();
    };
    const handleOffline = () => setIsOnline(false);
    
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    
    // Poll for notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000);
    return () => {
      clearInterval(interval);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [token]);

  useEffect(() => {
    localStorage.setItem('driver_sync_queue', JSON.stringify(offlineQueue));
  }, [offlineQueue]);

  const syncOfflineData = async () => {
    if (offlineQueue.length === 0 || !navigator.onLine) return;
    
    const queue = [...offlineQueue];
    for (const item of queue) {
      try {
        const res = await fetch(item.url, {
          method: item.method,
          headers: { 
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
          },
          body: JSON.stringify(item.payload)
        });
        if (res.ok) {
          setOfflineQueue(prev => prev.filter(i => i.id !== item.id));
          setActivityLogs(prev => [
            { 
              id: Math.random().toString(36).substr(2, 9), 
              action: `Synced offline update for ${item.trackingNumber}`, 
              timestamp: new Date().toISOString(),
              type: 'system'
            },
            ...prev
          ]);
        }
      } catch (err) {
        console.error("Sync failed for item", item.id, err);
      }
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const markNotificationAsRead = async (id: string) => {
    try {
      const res = await fetch(`/api/notifications/${id}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: 1 } : n));
      }
    } catch (err) {
      console.error(err);
    }
  };

  const [isOptimized, setIsOptimized] = useState(false);

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/vehicles');
      if (res.ok) {
        setVehicles(await res.json());
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleVehicleSelect = async (vehicle: any) => {
    try {
      const res = await fetch('/api/driver/vehicle', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ vehicleId: vehicle?.id || null })
      });
      if (res.ok) {
        if (vehicle) {
          setAssignedVehicle(vehicle);
          if (user) {
            updateUser({
              ...user,
              assigned_vehicle: vehicle,
              assigned_vehicle_id: vehicle.id
            } as any);
          }
          setActivityLogs(prev => [
            { id: Math.random().toString(36).substr(2, 9), action: `Linked to vehicle ${vehicle.plate_number}`, timestamp: new Date().toISOString(), type: 'system' },
            ...prev
          ]);
        } else {
          setAssignedVehicle({
            plate_number: "NOT ASSIGNED",
            type: "Unlinked",
            model: "Please select a unit",
            status: 'inactive'
          });
          if (user) {
            const { assigned_vehicle, assigned_vehicle_id, ...rest } = user as any;
            updateUser({
              ...rest,
              assigned_vehicle: null,
              assigned_vehicle_id: null
            } as any);
          }
          setActivityLogs(prev => [
            { id: Math.random().toString(36).substr(2, 9), action: `Unlinked from vehicle`, timestamp: new Date().toISOString(), type: 'system' },
            ...prev
          ]);
        }
        setShowVehicleModal(false);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTasks = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/shipments', {
        headers: { 'Authorization': `Bearer ${token}` }
      });

      if (res.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      if (res.ok) {
        const allShipments: Shipment[] = await res.json();
        setTasks(allShipments.filter(s => ['pending', 'in_transit', 'warehouse'].includes(s.status)));
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handlePhotoCapture = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (proofPhotos.length >= 4) {
        alert("Maximum 4 photos allowed");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        setProofPhotos(prev => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    }
  };

  const removePhoto = (index: number) => {
    setProofPhotos(prev => prev.filter((_, i) => i !== index));
  };

  const toggleSelection = (id: string) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleBulkUpdate = async () => {
    if (selectedIds.size === 0) return;
    
    if (proofPhotos.length === 0) {
      alert("Please capture at least one photo as proof for this batch.");
      return;
    }
    if (!proofSignature) {
      alert("Please collect a signature for this batch.");
      return;
    }

    const payload = {
      ids: Array.from(selectedIds),
      location: 'Multiple Locations (Bulk Update)',
      proofType: proofPhotos.length > 0 ? 'image' : 'signature',
      proofData: proofPhotos.length > 0 ? JSON.stringify(proofPhotos) : proofSignature
    };

    if (!isOnline) {
      const offlineItem = {
        id: Math.random().toString(36).substr(2, 9),
        url: '/api/driver/shipments/bulk/delivered',
        method: 'PATCH',
        payload,
        trackingNumber: `Bulk Update (${selectedIds.size} items)`,
        timestamp: new Date().toISOString()
      };
      setOfflineQueue(prev => [...prev, offlineItem]);
      
      setActivityLogs(prev => [
        { 
          id: Math.random().toString(36).substr(2, 9), 
          action: `Queued offline bulk delivered update for ${selectedIds.size} shipments`, 
          timestamp: new Date().toISOString(),
          type: 'system'
        },
        ...prev
      ]);

      // Optimistically update UI
      setTasks(prev => prev.filter(t => !selectedIds.has(t.id)));
      setSelectedIds(new Set());
      return;
    }

    setIsBulkUpdating(true);
    try {
      const res = await fetch('/api/driver/shipments/bulk/delivered', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setActivityLogs(prev => [
          { 
            id: Math.random().toString(36).substr(2, 9), 
            action: `Bulk updated ${selectedIds.size} shipments to Delivered`, 
            timestamp: new Date().toISOString(),
            type: 'delivery'
          },
          ...prev
        ]);
        setSelectedIds(new Set());
        setIsBulkCaptureOpen(false);
        setProofPhotos([]);
        setProofSignature(null);
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const saveSignature = () => {
    if (sigPad.current) {
      if (sigPad.current.isEmpty()) return;
      setProofSignature(sigPad.current.getTrimmedCanvas().toDataURL('image/png'));
      setShowSigModal(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;

    if (updateForm.status === 'delivered') {
      if (proofPhotos.length === 0) {
        alert("Please capture at least one photo as proof of delivery.");
        return;
      }
      if (!proofSignature) {
        alert("Please collect a signature from the recipient.");
        return;
      }
    }

    const payload = {
      ...updateForm,
      proof_images: proofPhotos,
      signature: proofSignature
    };

    if (!isOnline) {
      const offlineItem = {
        id: Math.random().toString(36).substr(2, 9),
        url: `/api/driver/shipments/${selectedTask.id}`,
        method: 'PATCH',
        payload,
        trackingNumber: selectedTask.tracking_number,
        timestamp: new Date().toISOString()
      };
      setOfflineQueue(prev => [...prev, offlineItem]);
      
      setActivityLogs(prev => [
        { 
          id: Math.random().toString(36).substr(2, 9), 
          action: `Queued offline update for ${selectedTask.tracking_number}`, 
          timestamp: new Date().toISOString(),
          type: 'system'
        },
        ...prev
      ]);

      // Optimistically update UI
      setTasks(prev => prev.filter(t => t.id !== selectedTask.id));
      setSelectedTask(null);
      setProofPhotos([]);
      setProofSignature(null);
      return;
    }

    try {
      const res = await fetch(`/api/driver/shipments/${selectedTask.id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        let actionLabel = `Updated shipment ${selectedTask.tracking_number} to ${updateForm.status.replace('_', ' ')}`;
        if (updateForm.status === 'delivering') actionLabel = `Picked up package ${selectedTask.tracking_number}`;
        if (updateForm.status === 'delivered') actionLabel = `Successfully delivered package ${selectedTask.tracking_number}`;
        
        setActivityLogs(prev => [
          { 
            id: Math.random().toString(36).substr(2, 9), 
            action: actionLabel, 
            timestamp: new Date().toISOString(),
            type: 'delivery'
          },
          ...prev
        ]);
        setSelectedTask(null);
        setProofPhotos([]);
        setProofSignature(null);
        fetchTasks();
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (loading) return <div className="h-screen bg-[#EEF4F5] flex items-center justify-center text-[#1F292B]">Loading Deliveries...</div>;

  return (
    <div className="min-h-screen bg-[#EEF4F5] text-[#1F292B] font-sans">
      <div className="max-w-md mx-auto min-h-screen flex flex-col">
        
        {/* Mobile-centric Header */}
        <div className="p-8 pt-12 flex justify-between items-center border-b border-[#D5E0E2]/20 bg-white/80 backdrop-blur-xl sticky top-0 z-20">
          <div>
            <h2 className="text-2xl font-semibold tracking-tight text-[#1F292B]">Mission Control</h2>
            <div className="flex items-center gap-2 mt-1">
              <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-[#34c759]' : 'bg-[#ff3b30]'}`} />
              <p className="text-[11px] font-medium text-[#5A6B6E]">{isOnline ? 'Online' : 'Offline Mode'} • {user?.name}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button 
              onClick={() => setShowNotifications(true)}
              className="relative w-10 h-10 rounded-full bg-[#EEF4F5] flex items-center justify-center text-[#5A6B6E] hover:text-[#1F292B] transition-all shadow-sm"
            >
              <Bell size={18} />
              {notifications.some(n => !n.read) && (
                <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-[#F26D0E] rounded-full border-2 border-white" />
              )}
            </button>
            <button onClick={() => { logout(); navigate('/login'); }} className="w-10 h-10 rounded-full bg-[#EEF4F5] flex items-center justify-center text-[#5A6B6E] hover:text-red-500 transition-colors">
              <LogOut size={18} />
            </button>
          </div>
        </div>

        {/* Assigned Vehicle Section */}
        <button 
          onClick={() => setShowVehicleModal(true)}
          className="w-full text-left px-8 py-5 bg-white border-b border-[#D5E0E2]/20 flex items-center gap-4 hover:bg-[#EEF4F5] transition-colors group"
        >
          <div className="w-12 h-12 rounded-apple-sm bg-[#F26D0E]/10 text-[#F26D0E] flex items-center justify-center group-hover:scale-105 transition-transform">
            <Truck size={22} />
          </div>
          <div className="flex-grow">
            <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-wider mb-0.5">Assigned Unit</p>
            <div className="flex items-center gap-2">
              <h3 className="text-[15px] font-semibold text-[#1F292B]">{assignedVehicle.plate_number}</h3>
              <span className="w-1 h-1 rounded-full bg-[#D5E0E2]" />
              <p className="text-[12px] font-medium text-[#5A6B6E]">{assignedVehicle.type}</p>
            </div>
          </div>
          <div className="flex flex-col items-end gap-2">
            <div className={`px-2.5 py-1 rounded-apple-sm text-[10px] font-semibold uppercase tracking-wider border ${
              assignedVehicle.status === 'active' ? 'bg-[#34c759]/10 border-[#34c759]/20 text-[#34c759]' :
              assignedVehicle.status === 'maintenance' ? 'bg-[#ff9500]/10 border-[#ff9500]/20 text-[#ff9500]' :
              'bg-[#ff3b30]/10 border-[#ff3b30]/20 text-[#ff3b30]'
            }`}>
               {assignedVehicle.status}
            </div>
          </div>
        </button>

        {/* Stats Strip */}
        <div className="grid grid-cols-3 gap-px bg-[#D5E0E2]/20 border-b border-[#D5E0E2]/20">
          {[
            { label: 'Assigned', value: tasks.length },
            { label: 'Completed', value: '0' },
            { label: 'Fuel', value: '72%' },
          ].map((stat, i) => (
            <div key={i} className="bg-white py-6 px-4 text-center">
              <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-widest mb-1">{stat.label}</p>
              <p className="text-xl font-semibold tracking-tight text-[#1F292B]">{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Next Delivery Highlight */}
        {tasks.length > 0 && (
          <div className="px-4 pt-6">
            <div className="bg-gradient-to-br from-[#F26D0E] to-[#D35906] rounded-[2rem] p-8 text-white shadow-lg relative overflow-hidden">
               <div className="absolute top-0 right-0 p-8 opacity-10">
                 <Navigation size={120} />
               </div>
               <div className="relative z-10">
                 <div className="flex justify-between items-center mb-6">
                   <div className="px-3 py-1 bg-white/20 rounded-full">
                     <p className="text-[10px] font-bold uppercase tracking-widest">Priority Dispatch</p>
                   </div>
                   <div className="flex items-center gap-2">
                     <Clock size={16} />
                     <span className="text-sm font-bold">ETA: {getEstimatedArrival(0)}</span>
                   </div>
                 </div>
                 
                 <div className="mb-8">
                   <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70 mb-2">Recipient</p>
                   <h3 className="text-3xl font-bold tracking-tight mb-4">{tasks[0].receiver_name}</h3>
                   
                   <p className="text-[10px] font-bold uppercase tracking-[0.2em] opacity-70 mb-2">Destination</p>
                   <div className="flex items-start gap-3">
                     <MapPin size={20} className="shrink-0 mt-1" />
                     <p className="text-[16px] font-medium leading-tight">{tasks[0].destination}</p>
                   </div>
                 </div>

                 <div className="grid grid-cols-2 gap-4">
                   <button 
                     onClick={() => {
                       setDetailsShipment(tasks[0]);
                       setShowDetailsModal(true);
                     }}
                     className="flex items-center justify-center gap-3 bg-white/20 hover:bg-white/30 backdrop-blur-md text-white py-4 rounded-full font-bold text-sm transition-all active:scale-95"
                   >
                     <Eye size={18} />
                     <span>Details</span>
                   </button>
                   <button 
                     onClick={() => {
                       setSelectedTask(tasks[0]);
                       setUpdateForm({ status: tasks[0].status, location: tasks[0].origin, description: '' });
                     }}
                     className="flex items-center justify-center gap-3 bg-white text-[#F26D0E] py-4 rounded-full font-bold text-sm shadow-xl transition-all active:scale-95"
                   >
                     <RefreshCcw size={18} />
                     <span>Update</span>
                   </button>
                 </div>
               </div>
            </div>
          </div>
        )}

        {/* Task List */}
        <div className="flex-grow overflow-y-auto p-4 space-y-4">
          <div className="flex justify-between items-center px-4 mb-3">
            <div className="flex items-center gap-3">
              <h3 className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Pending Deployments</h3>
              {selectedIds.size > 0 && (
                <span className="px-2 py-0.5 bg-[#F26D0E] text-white text-[9px] font-bold rounded-full animate-in fade-in zoom-in">
                  {selectedIds.size} Selected
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              {selectedIds.size > 0 && (
                <button 
                  onClick={() => {
                    setProofPhotos([]);
                    setProofSignature(null);
                    setIsBulkCaptureOpen(true);
                  }}
                  disabled={isBulkUpdating}
                  className="flex items-center gap-2 px-5 py-2 bg-[#34c759] text-white rounded-full text-[11px] font-bold shadow-apple active:scale-95 transition-all disabled:opacity-50"
                >
                  <CheckCircle size={14} />
                  <span>Deliver selected</span>
                </button>
              )}
              <button 
                onClick={() => setShowOptimizer(true)}
                disabled={tasks.length < 2}
                className={`flex items-center gap-2 px-5 py-2 rounded-full transition-all ${
                  isOptimized ? 'bg-[#34c759]/10 text-[#34c759]' : 
                  'bg-black text-white active:scale-95 disabled:opacity-50'
                }`}
              >
                {isOptimized ? (
                  <>
                    <CheckCircle size={14} />
                    <span className="text-[11px] font-semibold">AI Optimized</span>
                  </>
                ) : (
                  <>
                    <Brain size={14} />
                    <span className="text-[11px] font-semibold">AI Optimizer</span>
                  </>
                )}
              </button>
          </div>
        </div>
          {tasks.map((task, index) => (
            <motion.div
              key={task.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
              className={`w-full bg-white border p-6 rounded-apple shadow-apple text-left relative overflow-hidden transition-all ${
                selectedIds.has(task.id) ? 'border-[#F26D0E] ring-2 ring-[#F26D0E]/10' : 'border-[#D5E0E2]/20'
              }`}
              onClick={() => toggleSelection(task.id)}
            >
              <div className="absolute top-4 right-4 z-10">
                <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${
                  selectedIds.has(task.id) ? 'bg-[#F26D0E] border-[#F26D0E]' : 'bg-white/50 border-[#D5E0E2]'
                }`}>
                  {selectedIds.has(task.id) && <CheckCircle size={14} className="text-white" />}
                </div>
              </div>
              
              <div className="flex flex-col gap-4">
                {/* Tracking & Header */}
                <div className="flex justify-between items-start">
                  <div>
                    <h4 className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">
                      Shipment #{task.tracking_number}
                    </h4>
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-[#F26D0E]/10 flex items-center justify-center text-[#F26D0E]">
                        <User size={16} />
                      </div>
                      <p className="text-lg font-bold text-[#1F292B]">{task.receiver_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="bg-[#EEF4F5] px-3 py-1 rounded-full text-[10px] font-bold uppercase text-[#5A6B6E] mb-1">
                      {task.status.replace('_', ' ')}
                    </div>
                    <div className="flex items-center gap-1.5 text-[10px] font-bold text-[#F26D0E] uppercase tracking-widest justify-end">
                      <Clock size={12} />
                      <span>ETA {getEstimatedArrival(index)}</span>
                    </div>
                  </div>
                </div>

                {/* Destination */}
                <div className="bg-[#EEF4F5] p-4 rounded-xl flex items-start gap-3">
                  <MapPin size={18} className="text-[#F26D0E] mt-0.5 shrink-0" />
                  <div>
                    <p className="text-[9px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-0.5">Destination</p>
                    <p className="text-sm font-semibold text-[#1F292B] leading-snug">{task.destination}</p>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex items-center gap-3">
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setDetailsShipment(task);
                      setShowDetailsModal(true);
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#EEF4F5] py-3.5 rounded-xl text-[#1F292B] font-bold text-[11px] uppercase tracking-widest hover:bg-[#D5E0E2]/30 transition-all active:scale-95"
                  >
                    <Eye size={14} />
                    <span>View Info</span>
                  </button>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedTask(task);
                      setUpdateForm({ status: task.status, location: task.origin, description: '' });
                    }}
                    className="flex-1 flex items-center justify-center gap-2 bg-[#F26D0E] py-3.5 rounded-xl text-white font-bold text-[11px] uppercase tracking-widest shadow-apple active:scale-95 transition-all"
                  >
                    <RefreshCcw size={14} />
                    <span>Update Status</span>
                  </button>
                </div>
              </div>
            </motion.div>
          ))}

          {tasks.length === 0 && (
            <div className="text-center py-20 opacity-30">
              <Truck size={48} className="mx-auto mb-4 text-[#1F292B]" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-[#1F292B]">No deliveries assigned</p>
            </div>
          )}

          {/* Activity Log Section */}
          <div className="mt-12 pb-20">
            <div className="flex justify-between items-center px-2 mb-6">
              <h3 className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-[0.2em]">Operational Logs</h3>
              <div className="flex gap-4">
                <button 
                  onClick={() => {
                    const action = prompt('Enter maintenance activity:');
                    if (action) {
                      setActivityLogs(prev => [
                        { id: Math.random().toString(36).substr(2, 9), action, timestamp: new Date().toISOString(), type: 'maintenance' },
                        ...prev
                      ]);
                    }
                  }}
                  className="text-[8px] font-bold uppercase tracking-widest text-[#ff9500] hover:underline"
                >
                  + Maintenance
                </button>
                <button 
                  onClick={() => {
                    const action = prompt('Enter custom activity log:');
                    if (action) {
                      setActivityLogs(prev => [
                        { id: Math.random().toString(36).substr(2, 9), action, timestamp: new Date().toISOString(), type: 'custom' },
                        ...prev
                      ]);
                    }
                  }}
                  className="text-[8px] font-bold uppercase tracking-widest text-[#F26D0E] hover:underline"
                >
                  + Add Log
                </button>
              </div>
            </div>
            
            <div className="space-y-3">
              {activityLogs.map((log) => (
                <div key={log.id} className="bg-white border border-[#D5E0E2]/20 p-4 rounded-apple shadow-apple flex items-center justify-between">
                  <div className="flex items-center gap-3">
                  <div className={`w-8 h-8 rounded-apple-sm flex items-center justify-center ${
                      log.type === 'delivery' ? 'bg-[#34c759]/10 text-[#34c759]' : 
                      log.type === 'system' ? 'bg-[#F26D0E]/10 text-[#F26D0E]' : 
                      log.type === 'maintenance' ? 'bg-[#ff9500]/10 text-[#ff9500]' :
                      'bg-purple-100 text-purple-600'
                    }`}>
                      {log.type === 'delivery' ? <Box size={14} /> : log.type === 'system' ? <Shield size={14} /> : log.type === 'maintenance' ? <RefreshCcw size={14} /> : <Edit size={14} />}
                    </div>
                    <div>
                      <p className="text-[10px] font-semibold text-[#1F292B] uppercase tracking-tight leading-tight">{log.action}</p>
                      <p className="text-[8px] font-medium text-[#5A6B6E] uppercase tracking-widest mt-0.5">{log.type}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-[10px] font-semibold text-[#1F292B]">{new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                    <p className="text-[8px] font-medium text-[#5A6B6E] uppercase tracking-widest">{new Date(log.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Floating Action Menu placeholder for non-mobile */}
        <div className="p-8 hidden sm:block">
           <div className={`p-6 rounded-[2rem] text-center italic font-black uppercase tracking-tighter transition-colors ${
             isOptimized ? 'bg-emerald-600' : 'bg-blue-600'
           }`}>
             {isOptimized ? 'AI Optimized Route Enforced' : 'Standard Sequence'}
           </div>
        </div>

      </div>

      {/* Task Update Overlay */}
      <AnimatePresence>
        {selectedTask && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-50 bg-white flex flex-col"
          >
            <div className="flex-grow p-8 space-y-8 overflow-y-auto">
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => setSelectedTask(null)}
                  className="w-12 h-12 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center text-[#5A6B6E]"
                >
                  <X size={20} />
                </button>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#5A6B6E]">Status Update</p>
                <div className="w-12" />
              </div>

              <div>
                <h3 className="text-2xl font-semibold tracking-tight text-[#1F292B] mb-1">{selectedTask.tracking_number}</h3>
                <p className="text-sm font-medium text-[#5A6B6E]">Update progress for {selectedTask.receiver_name}</p>
              </div>

              <form onSubmit={handleUpdate} className="space-y-6">
                <div className="space-y-4">
                   <div className="relative group">
                     <Edit className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A6B6E]" size={18} />
                     <select 
                       value={updateForm.status}
                       onChange={(e) => setUpdateForm({...updateForm, status: e.target.value})}
                       className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm pl-11 pr-4 py-4 font-semibold text-[14px] text-[#1F292B] focus:bg-white focus:outline-none transition-all appearance-none cursor-pointer"
                     >
                       <option value="pending">Pending</option>
                       <option value="warehouse">At Warehouse</option>
                       <option value="in_transit">In Transit</option>
                       <option value="delivering">Out for Delivery</option>
                       <option value="delivered">Delivered</option>
                       <option value="failed">Failed Delivery</option>
                     </select>
                   </div>
                   <div className="relative">
                     <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-[#5A6B6E]" size={18} />
                     <input 
                       type="text" 
                       placeholder="Current Location"
                       value={updateForm.location}
                       onChange={(e) => setUpdateForm({...updateForm, location: e.target.value})}
                       className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm pl-11 pr-4 py-4 font-semibold text-[14px] text-[#1F292B] focus:bg-white focus:outline-none transition-all"
                     />
                   </div>
                   <div className="relative">
                     <Edit className="absolute left-4 top-6 text-[#5A6B6E]" size={18} />
                     <textarea 
                       placeholder="Status Details/Notes"
                       value={updateForm.description}
                       onChange={(e) => setUpdateForm({...updateForm, description: e.target.value})}
                       rows={4}
                       className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm pl-11 pr-4 py-4 font-semibold text-[14px] text-[#1F292B] focus:bg-white focus:outline-none transition-all"
                     />
                   </div>
                </div>

                {/* Proof Capture */}
                {updateForm.status === 'delivered' && (
                  <motion.div 
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    className="space-y-6 pt-4 border-t border-[#D5E0E2]/20"
                  >
                    <div className="flex justify-between items-center">
                      <h4 className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#1F292B]">Delivery Proof Required</h4>
                      <p className="text-[10px] font-medium text-[#5A6B6E]">{proofPhotos.length}/4 Photos • {proofSignature ? '1' : '0'}/1 Signature</p>
                    </div>

                    {!proofSignature || proofPhotos.length === 0 ? (
                      <div className="bg-[#ff3b30]/10 border border-[#ff3b30]/20 p-4 rounded-xl flex items-center gap-3">
                        <AlertTriangle size={18} className="text-[#ff3b30]" />
                        <p className="text-[11px] font-bold text-[#ff3b30] uppercase tracking-widest">Proof Required: Attach photos and signature</p>
                      </div>
                    ) : (
                      <div className="bg-[#34c759]/10 border border-[#34c759]/20 p-4 rounded-xl flex items-center gap-3">
                        <CheckCircle size={18} className="text-[#34c759]" />
                        <p className="text-[11px] font-bold text-[#34c759] uppercase tracking-widest">Proof ready for submission</p>
                      </div>
                    )}

                    <div className="space-y-4">
                      {/* Photo Grid */}
                      <div className="grid grid-cols-2 gap-3">
                        {proofPhotos.map((photo, idx) => (
                          <div key={idx} className="relative group aspect-square rounded-apple overflow-hidden border border-[#D5E0E2]/30 bg-[#EEF4F5]">
                            <img src={photo} alt={`Proof ${idx + 1}`} className="w-full h-full object-cover" />
                            <button 
                              type="button"
                              onClick={() => removePhoto(idx)}
                              className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                        
                        {proofPhotos.length < 4 && (
                          <button 
                            type="button" 
                            onClick={() => fileInputRef.current?.click()}
                            className="aspect-square rounded-apple border-2 border-dashed border-[#D5E0E2] bg-[#EEF4F5] flex flex-col items-center justify-center gap-2 hover:border-[#F26D0E]/50 hover:bg-[#F26D0E]/5 transition-all text-[#5A6B6E] hover:text-[#F26D0E]"
                          >
                            <Camera size={24} />
                            <span className="text-[9px] font-bold uppercase tracking-widest">Add Photo</span>
                          </button>
                        )}
                      </div>

                      <input 
                        type="file" 
                        ref={fileInputRef}
                        accept="image/*"
                        onChange={handlePhotoCapture}
                        className="hidden"
                      />

                      {/* Signature Area */}
                      <button 
                        type="button"
                        onClick={() => setShowSigModal(true)}
                        className={`w-full py-4 rounded-apple border transition-all flex items-center justify-center gap-3 ${
                          proofSignature 
                            ? 'bg-[#34c759]/5 border-[#34c759] text-[#34c759]' 
                            : 'bg-[#EEF4F5] border-[#D5E0E2]/30 text-[#1F292B] border-dashed hover:bg-[#EEF4F5]/80'
                        }`}
                      >
                        {proofSignature ? (
                          <>
                            <CheckCircle size={18} />
                            <span className="text-[12px] font-bold uppercase tracking-widest">Signature Captured</span>
                          </>
                        ) : (
                          <>
                            <Edit size={18} />
                            <span className="text-[12px] font-bold uppercase tracking-widest">Collect Recipient Signature</span>
                          </>
                        )}
                      </button>

                      {proofSignature && (
                        <div className="relative rounded-apple border border-[#D5E0E2]/30 bg-white p-4 flex items-center justify-center">
                          <img src={proofSignature} alt="Signature Proof" className="h-20 object-contain mix-blend-multiply" />
                          <button 
                            type="button"
                            onClick={() => setShowSigModal(true)}
                            className="absolute top-2 right-2 p-1.5 bg-[#EEF4F5] rounded-full text-[#5A6B6E] hover:text-[#1F292B]"
                          >
                            <RefreshCcw size={12} />
                          </button>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                <button 
                  type="submit"
                  className="w-full bg-black text-white py-4 rounded-full font-semibold text-[16px] shadow-apple active:scale-95 transition-all mt-4"
                >
                  Commit Status Update
                </button>
              </form>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bulk Update Overlay */}
      <AnimatePresence>
        {isBulkCaptureOpen && (
          <motion.div 
            initial={{ opacity: 0, y: 100 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 100 }}
            className="fixed inset-0 z-[60] bg-white flex flex-col"
          >
            <div className="flex-grow p-8 space-y-8 overflow-y-auto">
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => setIsBulkCaptureOpen(false)}
                  className="w-12 h-12 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center text-[#5A6B6E]"
                >
                  <X size={20} />
                </button>
                <p className="text-[11px] font-bold uppercase tracking-widest text-[#5A6B6E]">Bulk Delivery Proof</p>
                <div className="w-12" />
              </div>

              <div className="bg-[#F26D0E]/5 p-6 rounded-apple border border-[#F26D0E]/10">
                <h3 className="text-xl font-semibold tracking-tight text-[#1F292B] mb-2">Delivering {selectedIds.size} Items</h3>
                <p className="text-sm font-medium text-[#5A6B6E]">Capture collective proof of delivery for this batch.</p>
                <div className="mt-4 flex flex-wrap gap-2">
                  {tasks.filter(t => selectedIds.has(t.id)).map(t => (
                    <span key={t.id} className="px-2 py-1 bg-white border border-[#D5E0E2]/20 rounded-md text-[9px] font-bold text-[#5A6B6E]">
                       #{t.tracking_number}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <h4 className="text-[12px] font-bold uppercase tracking-[0.15em] text-[#1F292B]">Collective Proof Required</h4>
                  <p className="text-[10px] font-medium text-[#5A6B6E]">{proofPhotos.length}/4 Photos • {proofSignature ? '1' : '0'}/1 Signature</p>
                </div>

                {!proofSignature || proofPhotos.length === 0 ? (
                  <div className="bg-[#ff3b30]/10 border border-[#ff3b30]/20 p-4 rounded-xl flex items-center gap-3">
                    <AlertTriangle size={18} className="text-[#ff3b30]" />
                    <p className="text-[11px] font-bold text-[#ff3b30] uppercase tracking-widest">Proof Required for Batch</p>
                  </div>
                ) : (
                  <div className="bg-[#34c759]/10 border border-[#34c759]/20 p-4 rounded-xl flex items-center gap-3">
                    <CheckCircle size={18} className="text-[#34c759]" />
                    <p className="text-[11px] font-bold text-[#34c759] uppercase tracking-widest">Batch proof ready</p>
                  </div>
                )}

                <div className="space-y-4">
                  {/* Photo Grid */}
                  <div className="grid grid-cols-2 gap-3">
                    {proofPhotos.map((photo, idx) => (
                      <div key={idx} className="relative group aspect-square rounded-apple overflow-hidden border border-[#D5E0E2]/30 bg-[#EEF4F5]">
                        <img src={photo} alt={`Proof ${idx + 1}`} className="w-full h-full object-cover" />
                        <button 
                          type="button"
                          onClick={() => removePhoto(idx)}
                          className="absolute top-2 right-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg active:scale-90 transition-transform"
                        >
                          <X size={14} />
                        </button>
                      </div>
                    ))}
                    
                    {proofPhotos.length < 4 && (
                      <button 
                        type="button" 
                        onClick={() => fileInputRef.current?.click()}
                        className="aspect-square rounded-apple border-2 border-dashed border-[#D5E0E2] bg-[#EEF4F5] flex flex-col items-center justify-center gap-2 hover:border-[#F26D0E]/50 hover:bg-[#F26D0E]/5 transition-all text-[#5A6B6E] hover:text-[#F26D0E]"
                      >
                        <Camera size={24} />
                        <span className="text-[9px] font-bold uppercase tracking-widest">Add Photo</span>
                      </button>
                    )}
                  </div>

                  <input 
                    type="file" 
                    ref={fileInputRef}
                    accept="image/*"
                    onChange={handlePhotoCapture}
                    className="hidden"
                  />

                  {/* Signature Area */}
                  <button 
                    type="button"
                    onClick={() => setShowSigModal(true)}
                    className={`w-full py-4 rounded-apple border transition-all flex items-center justify-center gap-3 ${
                      proofSignature 
                        ? 'bg-[#34c759]/5 border-[#34c759] text-[#34c759]' 
                        : 'bg-[#EEF4F5] border-[#D5E0E2]/30 text-[#1F292B] border-dashed hover:bg-[#EEF4F5]/80'
                    }`}
                  >
                    {proofSignature ? (
                      <>
                        <CheckCircle size={18} />
                        <span className="text-[12px] font-bold uppercase tracking-widest">Captured Signature</span>
                      </>
                    ) : (
                      <>
                        <Edit size={18} />
                        <span className="text-[12px] font-bold uppercase tracking-widest">Collect Recipient Signature</span>
                      </>
                    )}
                  </button>

                  {proofSignature && (
                    <div className="relative rounded-apple border border-[#D5E0E2]/30 bg-white p-4 flex items-center justify-center">
                      <img src={proofSignature} alt="Signature Proof" className="h-20 object-contain mix-blend-multiply" />
                      <button 
                        type="button"
                        onClick={() => setShowSigModal(true)}
                        className="absolute top-2 right-2 p-1.5 bg-[#EEF4F5] rounded-full text-[#5A6B6E] hover:text-[#1F292B]"
                      >
                        <RefreshCcw size={12} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <button 
                onClick={handleBulkUpdate}
                disabled={isBulkUpdating || !proofSignature || proofPhotos.length === 0}
                className="w-full bg-black text-white py-4 rounded-full font-semibold text-[16px] shadow-apple active:scale-95 transition-all mt-4 disabled:opacity-50"
              >
                {isBulkUpdating ? 'Commiting Batch...' : 'Confirm Bulk Delivery'}
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Shipment Details Modal */}
      <AnimatePresence>
        {showDetailsModal && detailsShipment && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[130] bg-white/95 backdrop-blur-xl flex flex-col"
          >
            <div className="flex-grow p-8 space-y-10 overflow-y-auto max-w-lg mx-auto w-full">
              <div className="flex justify-between items-center">
                <button 
                  onClick={() => setShowDetailsModal(false)}
                  className="w-12 h-12 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center text-[#5A6B6E]"
                >
                  <X size={20} />
                </button>
                <div className="bg-[#F26D0E]/10 px-4 py-1.5 rounded-full">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#F26D0E]">Shipment Details</p>
                </div>
                <div className="w-12" />
              </div>

              <div className="space-y-2">
                <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-[0.2em]">Tracking Number</p>
                <h3 className="text-4xl font-bold tracking-tighter text-[#1F292B]">{detailsShipment.tracking_number}</h3>
              </div>

              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="bg-[#EEF4F5] p-6 rounded-[1.5rem]">
                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3 flex items-center gap-2">
                      <User size={12} /> Sender
                    </p>
                    <p className="font-semibold text-[#1F292B] mb-1">{detailsShipment.sender_name}</p>
                    <p className="text-[12px] text-[#5A6B6E] leading-relaxed">{detailsShipment.origin}</p>
                  </div>
                  <div className="bg-[#F26D0E]/5 p-6 rounded-[1.5rem] border border-[#F26D0E]/10">
                    <p className="text-[10px] font-bold text-[#F26D0E] uppercase tracking-widest mb-3 flex items-center gap-2">
                      <User size={12} /> Receiver
                    </p>
                    <p className="font-semibold text-[#1F292B] mb-1">{detailsShipment.receiver_name}</p>
                    <p className="text-[12px] text-[#5A6B6E] leading-relaxed">{detailsShipment.destination}</p>
                    {detailsShipment.receiver_phone && (
                      <p className="text-[12px] font-bold text-[#F26D0E] mt-3">{detailsShipment.receiver_phone}</p>
                    )}
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="bg-white border border-[#D5E0E2]/20 p-5 rounded-[1.5rem] shadow-apple">
                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Package size={12} /> Specs
                    </p>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[13px]">
                        <span className="text-[#5A6B6E]">Weight</span>
                        <span className="font-semibold">{detailsShipment.weight} kg</span>
                      </div>
                      <div className="flex justify-between items-center text-[13px]">
                        <span className="text-[#5A6B6E]">Size</span>
                        <span className="font-semibold capitalize">{detailsShipment.parcel_size || 'Standard'}</span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-white border border-[#D5E0E2]/20 p-5 rounded-[1.5rem] shadow-apple">
                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-2 flex items-center gap-2">
                      <Clock size={12} /> Timeline
                    </p>
                    <div className="space-y-2">
                      <div className="flex justify-between items-center text-[13px]">
                        <span className="text-[#5A6B6E]">Logged</span>
                        <span className="font-semibold">{new Date(detailsShipment.created_at).toLocaleDateString([], { month: 'short', day: 'numeric' })}</span>
                      </div>
                      <div className="flex justify-between items-center text-[13px]">
                        <span className="text-[#5A6B6E]">Status</span>
                        <span className="font-bold text-[#F26D0E] uppercase text-[10px]">{detailsShipment.status.replace('_', ' ')}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {detailsShipment.status === 'delivered' && (
                  <div className="space-y-4">
                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-[0.22em] text-center">Proof of Delivery</p>
                    <div className="bg-white border border-[#D5E0E2]/20 p-6 rounded-[1.5rem] shadow-apple space-y-6">
                      <div className="space-y-3">
                        <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Captured Photos</p>
                        <div className="grid grid-cols-2 gap-2">
                          {parseProofImages(detailsShipment.delivery_proof_image).map((img, idx) => (
                            <div key={idx} className="aspect-square rounded-apple-sm overflow-hidden border border-[#D5E0E2]/30 bg-[#EEF4F5]">
                              <img src={img} alt="Proof" className="w-full h-full object-cover" />
                            </div>
                          ))}
                          {parseProofImages(detailsShipment.delivery_proof_image).length === 0 && (
                            <div className="col-span-2 py-6 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center border border-dashed border-[#D5E0E2]">
                              <p className="text-[11px] font-medium text-[#5A6B6E]">No photos recorded</p>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-3 pt-4 border-t border-[#D5E0E2]/10">
                        <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Collector Signature</p>
                        <div className="h-24 rounded-apple-sm bg-[#EEF4F5] border border-[#D5E0E2]/20 flex items-center justify-center p-4">
                          {detailsShipment.delivery_proof_signature ? (
                            <img src={detailsShipment.delivery_proof_signature} alt="Signature" className="h-full object-contain mix-blend-multiply" />
                          ) : (
                            <p className="text-[11px] font-medium text-[#5A6B6E]">No signature found</p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {detailsShipment.updates && detailsShipment.updates.length > 0 && (
                <div className="space-y-6">
                  <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-[0.22em] text-center">Historical Chain</p>
                  <div className="space-y-4">
                    {detailsShipment.updates.map((update, idx) => (
                      <div key={idx} className="flex gap-4">
                        <div className="flex flex-col items-center">
                          <div className={`w-2 h-2 rounded-full ${idx === 0 ? 'bg-[#F26D0E]' : 'bg-[#D5E0E2]'}`} />
                          {idx !== detailsShipment.updates!.length - 1 && (
                            <div className="w-[1px] h-full bg-[#D5E0E2] my-1" />
                          )}
                        </div>
                        <div className="pb-4">
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-[12px] font-bold text-[#1F292B] uppercase tracking-tight">{update.status.replace('_', ' ')}</span>
                            <span className="text-[10px] font-medium text-[#5A6B6E]">{new Date(update.timestamp).toLocaleString()}</span>
                          </div>
                          <p className="text-[12px] text-[#5A6B6E]">{update.location}</p>
                          {update.description && (
                            <p className="text-[11px] text-[#5A6B6E] italic mt-1 font-medium">{update.description}</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
            
            <div className="p-8 border-t border-[#D5E0E2]/20 bg-white/80 backdrop-blur-xl">
               <button 
                 onClick={() => setShowDetailsModal(false)}
                 className="w-full bg-black text-white py-5 rounded-full font-bold text-lg shadow-apple active:scale-95 transition-all"
               >
                 Close Details
               </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Signature Modal */}
      <AnimatePresence>
        {showSigModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white/95 backdrop-blur-xl flex flex-col p-8"
          >
            <div className="flex justify-between items-center mb-8">
              <h2 className="text-xl font-semibold tracking-tight text-[#1F292B]">Digital <span className="text-[#34c759]">Signature</span></h2>
              <button 
                onClick={() => setShowSigModal(false)}
                className="w-10 h-10 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center text-[#5A6B6E]"
              >
                <X size={20} />
              </button>
            </div>

            <div className="flex-grow bg-white rounded-apple border border-[#D5E0E2]/20 shadow-apple overflow-hidden relative">
              <SignatureCanvas 
                ref={sigPad}
                penColor="#1F292B"
                canvasProps={{ className: 'w-full h-full' }}
              />
              <button 
                onClick={() => sigPad.current?.clear()}
                className="absolute bottom-6 left-6 bg-[#ff3b30] p-4 rounded-apple-sm text-white shadow-apple active:scale-95 transition-all"
              >
                <Trash2 size={20} />
              </button>
            </div>

            <div className="mt-8">
              <button 
                onClick={saveSignature}
                className="w-full bg-[#34c759] py-5 rounded-full font-semibold text-white tracking-tight shadow-apple active:scale-95 transition-all"
              >
                Confirm Signature
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Vehicle Selection Modal */}
      <AnimatePresence>
        {showVehicleModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[120] bg-white flex flex-col p-6"
          >
            <div className="flex justify-between items-center mb-8">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#1F292B]">Fleet <span className="text-[#F26D0E]">Inventory</span></h2>
                <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Select your operational unit</p>
              </div>
              <button 
                onClick={() => setShowVehicleModal(false)}
                className="w-12 h-12 bg-[#EEF4F5] hover:bg-[#D5E0E2]/30 rounded-apple-sm flex items-center justify-center transition-all text-[#5A6B6E]"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto space-y-4 pr-2">
              <button
                onClick={() => handleVehicleSelect(null)}
                className={`w-full p-6 rounded-apple border text-left transition-all shadow-apple ${
                  !assignedVehicle.id 
                    ? 'bg-red-500 border-red-500 text-white' 
                    : 'bg-white border-[#D5E0E2]/20 hover:bg-[#EEF4F5]'
                }`}
              >
                <div className="flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-apple-sm flex items-center justify-center ${
                    !assignedVehicle.id ? 'bg-white/20 text-white' : 'bg-red-500/10 text-red-500'
                  }`}>
                    <X size={28} />
                  </div>
                  <div className="flex-grow">
                    <h4 className="text-lg font-semibold tracking-tight">Unassign Currently Linked</h4>
                    <p className={`text-[10px] font-bold uppercase tracking-widest ${
                      !assignedVehicle.id ? 'text-white/70' : 'text-[#5A6B6E]'
                    }`}>Reset assignment</p>
                  </div>
                </div>
              </button>

              {vehicles.map((v) => (
                <button
                  key={v.id}
                  disabled={v.current_driver_id && v.current_driver_id !== user?.id}
                  onClick={() => handleVehicleSelect(v)}
                  className={`w-full p-6 rounded-apple border text-left transition-all shadow-apple ${
                    assignedVehicle.id === v.id 
                      ? 'bg-[#F26D0E] border-[#F26D0E] text-white' 
                      : v.current_driver_id && v.current_driver_id !== user?.id
                        ? 'bg-[#EEF4F5] border-[#D5E0E2]/20 opacity-50 cursor-not-allowed'
                        : 'bg-white border-[#D5E0E2]/20 hover:bg-[#EEF4F5]'
                  }`}
                >
                  <div className="flex items-center gap-4">
                    <div className={`w-14 h-14 rounded-apple-sm flex items-center justify-center ${
                      assignedVehicle.id === v.id ? 'bg-white/20 text-white' : 'bg-[#F26D0E]/10 text-[#F26D0E]'
                    }`}>
                      <Truck size={28} />
                    </div>
                    <div className="flex-grow">
                      <div className="flex items-center gap-2">
                        <h4 className="text-lg font-semibold tracking-tight">{v.plate_number}</h4>
                        {v.current_driver_id && v.current_driver_id !== user?.id ? (
                          <span className="text-[8px] font-bold uppercase px-2 py-0.5 rounded-full bg-red-500 text-white">
                            In Use: {v.current_driver}
                          </span>
                        ) : v.status === 'maintenance' ? (
                          <span className={`text-[8px] font-bold uppercase px-2 py-0.5 rounded-full ${
                             assignedVehicle.id === v.id ? 'bg-white text-black' : 'bg-[#ff9500] text-white'
                          }`}>In Service</span>
                        ) : (
                          <span className={`text-[8px] font-bold uppercase px-2 py-0.5 rounded-full ${
                            assignedVehicle.id === v.id ? 'bg-white/20 text-white' : 'bg-[#34c759] text-white'
                         }`}>Available</span>
                        )}
                      </div>
                      <p className={`text-[10px] font-bold uppercase tracking-widest ${
                        assignedVehicle.id === v.id ? 'text-white/70' : 'text-[#5A6B6E]'
                      }`}>{v.type}</p>
                      <p className={`text-xs font-medium mt-1 ${
                        assignedVehicle.id === v.id ? 'text-white/90' : 'text-[#5A6B6E]'
                      }`}>{v.model || 'Standard Unit'}</p>
                    </div>
                    {assignedVehicle.id === v.id && (
                      <div className="w-10 h-10 rounded-full bg-white flex items-center justify-center text-[#F26D0E]">
                        <CheckCircle size={24} />
                      </div>
                    )}
                  </div>
                </button>
              ))}
            </div>

            <div className="mt-8 p-6 bg-[#EEF4F5] rounded-apple border border-[#D5E0E2]/20">
              <div className="flex items-center gap-3">
                <Shield size={20} className="text-[#F26D0E]" />
                <p className="text-[11px] font-medium text-[#5A6B6E] leading-relaxed">
                  By selecting a vehicle, you confirm you have performed the mandatory pre-shift safety inspection.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* Notifications Modal */}
      <AnimatePresence>
        {showNotifications && (
          <motion.div 
            initial={{ opacity: 0, x: 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: 100 }}
            className="fixed inset-0 z-[130] bg-[#EEF4F5] flex flex-col"
          >
            <div className="p-8 pb-4 flex justify-between items-center bg-white shadow-sm">
              <div>
                <h2 className="text-2xl font-semibold tracking-tight text-[#1F292B]">Comm <span className="text-[#F26D0E]">Center</span></h2>
                <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Direct Dispatch Alerts</p>
              </div>
              <button 
                onClick={() => setShowNotifications(false)}
                className="w-12 h-12 bg-[#EEF4F5] hover:bg-[#D5E0E2]/30 rounded-apple-sm flex items-center justify-center transition-all text-[#5A6B6E]"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-grow overflow-y-auto p-6 space-y-4">
              {notifications.length === 0 ? (
                <div className="h-full flex flex-col items-center justify-center opacity-30">
                  <Bell size={48} className="mb-4 text-[#5A6B6E]" />
                  <p className="text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">No active transmissions</p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div 
                    key={n.id}
                    onClick={() => {
                      if (!n.read) markNotificationAsRead(n.id);
                    }}
                    className={`p-6 rounded-apple shadow-apple border transition-all cursor-pointer ${
                      n.read ? 'bg-[#EEF4F5] border-transparent opacity-60' : 'bg-white border-[#F26D0E]/20 shadow-md'
                    }`}
                  >
                    <div className="flex gap-4">
                      <div className={`w-12 h-12 rounded-apple-sm flex items-center justify-center shrink-0 ${
                        n.type === 'assignment' ? 'bg-[#34c759]/10 text-[#34c759]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'
                      }`}>
                        {n.type === 'assignment' ? <Package size={20} /> : <AlertTriangle size={20} />}
                      </div>
                      <div className="flex-grow">
                        <div className="flex justify-between items-start mb-1 text-[#1F292B]">
                          <h4 className="text-sm font-semibold tracking-tight">{n.title}</h4>
                          <span className="text-[8px] font-bold text-[#5A6B6E] uppercase">{new Date(n.created_at || n.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-[11px] font-medium text-[#5A6B6E] leading-relaxed">{n.message}</p>
                        {!n.read && (
                          <span className="text-[8px] font-bold uppercase tracking-widest text-[#F26D0E] mt-2 block">New Transmission</span>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-8">
              <button 
                onClick={() => setNotifications([])}
                className="w-full py-4 text-[11px] font-bold uppercase tracking-widest text-[#5A6B6E] hover:text-[#ff3b30] transition-colors"
              >
                Clear Transmissions
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {/* AI Route Optimizer */}
      <AnimatePresence>
        {showOptimizer && (
          <RouteOptimizer 
            shipments={tasks}
            onClose={() => setShowOptimizer(false)}
            onApplyRoute={(sorted) => {
              setTasks(sorted);
              setIsOptimized(true);
              setActivityLogs(prev => [
                { id: Math.random().toString(36).substr(2, 9), action: 'AI Optimized Route Enforced', timestamp: new Date().toISOString(), type: 'system' },
                ...prev
              ]);
              setShowOptimizer(false);
            }}
          />
        )}
      </AnimatePresence>

    </div>
  );
}
