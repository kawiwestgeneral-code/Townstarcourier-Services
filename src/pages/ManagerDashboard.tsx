import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { Package, MapPin, User, Loader2, List, Shield, Search, ChevronDown, ChevronUp, History, Info, Clock, Truck, FileText, CheckCircle, RefreshCcw, ArrowRight, LayoutDashboard, TrendingUp, DollarSign, Pencil, Trash2 } from 'lucide-react';
import { format } from 'date-fns';
import { Shipment, TrackingUpdate } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { useNavigate, Link } from 'react-router-dom';
import ShipmentReceipt from '../components/ShipmentReceipt';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, Cell } from 'recharts';
import { ZAMBIAN_DATA } from '../constants';

export default function ManagerDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'overview' | 'shipments' | 'drivers' | 'branches'>('overview');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [drivers, setDrivers] = useState<any[]>([]);
  const [branches, setBranches] = useState<any[]>([]);
  const [potentialManagers, setPotentialManagers] = useState<any[]>([]);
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
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  
  const [newBranch, setNewBranch] = useState({
    name: '',
    location: '',
    manager_id: '',
    province: ''
  });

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

  const fetchBranches = async () => {
    try {
      const res = await fetch('/api/admin/branches', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setBranches(data);
    } catch (err) {
      console.error('Failed to fetch branches');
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

  const fetchPotentialManagers = async () => {
    try {
      const res = await fetch('/api/admin/potential-managers', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setPotentialManagers(data);
    } catch (err) {
      console.error('Failed to fetch managers');
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingBranch(true);
    try {
      const res = await fetch('/api/admin/branches', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newBranch)
      });
      if (res.ok) {
        setSuccessMessage('New branch created successfully');
        setNewBranch({ name: '', location: '', manager_id: '', province: '' });
        fetchBranches();
        setTimeout(() => setSuccessMessage(null), 3000);
      }
    } catch (err) {
      console.error('Failed to create branch');
    } finally {
      setIsCreatingBranch(false);
    }
  };

  const handleUpdateDriverStatus = async (driverId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/users/${driverId}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setSuccessMessage('Driver status updated');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchDrivers();
      }
    } catch (err) {
      console.error('Failed to update driver status');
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
      fetchBranches();
      fetchPotentialManagers();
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
      } else {
        const error = await res.json();
        alert(error.error || 'Failed to assign driver');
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
        <Loader2 className="animate-spin h-10 w-10 text-[#F26D0E]" />
      </div>
    );
  }

  return (
    <div className="bg-[#EEF4F5] min-h-screen p-6 sm:p-10 pt-32">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
          <div>
            <h1 className="text-4xl font-semibold text-[#1F292B] tracking-tight flex items-center">
              <Shield className="mr-4 h-8 w-8 text-[#F26D0E]" />
              Network Operations
            </h1>
            <div className="flex items-center space-x-8 mt-8">
              <button 
                onClick={() => setActiveTab('overview')}
                className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'overview' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
              >
                Overview
              </button>
              <button 
                onClick={() => setActiveTab('shipments')}
                className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'shipments' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
              >
                Shipments
              </button>
              <button 
                onClick={() => setActiveTab('drivers')}
                className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'drivers' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
              >
                Fleet Status
              </button>
                <button 
                  onClick={() => setActiveTab('branches')}
                  className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'branches' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                >
                  Regional Hubs
                </button>
            </div>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
              <input 
                type="text" 
                placeholder="Search branch shipments..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-11 pr-4 py-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 text-[14px] font-medium transition-all w-48 lg:w-64 shadow-sm"
              />
            </div>
            
            <select 
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-[13px] font-semibold focus:outline-none transition-all cursor-pointer hover:bg-white/80 shadow-sm"
            >
              <option value="all">All Phases</option>
              <option value="pending">Pending</option>
              <option value="picked_up">Picked Up</option>
              <option value="in_transit">In Transit</option>
              <option value="out_for_delivery">Out for Delivery</option>
              <option value="delivered">Delivered</option>
              <option value="exception">Exception</option>
            </select>

            <Link 
              to="/admin/fleet" 
              className="hidden lg:flex items-center gap-2 px-5 py-3 rounded-apple-sm bg-black text-white text-[13px] font-bold shadow-sm hover:bg-black/90 transition-all active:scale-95"
            >
              <Truck size={14} />
              Fleet Sync
            </Link>

            <button onClick={() => fetchShipments()} className="p-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm hover:bg-[#0B3033] hover:text-white transition-all shadow-sm">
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
          <div className="p-8">
            {activeTab === 'overview' ? (
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                  {[
                    { label: 'Total Shipments', value: stats?.total_shipments || 0, icon: <Package className="text-blue-500" /> },
                    { label: 'Delivered', value: stats?.delivered_parcels || 0, icon: <CheckCircle className="text-green-500" /> },
                    { label: 'Total Revenue', value: `K${(stats?.total_revenue || 0).toLocaleString()}`, icon: <DollarSign className="text-orange-500" /> },
                    { label: 'Gross Profit', value: `K${(stats?.total_profit || 0).toLocaleString()}`, icon: <TrendingUp className="text-purple-500" /> }
                  ].map((item, idx) => (
                    <div key={idx} className="bg-[#EEF4F5] p-8 rounded-[2rem] border border-[#D5E0E2]/20 flex flex-col justify-between h-full">
                      <div className="p-3 bg-white w-fit rounded-2xl shadow-sm mb-6">
                        {item.icon}
                      </div>
                      <div>
                        <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{item.label}</p>
                        <p className="text-3xl font-bold text-[#1F292B] tracking-tight">{item.value}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                  <div className="bg-white border border-[#D5E0E2]/20 p-8 rounded-[2rem] shadow-sm">
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#1F292B] flex items-center gap-2">
                        <TrendingUp size={18} className="text-[#F26D0E]" />
                        Revenue Trend
                      </h3>
                      <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Last 30 Days</p>
                    </div>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats?.trends || []}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }}
                            tickFormatter={(val) => {
                              const date = new Date(val);
                              return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                            }}
                          />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} />
                          <RechartsTooltip 
                            contentStyle={{ borderRadius: '1rem', border: '1px solid #D5E0E2', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}
                            labelStyle={{ fontWeight: 'bold', marginBottom: '4px' }}
                          />
                          <Bar dataKey="revenue" fill="#F26D0E" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="bg-white border border-[#D5E0E2]/20 p-8 rounded-[2rem] shadow-sm">
                    <div className="mb-6 flex items-center justify-between">
                      <h3 className="text-lg font-bold text-[#1F292B] flex items-center gap-2">
                        <Package size={18} className="text-orange-500" />
                        Shipment Volume
                      </h3>
                      <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Daily Activity</p>
                    </div>
                    <div className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={stats?.trends || []}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                          <XAxis 
                            dataKey="date" 
                            axisLine={false} 
                            tickLine={false} 
                            tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }}
                            tickFormatter={(val) => {
                              const date = new Date(val);
                              return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                            }}
                          />
                          <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} />
                          <RechartsTooltip 
                            contentStyle={{ borderRadius: '1rem', border: '1px solid #D5E0E2', boxShadow: '0 10px 25px rgba(0,0,0,0.05)' }}
                          />
                          <Bar dataKey="shipments" fill="#ff9500" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>

                {/* Monthly Revenue Trend Analysis */}
                <div className="bg-[#EEF4F5] border border-[#D5E0E2]/20 p-10 rounded-[2.5rem]">
                  <div className="mb-10 flex items-center justify-between">
                    <div>
                      <h3 className="text-2xl font-bold text-[#1F292B] flex items-center gap-2 tracking-tight">
                        <TrendingUp size={24} className="text-[#F26D0E]" />
                        Monthly Performance Analytics
                      </h3>
                      <p className="text-[#5A6B6E] text-[14px] font-medium mt-1">Strategic overview of revenue growth across months.</p>
                    </div>
                    <div className="flex bg-white p-1 rounded-full shadow-sm border border-[#D5E0E2]/20">
                      <div className="px-6 py-2 rounded-full text-[12px] font-bold bg-[#F26D0E] text-white">Full History</div>
                    </div>
                  </div>
                  <div className="h-[350px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats?.monthly_trends || []}>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                        <XAxis 
                          dataKey="month" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 11, fontWeight: 700, fill: '#5A6B6E' }}
                          tickFormatter={(val) => {
                            const [year, month] = val.split('-');
                            const date = new Date(parseInt(year), parseInt(month) - 1);
                            return date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
                          }}
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fontSize: 11, fontWeight: 700, fill: '#5A6B6E' }} 
                          tickFormatter={(val) => `K${val.toLocaleString()}`}
                          dx={-10} 
                        />
                        <RechartsTooltip 
                          contentStyle={{ borderRadius: '20px', border: 'none', boxShadow: '0 20px 40px rgba(0,0,0,0.1)', padding: '15px' }}
                          labelStyle={{ fontWeight: '800', marginBottom: '5px', fontSize: '14px' }}
                          formatter={(value: any) => [`K${value.toLocaleString()}`, 'Revenue']}
                        />
                        <Bar dataKey="revenue" fill="#F26D0E" radius={[8, 8, 0, 0]} barSize={60}>
                          { (stats?.monthly_trends || []).map((entry: any, index: number) => (
                            <Cell key={`cell-${index}`} fill={index === (stats?.monthly_trends || []).length - 1 ? '#F26D0E' : '#F26D0E/40'} />
                          ))}
                        </Bar>
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>
            ) : activeTab === 'shipments' ? (
              <>
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-semibold text-[#1F292B] flex items-center">
                    <List className="mr-3 h-5 w-5 text-[#F26D0E]" />
                    Branch Shipments
                  </h2>
                  <span className="text-[12px] font-bold text-[#5A6B6E] uppercase tracking-wider">{filteredShipments.length} Active Shipments</span>
                </div>

                <div className="space-y-4">
                  {filteredShipments.map((s) => (
                    <div key={s.id} className="border border-[#D5E0E2]/20 rounded-apple shadow-sm bg-white overflow-hidden group hover:border-[#F26D0E]/30 transition-all">
                      <div className="p-6 md:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
                        <div className="flex items-center space-x-6">
                          <div className={`w-14 h-14 rounded-apple-sm flex items-center justify-center transition-colors ${
                            s.status === 'delivered' ? 'bg-[#34c759]/10 text-[#34c759]' : 
                            s.status === 'exception' ? 'bg-[#ff3b30]/10 text-[#ff3b30]' : 
                            'bg-[#F26D0E]/10 text-[#F26D0E]'
                          }`}>
                            <Package size={28} />
                          </div>
                          <div>
                            <div className="flex items-center gap-3">
                              <h3 className="text-lg font-bold text-[#1F292B] tracking-tight">{s.tracking_number}</h3>
                              <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                                s.status === 'delivered' ? 'bg-[#34c759]/10 text-[#34c759]' : 
                                s.status === 'exception' ? 'bg-[#ff3b30]/10 text-[#ff3b30]' : 
                                'bg-[#EEF4F5] text-[#5A6B6E]'
                              }`}>
                                {s.status.replace('_', ' ')}
                              </span>
                              {(s as any).driver_name && (
                                <span className="px-3 py-1 bg-orange-50 text-orange-600 rounded-full text-[10px] font-bold uppercase tracking-widest border border-orange-100 flex items-center gap-1.5">
                                  <User size={10} />
                                  { (s as any).driver_name }
                                </span>
                              )}
                            </div>
                            <div className="flex items-center gap-2 mt-1 text-[13px] font-medium text-[#5A6B6E]">
                              <span className="text-[#1F292B] font-semibold">{s.origin}</span>
                              <ArrowRight size={14} className="opacity-40" />
                              <span className="text-[#1F292B] font-semibold">{s.destination}</span>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center space-x-4">
                          <div className="text-right mr-4 hidden sm:block">
                            <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Revenue</p>
                            <p className="text-[15px] font-semibold text-[#1F292B]">K{s.price?.toLocaleString()}</p>
                          </div>
                          <div className="h-10 w-px bg-[#D5E0E2]/30 mx-4 hidden md:block" />
                          <div className="flex items-center gap-3">
                            <button 
                              onClick={() => setShowReceipt(s)}
                              className="p-2 rounded-full text-[#5A6B6E] hover:text-[#F26D0E] hover:bg-[#EEF4F5] transition-all"
                              title="Download Receipt"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => toggleExpand(s.id)}
                              className={`p-2 rounded-full transition-all ${expandedId === s.id ? 'bg-[#F26D0E] text-white shadow-apple' : 'text-[#5A6B6E] hover:text-black hover:bg-[#EEF4F5]'}`}
                            >
                              {expandedId === s.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {expandedId === s.id && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-[#EEF4F5]/50 border-t border-[#D5E0E2]/30 p-8 md:p-10"
                          >
                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
                              <div className="space-y-6">
                                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center mb-2">
                                  <Truck className="h-3 w-3 mr-1.5 text-black" /> Assign Driver
                                </h4>
                                <div className="space-y-4">
                                  <select 
                                    className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5 transition-all shadow-sm cursor-pointer"
                                    value={s.driver_id || ''}
                                    onChange={(e) => handleAssignDriver(s.id, e.target.value)}
                                    disabled={assigningDriverId === s.id}
                                  >
                                    <option value="">No Driver Assigned</option>
                                    {drivers.map(d => (
                                      <option key={d.id} value={d.id}>{d.name}</option>
                                    ))}
                                  </select>

                                  <div className="space-y-3 pt-4 border-t border-[#D5E0E2]/20">
                                    <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider ml-1">Manual Status Override</p>
                                    <div className="flex flex-col gap-3">
                                      <select 
                                        value={newUpdate.status}
                                        onChange={e => setNewUpdate({...newUpdate, status: e.target.value as TrackingUpdate['status']})}
                                        className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5"
                                      >
                                        <option value="pending">Pending</option>
                                        <option value="picked_up">Picked Up</option>
                                        <option value="in_transit">In Transit</option>
                                        <option value="out_for_delivery">Out for Delivery</option>
                                        <option value="delivered">Delivered</option>
                                        <option value="exception">Exception</option>
                                      </select>
                                      <input 
                                        placeholder="Location Description"
                                        value={newUpdate.location}
                                        onChange={e => setNewUpdate({...newUpdate, location: e.target.value})}
                                        className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5 outline-none"
                                      />
                                      <button 
                                        onClick={() => handleStatusUpdate(s.id)}
                                        disabled={statusLoading === s.id}
                                        className="w-full bg-black hover:bg-black/90 text-white font-medium py-3.5 rounded-full transition-all shadow-apple disabled:opacity-50 text-[14px] flex items-center justify-center mt-2 active:scale-95"
                                      >
                                        {statusLoading === s.id ? <Loader2 className="animate-spin h-5 w-5" /> : 'Apply Status Change'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              <div className="space-y-6">
                                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center mb-2">
                                  <History className="h-3 w-3 mr-1.5 text-black" /> Activity Log
                                </h4>
                                {loadingUpdates ? (
                                  <div className="flex justify-center py-10">
                                    <Loader2 className="animate-spin h-6 w-6 text-[#D5E0E2]" />
                                  </div>
                                ) : shipmentUpdates.length === 0 ? (
                                  <div className="text-center py-10 bg-white/50 rounded-apple-sm border border-dashed border-[#D5E0E2]">
                                    <p className="text-[12px] font-medium text-[#5A6B6E]">No activity logged yet</p>
                                  </div>
                                ) : (
                                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-2 custom-scrollbar">
                                    {shipmentUpdates.map((update) => (
                                      <div key={update.id} className="bg-white p-4 rounded-apple-sm border border-[#D5E0E2]/20 shadow-sm">
                                        <div className="flex justify-between items-start mb-1">
                                          <span className="text-[12px] font-bold text-[#1F292B] uppercase tracking-tight">{update.status.replace('_', ' ')}</span>
                                          <span className="text-[10px] font-medium text-[#5A6B6E]">{format(new Date(update.timestamp), 'MMM dd, HH:mm')}</span>
                                        </div>
                                        <p className="text-[11px] font-medium text-[#5A6B6E] mb-1">{update.location}</p>
                                        <p className="text-[12px] text-[#1F292B] leading-relaxed">{update.description}</p>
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
                    <div className="text-center py-20 bg-gray-50 rounded-[2.5rem] border border-dashed border-[#D5E0E2]">
                      <Package size={48} className="mx-auto text-[#D5E0E2] mb-4" />
                      <p className="text-lg font-semibold text-[#5A6B6E]">No shipments found in this branch</p>
                    </div>
                  )}
                </div>
              </>
            ) : activeTab === 'drivers' ? (
              <>
                <div className="flex items-center justify-between mb-8">
                  <h2 className="text-xl font-semibold text-[#1F292B] flex items-center">
                    <Truck className="mr-3 h-5 w-5 text-orange-500" />
                    Fleet Management
                  </h2>
                  <span className="text-[12px] font-bold text-[#5A6B6E] uppercase tracking-wider">{drivers.length} Drivers Assigned</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {drivers.map((d) => (
                    <div key={d.id} className="p-6 bg-white border border-[#D5E0E2]/20 rounded-apple shadow-sm hover:shadow-md transition-all">
                      <div className="flex items-start justify-between mb-4">
                        <div className="w-12 h-12 bg-[#EEF4F5] rounded-apple-sm flex items-center justify-center text-[#1F292B]">
                          <User size={24} />
                        </div>
                        <div className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                          d.status === 'active' ? 'bg-[#34c759]/10 text-[#34c759]' : 'bg-[#ff3b30]/10 text-[#ff3b30]'
                        }`}>
                          {d.status || 'inactive'}
                        </div>
                      </div>
                      <h3 className="text-[17px] font-bold text-[#1F292B]">{d.name}</h3>
                      <p className="text-[13px] font-medium text-[#5A6B6E] mb-4">{d.email}</p>
                      
                      <div className="pt-4 border-t border-[#D5E0E2]/10 flex items-center justify-between">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6B6E]">Update Status</span>
                        <div className="flex bg-[#EEF4F5] p-1 rounded-full">
                          <button 
                            onClick={() => handleUpdateDriverStatus(d.id, 'active')}
                            className={`px-4 py-1 rounded-full text-[10px] font-bold transition-all ${d.status === 'active' ? 'bg-white shadow-sm text-[#34c759]' : 'text-[#5A6B6E]'}`}
                          >
                            Active
                          </button>
                          <button 
                            onClick={() => handleUpdateDriverStatus(d.id, 'inactive')}
                            className={`px-4 py-1 rounded-full text-[10px] font-bold transition-all ${d.status === 'inactive' ? 'bg-white shadow-sm text-[#ff3b30]' : 'text-[#5A6B6E]'}`}
                          >
                            Inactive
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {drivers.length === 0 && (
                    <div className="col-span-full text-center py-20 bg-gray-50 rounded-[2.5rem] border border-dashed border-[#D5E0E2]">
                      <User size={48} className="mx-auto text-[#D5E0E2] mb-4" />
                      <p className="text-lg font-semibold text-[#5A6B6E]">No drivers assigned to this branch</p>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
                <div className="lg:col-span-4 space-y-8">
                  <div className="bg-[#EEF4F5] p-8 rounded-[2rem] border border-[#D5E0E2]/20">
                    <h2 className="text-xl font-bold text-[#1F292B] mb-6 flex items-center">
                      <MapPin className="mr-3 h-5 w-5 text-orange-500" />
                      Add Hub
                    </h2>
                    <form onSubmit={handleCreateBranch} className="space-y-5">
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest ml-1">Province</label>
                        <select 
                          required
                          value={newBranch.province}
                          onChange={(e) => {
                            setNewBranch({
                              ...newBranch, 
                              province: e.target.value,
                              name: '' 
                            });
                          }}
                          className="w-full px-5 py-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-medium text-[#1F292B] cursor-pointer"
                        >
                          <option value="">Select a Province</option>
                          {Object.keys(ZAMBIAN_DATA).sort().map(province => (
                            <option key={province} value={province}>{province}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest ml-1">Hub Name (Town)</label>
                        <select 
                          required
                          disabled={!newBranch.province}
                          value={newBranch.name}
                          onChange={(e) => {
                            const town = e.target.value;
                            setNewBranch({
                              ...newBranch, 
                              name: town,
                              location: `${town}, ${newBranch.province}, Zambia`
                            });
                          }}
                          className="w-full px-5 py-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-medium text-[#1F292B] cursor-pointer disabled:opacity-50"
                        >
                          <option value="">Select a Town</option>
                          {newBranch.province && ZAMBIAN_DATA[newBranch.province].sort().map(town => (
                            <option key={town} value={town}>{town}</option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest ml-1">Location Details</label>
                        <input 
                          type="text" 
                          required
                          placeholder="Specific area or street"
                          value={newBranch.location}
                          onChange={e => setNewBranch({...newBranch, location: e.target.value})}
                          className="w-full px-5 py-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-medium text-[#1F292B]"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest ml-1">Assign Manager</label>
                        <select 
                          required
                          value={newBranch.manager_id}
                          onChange={e => setNewBranch({...newBranch, manager_id: e.target.value})}
                          className="w-full px-5 py-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:ring-4 focus:ring-orange-500/10 outline-none transition-all font-medium text-[#1F292B] cursor-pointer"
                        >
                          <option value="">Select a Manager</option>
                          {potentialManagers.map(m => (
                            <option key={m.id} value={m.id}>{m.name} ({m.email})</option>
                          ))}
                        </select>
                      </div>
                      <button 
                        type="submit"
                        disabled={isCreatingBranch}
                        className="w-full bg-black text-white rounded-full py-4 font-bold text-[15px] shadow-apple hover:bg-black/90 transition-all active:scale-95 disabled:opacity-50 mt-4"
                      >
                        {isCreatingBranch ? <Loader2 className="animate-spin h-5 w-5 mx-auto" /> : 'Register Hub'}
                      </button>
                    </form>
                  </div>
                </div>

                <div className="lg:col-span-8">
                  <div className="flex items-center justify-between mb-8">
                    <h2 className="text-xl font-semibold text-[#1F292B] flex items-center">
                      <List className="mr-3 h-5 w-5 text-[#F26D0E]" />
                      Active Hubs
                    </h2>
                    <span className="text-[12px] font-bold text-[#5A6B6E] uppercase tracking-wider">{branches.length} Registered</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {branches.map(b => (
                      <div key={b.id} className="p-6 bg-white border border-[#D5E0E2]/20 rounded-apple-sm hover:border-orange-500/30 transition-all group">
                        <div className="flex items-start justify-between mb-2">
                          <h3 className="text-[17px] font-bold text-[#1F292B]">{b.name}</h3>
                          <div className="p-2 bg-orange-50 text-orange-500 rounded-apple-sm opacity-0 group-hover:opacity-100 transition-opacity">
                            <MapPin size={16} />
                          </div>
                        </div>
                        <p className="text-[14px] font-medium text-[#5A6B6E] flex items-center gap-2 mb-4">
                          <MapPin size={14} className="opacity-40" />
                          {b.location}
                        </p>
                        <div className="pt-4 border-t border-[#EEF4F5] flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <div className="w-8 h-8 rounded-full bg-[#EEF4F5] flex items-center justify-center text-[10px] font-black uppercase text-[#1F292B]">
                              {potentialManagers.find(m => m.id === b.manager_id)?.name.charAt(0) || '?'}
                            </div>
                            <div>
                              <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Manager</p>
                              <p className="text-[12px] font-semibold text-[#1F292B]">
                                {potentialManagers.find(m => m.id === b.manager_id)?.name || 'Unassigned'}
                              </p>
                            </div>
                          </div>
                          <span className="text-[10px] font-black text-[#5A6B6E]">{format(new Date(b.created_at), 'yyyy')}</span>
                        </div>
                      </div>
                    ))}
                    {branches.length === 0 && (
                      <div className="col-span-full text-center py-16 bg-[#EEF4F5] rounded-[2rem] border border-dashed border-[#D5E0E2]">
                        <p className="text-[14px] font-medium text-[#5A6B6E]">No active hubs in the network</p>
                      </div>
                    )}
                  </div>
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
