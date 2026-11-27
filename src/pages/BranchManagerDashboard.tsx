import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { Package, MapPin, User, Loader2, List, Shield, Search, ChevronDown, ChevronUp, History, Info, Clock, Truck, FileText, CheckCircle, RefreshCcw, ArrowRight, LayoutDashboard, TrendingUp, DollarSign } from 'lucide-react';
import { format } from 'date-fns';
import { Shipment, TrackingUpdate } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import ShipmentReceipt from '../components/ShipmentReceipt';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer } from 'recharts';

export default function BranchManagerDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'shipments' | 'drivers'>('overview');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState<string | null>(null);
  const [assigningDriverId, setAssigningDriverId] = useState<string | null>(null);
  const [shipmentUpdates, setShipmentUpdates] = useState<TrackingUpdate[]>([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [showReceipt, setShowReceipt] = useState<Shipment | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [newUpdate, setNewUpdate] = useState({
    status: 'in_transit' as TrackingUpdate['status'],
    location: '',
    description: ''
  });

  const fetchDrivers = async () => {
    try {
      const res = await fetch('/api/manager/drivers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setDrivers(data);
    } catch (err) {
      console.error('Failed to fetch drivers');
    }
  };

  const fetchStats = async () => {
    try {
      const res = await fetch('/api/manager/branch-stats', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setStats(data);
    } catch (err) {
      console.error('Failed to fetch stats');
    }
  };

  const fetchShipments = async () => {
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

      const data = await res.json();
      if (res.ok) {
        setShipments(data);
      }
    } catch (err) {
      console.error('Failed to fetch shipments');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (token) {
      fetchShipments();
      fetchDrivers();
      fetchStats();
    }
  }, [token]);

  const handleAssignDriver = async (shipmentId: string, driverId: string) => {
    setAssigningDriverId(shipmentId);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/assign`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ driver_id: driverId })
      });
      if (res.ok) {
        setSuccessMessage('Driver assigned successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to assign driver');
    } finally {
      setAssigningDriverId(null);
    }
  };

  const handleStatusUpdate = async (shipmentId: string) => {
    setStatusLoading(shipmentId);
    try {
      const res = await fetch(`/api/admin/shipments/${shipmentId}/updates`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newUpdate),
      });
      if (res.ok) {
        setNewUpdate({ status: 'in_transit', location: '', description: '' });
        fetchShipmentUpdates(shipmentId);
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to update status');
    } finally {
      setStatusLoading(null);
    }
  };

  const fetchShipmentUpdates = async (shipmentId: string) => {
    setLoadingUpdates(true);
    try {
      const shipment = shipments.find(s => s.id === shipmentId);
      if (!shipment) return;
      const res = await fetch(`/api/track/${shipment.tracking_number}`);
      if (res.ok) {
        const data = await res.json();
        setShipmentUpdates(data.updates || []);
      }
    } catch (err) {
      console.error('Failed to fetch updates');
    } finally {
      setLoadingUpdates(false);
    }
  };

  const toggleExpand = (id: string) => {
    if (expandedId === id) {
      setExpandedId(null);
      setShipmentUpdates([]);
    } else {
      setExpandedId(id);
      fetchShipmentUpdates(id);
    }
  };

  const filteredShipments = shipments.filter(s => {
    const matchesSearch = 
      s.tracking_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.sender_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.receiver_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      s.destination.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#EEF4F5]">
        <div className="flex flex-col items-center">
          <Loader2 className="animate-spin h-12 w-12 text-[#ff9500] mb-4" />
          <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest Ital">Accessing Local Hub...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#EEF4F5] min-h-screen p-6 sm:p-10 pt-32">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
          <div>
            <h1 className="text-4xl font-semibold text-[#1F292B] tracking-tight flex items-center">
              <Shield className="mr-4 h-9 w-9 text-[#ff9500]" />
              Branch Command
            </h1>
            <p className="text-[#5A6B6E] font-medium mt-1 text-[14px]">Managing operations for branch association.</p>
            
            <div className="flex items-center space-x-8 mt-10">
              {[
                { id: 'overview', label: 'Local Intelligence', icon: LayoutDashboard },
                { id: 'shipments', label: 'Parcel Flow', icon: Package },
                { id: 'drivers', label: 'Active Fleet', icon: Truck }
              ].map(tab => (
                <button 
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`text-[14px] font-bold pb-3 border-b-2 transition-all flex items-center gap-2 ${activeTab === tab.id ? 'border-[#ff9500] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                >
                  <tab.icon size={16} />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
              <input 
                type="text" 
                placeholder="Search local logs..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 pr-4 py-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-[#ff9500]/5 text-[14px] font-medium transition-all w-48 lg:w-64"
              />
            </div>
            
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-[13px] font-semibold focus:outline-none transition-all cursor-pointer hover:bg-white/80"
            >
              <option value="all">Status: All</option>
              <option value="pending">Pending Pick-up</option>
              <option value="in_transit">In Transit</option>
              <option value="delivered">Delivered</option>
            </select>

            <Link 
              to="/admin/fleet" 
              className="hidden lg:flex items-center gap-2 px-5 py-3 rounded-apple-sm bg-black text-white text-[13px] font-bold shadow-sm hover:bg-black/90 transition-all active:scale-95"
            >
              <Truck size={14} />
              Fleet Command
            </Link>

            <button onClick={() => fetchShipments()} className="p-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm hover:bg-[#0B3033] hover:text-white transition-all">
              <RefreshCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        <AnimatePresence>
          {successMessage && (
            <motion.div 
              initial={{ opacity: 0, y: -20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -20 }}
              className="mb-6 p-4 bg-[#34c759] text-white rounded-apple-sm font-semibold flex items-center justify-between shadow-lg"
            >
              <div className="flex items-center">
                <CheckCircle className="mr-2 h-5 w-5" />
                {successMessage}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <div className="bg-white rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 overflow-hidden">
          <div className="p-10">
            {activeTab === 'overview' ? (
              <div className="space-y-12">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[
                    { label: 'Fleet Shipments', value: stats?.total_shipments || 0, icon: <Package className="text-[#F26D0E]" /> },
                    { label: 'Completed Deliveries', value: stats?.delivered_parcels || 0, icon: <CheckCircle className="text-[#34c759]" /> },
                    { label: 'Branch Revenue', value: `K${(stats?.total_revenue || 0).toLocaleString()}`, icon: <DollarSign className="text-[#ff9500]" /> },
                    { label: 'Fleet Efficiency', value: '98.5%', icon: <TrendingUp className="text-[#af52de]" /> }
                  ].map((item, idx) => (
                    <div key={idx} className="bg-[#EEF4F5] p-8 rounded-[2rem] border border-[#D5E0E2]/20 flex flex-col justify-between h-full group hover:bg-white transition-all hover:shadow-apple-hover">
                      <div className="p-4 bg-white w-fit rounded-2xl shadow-sm mb-8 group-hover:bg-[#EEF4F5]">
                        {item.icon}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{item.label}</p>
                        <p className="text-4xl font-bold text-[#1F292B] tracking-tight">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="bg-[#EEF4F5] border border-[#D5E0E2]/20 p-10 rounded-[2.5rem]">
                   <div className="mb-10 flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-[#1F292B] flex items-center gap-2 tracking-tight">
                        <TrendingUp size={24} className="text-[#ff9500]" />
                        Performance Analytics
                      </h3>
                      <p className="text-[#5A6B6E] text-[14px] font-medium mt-1">Daily operational volume and distribution.</p>
                    </div>
                    <div className="flex bg-white p-1 rounded-full shadow-sm border border-[#D5E0E2]/20">
                      <button className="px-6 py-2 rounded-full text-[12px] font-bold bg-black text-white">30 Days</button>
                      <button className="px-6 py-2 rounded-full text-[12px] font-bold text-[#5A6B6E]">Quarterly</button>
                    </div>
                  </div>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.trends || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                        <XAxis 
                          dataKey="date" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 11, fontWeight: 700, fill: '#5A6B6E' }}
                          tickFormatter={(val) => format(new Date(val), 'dd MMM')}
                          dy={10}
                        />
                        <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fontWeight: 700, fill: '#5A6B6E' }} dx={-10} />
                        <RechartsTooltip 
                          contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', padding: '15px' }}
                          labelStyle={{ fontWeight: '800', marginBottom: '5px', fontSize: '14px' }}
                        />
                        <Bar dataKey="revenue" fill="#ff9500" radius={[6, 6, 0, 0]} barSize={32} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : activeTab === 'shipments' ? (
              <div className="space-y-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-[#1F292B] tracking-tight">Active Consignments</h2>
                  <span className="text-[12px] font-black text-[#5A6B6E] uppercase tracking-widest">{filteredShipments.length} Records found</span>
                </div>

                <div className="space-y-4">
                  {filteredShipments.map((s) => (
                    <div key={s.id} className="border border-[#D5E0E2]/20 rounded-[1.5rem] shadow-sm bg-white overflow-hidden group hover:border-[#ff9500]/50 transition-all">
                      <div className="p-8 flex flex-col md:flex-row md:items-center justify-between gap-8">
                        <div className="flex items-center space-x-8">
                          <div className={`w-16 h-16 rounded-2xl flex items-center justify-center transition-colors ${
                            s.status === 'delivered' ? 'bg-[#34c759]/10 text-[#34c759]' : 'bg-[#ff9500]/10 text-[#ff9500]'
                          }`}>
                            <Package size={32} />
                          </div>
                          <div>
                            <div className="flex items-center gap-4">
                              <h3 className="text-xl font-bold text-[#1F292B] tracking-tighter">{s.tracking_number}</h3>
                              <span className={`px-4 py-1 rounded-full text-[11px] font-black uppercase tracking-widest ${
                                s.status === 'delivered' ? 'bg-[#34c759] text-white' : 'bg-[#EEF4F5] text-[#5A6B6E]'
                              }`}>
                                {s.status.replace('_', ' ')}
                              </span>
                            </div>
                            <div className="flex items-center gap-3 mt-2 text-[14px] font-semibold text-[#5A6B6E]">
                              <span className="text-[#1F292B]">{s.origin}</span>
                              <ArrowRight size={16} className="opacity-30" />
                              <span className="text-[#1F292B]">{s.destination}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-6">
                           {(s as any).driver_name && (
                            <div className="hidden lg:block border-r border-[#D5E0E2]/30 pr-6">
                              <p className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest mb-1">Field Tech</p>
                              <div className="flex items-center gap-2">
                                <User size={12} className="text-[#ff9500]" />
                                <span className="text-[14px] font-bold text-[#1F292B]">{(s as any).driver_name}</span>
                              </div>
                            </div>
                          )}
                          <div className="text-right">
                            <p className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest mb-1">Revenue</p>
                            <p className="text-xl font-bold text-[#1F292B]">K{s.price?.toLocaleString()}</p>
                          </div>
                          <button 
                            onClick={() => toggleExpand(s.id)}
                            className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${expandedId === s.id ? 'bg-[#ff9500] text-white shadow-apple' : 'bg-[#EEF4F5] text-[#1F292B] hover:bg-[#0B3033] hover:text-white'}`}
                          >
                            {expandedId === s.id ? <ChevronUp size={24} /> : <ChevronDown size={24} />}
                          </button>
                        </div>
                      </div>

                      <AnimatePresence>
                        {expandedId === s.id && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-[#EEF4F5]/50 border-t border-[#D5E0E2]/30 p-10"
                          >
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
                              <div className="space-y-8">
                                <div>
                                  <h4 className="text-[12px] font-black uppercase tracking-widest text-[#5A6B6E] flex items-center mb-6">
                                    <Truck className="h-4 w-4 mr-2 text-[#ff9500]" /> Operations Control
                                  </h4>
                                  <div className="space-y-5">
                                    <div className="space-y-2">
                                      <label className="text-[11px] font-bold text-[#5A6B6E] uppercase ml-1">Dispatch Fleet Driver</label>
                                      <select 
                                        className="w-full p-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[15px] font-bold focus:ring-4 focus:ring-[#ff9500]/10 appearance-none transition-all shadow-sm cursor-pointer"
                                        value={s.driver_id || ''}
                                        onChange={(e) => handleAssignDriver(s.id, e.target.value)}
                                        disabled={assigningDriverId === s.id}
                                      >
                                        <option value="">Pending Assignment</option>
                                        {drivers.map(d => (
                                          <option key={d.id} value={d.id}>{d.name} ({d.status})</option>
                                        ))}
                                      </select>
                                    </div>

                                    <div className="pt-6 border-t border-[#D5E0E2]/20 space-y-4">
                                      <div className="space-y-2">
                                        <label className="text-[11px] font-bold text-[#5A6B6E] uppercase ml-1">Phase Correction</label>
                                        <select 
                                          value={newUpdate.status}
                                          onChange={e => setNewUpdate({...newUpdate, status: e.target.value as TrackingUpdate['status']})}
                                          className="w-full p-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[15px] font-bold"
                                        >
                                          <option value="pending">Pending Pick-up</option>
                                          <option value="picked_up">Scanned at Hub</option>
                                          <option value="in_transit">In Transit</option>
                                          <option value="out_for_delivery">Out for Delivery</option>
                                          <option value="delivered">Confirmed Delivered</option>
                                          <option value="exception">Operational Exception</option>
                                        </select>
                                      </div>
                                      <input 
                                        placeholder="Current Facility Location"
                                        value={newUpdate.location}
                                        onChange={e => setNewUpdate({...newUpdate, location: e.target.value})}
                                        className="w-full p-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[15px] font-bold focus:ring-4 focus:ring-[#ff9500]/10"
                                      />
                                      <button 
                                        onClick={() => handleStatusUpdate(s.id)}
                                        disabled={statusLoading === s.id}
                                        className="w-full bg-[#ff9500] hover:bg-[#ff9500]/90 text-white font-black py-4 rounded-full transition-all shadow-apple disabled:opacity-50 text-[15px] flex items-center justify-center active:scale-95"
                                      >
                                        {statusLoading === s.id ? <Loader2 className="animate-spin h-6 w-6" /> : 'Apply Tactical Update'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-8">
                                <h4 className="text-[12px] font-black uppercase tracking-widest text-[#5A6B6E] flex items-center mb-6">
                                  <History className="h-4 w-4 mr-2 text-black" /> Consignment History
                                </h4>
                                {loadingUpdates ? (
                                  <div className="flex justify-center py-20">
                                    <Loader2 className="animate-spin h-8 w-8 text-[#D5E0E2]" />
                                  </div>
                                ) : shipmentUpdates.length === 0 ? (
                                  <div className="text-center py-16 bg-white rounded-3xl border border-dashed border-[#D5E0E2]">
                                    <p className="text-[14px] font-bold text-[#5A6B6E]">No activity archived</p>
                                  </div>
                                ) : (
                                  <div className="space-y-4 max-h-[400px] overflow-y-auto pr-4 custom-scrollbar">
                                    {shipmentUpdates.map((update) => (
                                      <div key={update.id} className="bg-white p-6 rounded-2xl border border-[#D5E0E2]/20 shadow-sm">
                                        <div className="flex justify-between items-start mb-2">
                                          <span className="text-[13px] font-black text-[#1F292B] uppercase tracking-tight">{update.status.replace('_', ' ')}</span>
                                          <span className="text-[11px] font-bold text-[#5A6B6E]">{format(new Date(update.timestamp), 'dd MMM, HH:mm')}</span>
                                        </div>
                                        <p className="text-[11px] font-black text-[#ff9500] mb-2 flex items-center gap-1">
                                          <MapPin size={10} /> {update.location}
                                        </p>
                                        <p className="text-[13px] text-[#1F292B] leading-relaxed font-medium">{update.description}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  ))}
                  
                  {filteredShipments.length === 0 && (
                    <div className="text-center py-32 bg-[#EEF4F5] rounded-[3rem] border border-dashed border-[#D5E0E2]">
                      <Package size={64} className="mx-auto text-[#D5E0E2] mb-6" />
                      <h3 className="text-2xl font-bold text-[#1F292B]">Zero Records Traceable</h3>
                      <p className="text-[#5A6B6E] text-[15px] font-medium mt-2">Adjust your filters or verify local hub synchronization.</p>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="space-y-10">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-2xl font-bold text-[#1F292B] tracking-tight">Active Fleet Units</h2>
                  <span className="text-[12px] font-black text-[#5A6B6E] uppercase tracking-widest">{drivers.length} Personnel Registered</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {drivers.map((d) => (
                    <div key={d.id} className="p-8 bg-[#EEF4F5] border border-[#D5E0E2]/20 rounded-[2rem] hover:bg-white hover:shadow-apple transition-all group">
                      <div className="flex items-start justify-between mb-8">
                        <div className="w-16 h-16 bg-white rounded-2xl flex items-center justify-center text-[#1F292B] shadow-sm group-hover:bg-[#EEF4F5]">
                          <User size={32} />
                        </div>
                        <div className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ${
                          d.status === 'active' ? 'bg-[#34c759] text-white' : 'bg-[#ff3b30] text-white'
                        }`}>
                          {d.status || 'inactive'}
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-[#1F292B] tracking-tighter">{d.name}</h3>
                      <p className="text-[14px] font-medium text-[#5A6B6E] mt-1">{d.email}</p>
                      
                      <div className="mt-8 pt-8 border-t border-[#D5E0E2]/30 flex items-center justify-between">
                        <div className="flex flex-col">
                          <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest">Efficiency</span>
                          <span className="text-[15px] font-bold text-[#1F292B]">Elite Level</span>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className="w-2 h-2 rounded-full bg-[#34c759] animate-pulse" />
                          <span className="text-[12px] font-bold text-[#34c759]">System Active</span>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {drivers.length === 0 && (
                    <div className="col-span-full text-center py-32 bg-[#EEF4F5] rounded-[3rem] border border-dashed border-[#D5E0E2]">
                      <User size={64} className="mx-auto text-[#D5E0E2] mb-6" />
                      <p className="text-xl font-bold text-[#5A6B6E]">No active fleet units assigned to this hub</p>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showReceipt && (
          <ShipmentReceipt 
            shipment={showReceipt} 
            onClose={() => setShowReceipt(null)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
