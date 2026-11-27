import React, { useState, useEffect } from 'react';
import { useAuth } from '../AuthContext';
import { Package, Truck, CheckCircle2, Clock, MapPin, ChevronRight, Search, Book, Plus, Trash2, Home, User, Mail, Globe, Loader2, ArrowRight, AlertCircle, Edit3, Weight, FileText, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { Shipment, SavedAddress } from '../types';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { z } from 'zod';
import { generateInvoice } from '../utils/invoice';

const addressSchema = z.object({
  label: z.string().min(2, 'Label must be at least 2 characters').max(20, 'Label too long'),
  full_name: z.string().min(3, 'Full name must be at least 3 characters'),
  address_line: z.string().min(5, 'Address must be at least 5 characters'),
  city: z.string().min(2, 'City is required'),
  country: z.string().min(2, 'Country is required'),
});

type AddressErrors = {
  [K in keyof z.infer<typeof addressSchema>]?: string;
};

export default function Dashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'shipments' | 'addresses'>('shipments');
  const [shipmentView, setShipmentView] = useState<'active' | 'history'>('active');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [addresses, setAddresses] = useState<SavedAddress[]>([]);
  const [loading, setLoading] = useState(true);
  const [shipmentFilter, setShipmentFilter] = useState('');
  
  // New Address Form State
  const [isAddingAddress, setIsAddingAddress] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addressLoading, setAddressLoading] = useState(false);
  const [addressErrors, setAddressErrors] = useState<AddressErrors>({});
  const [newAddress, setNewAddress] = useState({
    label: '',
    full_name: '',
    address_line: '',
    city: '',
    country: ''
  });

  const fetchData = async () => {
    if (!token) return;
    try {
      setLoading(true);
      const [shipRes, addrRes] = await Promise.all([
        fetch('/api/my-shipments', { headers: { 'Authorization': `Bearer ${token}` } }),
        fetch('/api/addresses', { headers: { 'Authorization': `Bearer ${token}` } })
      ]);
      
      if (shipRes.status === 401 || addrRes.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      if (shipRes.ok) setShipments(await shipRes.json());
      if (addrRes.ok) setAddresses(await addrRes.json());
    } catch (err) {
      console.error('Failed to fetch dashboard data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token]);

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    setAddressErrors({});
    
    const result = addressSchema.safeParse(newAddress);
    if (!result.success) {
      const formattedErrors: AddressErrors = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path[0] as keyof AddressErrors;
        formattedErrors[path] = issue.message;
      });
      setAddressErrors(formattedErrors);
      return;
    }

    setAddressLoading(true);
    try {
      const url = editingId ? `/api/addresses/${editingId}` : '/api/addresses';
      const method = editingId ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newAddress),
      });
      if (res.ok) {
        setIsAddingAddress(false);
        setEditingId(null);
        setNewAddress({ label: '', full_name: '', address_line: '', city: '', country: '' });
        fetchData();
      }
    } catch (err) {
      console.error('Failed to save address');
    } finally {
      setAddressLoading(false);
    }
  };

  const handleEditAddress = (addr: SavedAddress) => {
    setNewAddress({
      label: addr.label,
      full_name: addr.full_name,
      address_line: addr.address_line,
      city: addr.city,
      country: addr.country
    });
    setEditingId(addr.id);
    setIsAddingAddress(true);
  };

  const handleCancelEdit = () => {
    setIsAddingAddress(false);
    setEditingId(null);
    setNewAddress({ label: '', full_name: '', address_line: '', city: '', country: '' });
    setAddressErrors({});
  };

  const handleDeleteAddress = async (id: string) => {
    if (!confirm('Are you sure you want to delete this address?')) return;
    try {
      const res = await fetch(`/api/addresses/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Failed to delete address');
    }
  };

  const [expandedShipment, setExpandedShipment] = useState<string | null>(null);

  const filteredShipments = shipments.filter(s => {
    const matchesSearch = s.tracking_number.toLowerCase().includes(shipmentFilter.toLowerCase()) ||
                         s.receiver_name.toLowerCase().includes(shipmentFilter.toLowerCase());
    const matchesView = shipmentView === 'active' ? s.status !== 'delivered' : s.status === 'delivered';
    return matchesSearch && matchesView;
  });

  if (loading && shipments.length === 0) return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Loader2 className="animate-spin h-8 w-8 text-platinum-blue" />
    </div>
  );

  return (
    <div className="bg-[#EEF4F5] min-h-screen p-4 sm:p-6 lg:p-10 pt-6 sm:pt-10 lg:pt-12">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-8 sm:mb-12 gap-5 sm:gap-6">
          <div>
            <h1 className="text-3xl sm:text-4xl font-semibold text-[#1F292B] tracking-tight">Control Center</h1>
            <p className="text-[#5A6B6E] font-medium mt-2 text-[14px] flex flex-wrap items-center">
              <User className="h-4 w-4 mr-2 text-[#F26D0E] shrink-0" /> {user?.name} <span className="mx-2 opacity-30">•</span> Premium Member
            </p>
          </div>
          
          <div className="w-full sm:w-auto grid grid-cols-2 sm:flex bg-[#D5E0E2]/20 p-1.5 rounded-full border border-[#D5E0E2]/30">
            <button 
              onClick={() => setActiveTab('shipments')}
              className={`px-4 sm:px-8 py-2.5 min-h-[44px] rounded-full text-[13px] font-semibold transition-all ${activeTab === 'shipments' ? 'bg-white text-[#1F292B] shadow-apple' : 'text-[#5A6B6E] hover:text-[#1F292B]'}`}
            >
              My Parcels
            </button>
            <button 
              onClick={() => setActiveTab('addresses')}
              className={`px-4 sm:px-8 py-2.5 min-h-[44px] rounded-full text-[13px] font-semibold transition-all ${activeTab === 'addresses' ? 'bg-white text-[#1F292B] shadow-apple' : 'text-[#5A6B6E] hover:text-[#1F292B]'}`}
            >
              Hubs Registry
            </button>
          </div>
        </div>

        {/* Quick Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6 mb-10 sm:mb-16">
          <StatCard title="Active Shipments" value={shipments.filter(s => s.status !== 'delivered').length} icon={<Package />} />
          <StatCard title="Total Delivered" value={shipments.filter(s => s.status === 'delivered').length} icon={<CheckCircle2 />} />
          <StatCard title="Saved Hubs" value={addresses.length} icon={<MapPin />} />
          <div className="bg-[#F26D0E] p-5 sm:p-8 rounded-[2rem] shadow-apple group cursor-pointer overflow-hidden relative">
            <div className="relative z-10 text-white">
              <p className="text-[10px] sm:text-[11px] font-bold text-white/60 uppercase tracking-widest mb-2">Account Status</p>
              <div className="flex items-end justify-between gap-2">
                <p className="text-xl sm:text-2xl font-semibold">PREMIUM</p>
                <div className="bg-white/20 px-2 py-1 rounded text-[10px] font-bold">PRO</div>
              </div>
            </div>
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-700" />
          </div>
        </div>

        {/* SHIPMENTS TAB */}
        <AnimatePresence mode="wait">
          {activeTab === 'shipments' && (
            <motion.div
              key="shipments"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-4">
                <div className="flex flex-col gap-4">
                  <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight flex items-center">
                    <Package className="mr-3 h-6 w-6 text-[#F26D0E]" />
                    {shipmentView === 'active' ? 'Active Shipments' : 'Logistics History'}
                  </h2>
                  <div className="flex bg-[#D5E0E2]/20 p-1 rounded-full w-fit">
                    <button 
                      onClick={() => setShipmentView('active')}
                      className={`px-6 py-1.5 rounded-full text-[12px] font-semibold transition-all ${shipmentView === 'active' ? 'bg-white text-[#1F292B] shadow-sm' : 'text-[#5A6B6E] hover:text-[#1F292B]'}`}
                    >
                      Active
                    </button>
                    <button 
                      onClick={() => setShipmentView('history')}
                      className={`px-6 py-1.5 rounded-full text-[12px] font-semibold transition-all ${shipmentView === 'history' ? 'bg-white text-[#1F292B] shadow-sm' : 'text-[#5A6B6E] hover:text-[#1F292B]'}`}
                    >
                      History
                    </button>
                  </div>
                </div>
                <div className="relative max-w-sm w-full">
                  <Search className="absolute left-5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                  <input 
                    type="text" 
                    placeholder="Search tracking ID..."
                    value={shipmentFilter}
                    onChange={(e) => setShipmentFilter(e.target.value)}
                    className="w-full pl-12 pr-6 py-4 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 text-[15px] font-medium transition-all"
                  />
                </div>
              </div>

              {filteredShipments.length === 0 ? (
                <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] p-10 sm:p-24 text-center border border-[#D5E0E2]/30">
                  <Truck className="h-14 w-14 text-[#D5E0E2] mx-auto mb-6" />
                  <h3 className="text-xl font-semibold text-[#1F292B] mb-2 font-sans">
                    {shipmentView === 'active' ? 'No Active Shipments' : 'History Empty'}
                  </h3>
                  <p className="text-[#5A6B6E] font-medium text-[15px] max-w-sm mx-auto">
                    {shipmentView === 'active' 
                      ? "You don't have any parcels in transit right now. Use the pricing calculator to get started."
                      : "You haven't completed any shipments yet. Once delivered, your parcels will archive here."}
                  </p>
                  {shipmentView === 'active' && (
                    <Link to="/" className="mt-8 sm:mt-10 inline-flex items-center text-[#F26D0E] font-semibold text-[15px] hover:underline py-2">
                      Calculate Rates <ArrowRight className="ml-2 h-4 w-4" />
                    </Link>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                  {filteredShipments.map((shipment) => (
                    <div 
                      key={shipment.id}
                      className="group bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/30 hover:border-[#F26D0E]/20 hover:shadow-apple transition-all flex flex-col overflow-hidden"
                    >
                      <div className="p-6 sm:p-8 pb-4">
                        <div className="flex justify-between items-start gap-2 mb-6 sm:mb-8">
                          <div className="bg-[#EEF4F5] p-3.5 sm:p-4 rounded-apple-sm text-[#1F292B]">
                            <Package className="h-6 w-6" />
                          </div>
                          <span className={`px-3.5 sm:px-4 py-1.5 rounded-full text-[10px] font-bold uppercase tracking-widest ${
                            shipment.status === 'delivered' ? 'bg-[#34c759] text-white' : 
                            shipment.status === 'in_transit' ? 'bg-[#F26D0E] text-white' : 'bg-[#ff9500] text-white'
                          }`}>
                            {shipment.status.replace('_', ' ')}
                          </span>
                        </div>
                        
                        <h3 className="text-xl sm:text-2xl font-semibold text-[#1F292B] tracking-tight mb-5 sm:mb-6 break-all">
                          {shipment.tracking_number}
                        </h3>

                        {shipment.status === 'delivered' && (
                          <button 
                            onClick={(e) => {
                              e.stopPropagation();
                              generateInvoice(shipment);
                            }}
                            className="w-full mb-6 flex items-center justify-center space-x-2 py-3.5 bg-[#EEF4F5] hover:bg-[#eaeaec] text-[#1F292B] rounded-apple-sm transition-all"
                          >
                            <FileText className="h-4 w-4" />
                            <span className="text-[12px] font-semibold">Download Invoice</span>
                          </button>
                        )}
                        
                        <div className="space-y-4">
                          <div className="bg-[#EEF4F5] p-5 rounded-apple-sm">
                            <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-2 flex items-center">
                              <MapPin className="h-3 w-3 mr-1.5" /> Destination
                            </p>
                            <p className="font-semibold text-[#1F292B] truncate">{shipment.destination}</p>
                          </div>
                        </div>

                        {/* Collapsible Section */}
                        <AnimatePresence>
                          {expandedShipment === shipment.id && (
                            <motion.div
                              initial={{ height: 0, opacity: 0 }}
                              animate={{ height: 'auto', opacity: 1 }}
                              exit={{ height: 0, opacity: 0 }}
                              className="overflow-hidden"
                            >
                              <div className="pt-8 mt-8 border-t border-[#D5E0E2]/20 space-y-6">
                                <div className="grid grid-cols-2 gap-6">
                                  <div>
                                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1.5">Sender</p>
                                    <p className="text-[14px] font-semibold text-[#1F292B]">{shipment.sender_name}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1.5">Recipient</p>
                                    <p className="text-[14px] font-semibold text-[#1F292B]">{shipment.receiver_name}</p>
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-6">
                                  <div>
                                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1.5">Origin Hub</p>
                                    <p className="text-[14px] font-semibold text-[#1F292B]">{shipment.origin}</p>
                                  </div>
                                  <div>
                                    <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1.5">Weight</p>
                                    <p className="text-[14px] font-semibold text-[#1F292B]">{shipment.weight} kg</p>
                                  </div>
                                </div>
                              </div>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </div>
                      
                      <div className="mt-auto px-6 sm:px-8 py-5 sm:py-6 bg-[#EEF4F5]/50 border-t border-[#D5E0E2]/30 flex items-center justify-between">
                        <button 
                          onClick={() => setExpandedShipment(expandedShipment === shipment.id ? null : shipment.id)}
                          className="text-[12px] font-semibold text-[#F26D0E] hover:underline py-2"
                        >
                          {expandedShipment === shipment.id ? 'Hide Details' : 'View Details'}
                        </button>
                        <Link 
                          to={`/track/${shipment.tracking_number}`}
                          className="flex items-center text-[12px] font-semibold text-[#1F292B] hover:text-[#F26D0E] transition-colors py-2"
                        >
                          Track Live <ChevronRight className="h-4 w-4 ml-1.5 transition-transform group-hover:translate-x-1" />
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </motion.div>
          )}

          {activeTab === 'addresses' && (
            <motion.div
              key="addresses"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              className="space-y-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6 mb-4">
                <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight flex items-center">
                  <Book className="mr-3 h-6 w-6 text-[#F26D0E]" />
                  Address Book
                </h2>
                <button 
                  onClick={() => setIsAddingAddress(true)}
                  className="w-full sm:w-auto justify-center bg-[#0B3033] hover:bg-[#0B3033]/90 text-white text-[13px] font-semibold px-6 sm:px-8 py-3.5 min-h-[44px] rounded-full transition-all shadow-apple flex items-center active:scale-95"
                >
                  <Plus className="h-4 w-4 mr-2" /> Add New Hub
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
                {isAddingAddress && (
                  <motion.div 
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="bg-[#0B3033] text-white rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 shadow-apple relative overflow-hidden"
                  >
                    <div className="absolute top-0 right-0 w-48 h-48 bg-white/5 rounded-full -mr-24 -mt-24" />
                    <div className="flex justify-between items-center mb-6 sm:mb-10">
                      <h3 className="font-semibold text-[15px]">
                        {editingId ? 'Modify Hub' : 'Register Hub'}
                      </h3>
                      <button onClick={handleCancelEdit} className="text-white/40 hover:text-white transition-colors p-2">
                        <X className="h-5 w-5" />
                      </button>
                    </div>
                    <form onSubmit={handleAddAddress} className="space-y-5">
                      <div className="space-y-1">
                        <input 
                          placeholder="Label (e.g. Lusaka Office)"
                          value={newAddress.label}
                          onChange={e => setNewAddress({...newAddress, label: e.target.value})}
                          className={`w-full bg-white/10 border border-white/10 rounded-apple-sm px-6 py-4 text-[14px] focus:ring-4 focus:ring-white/5 focus:outline-none placeholder:text-white/30 font-medium transition-all ${addressErrors.label ? 'border-red-500' : ''}`}
                        />
                        {addressErrors.label && <p className="text-[10px] text-red-300 font-semibold px-2 flex items-center mt-1"><AlertCircle className="h-3 w-3 mr-1" /> {addressErrors.label}</p>}
                      </div>

                      <div className="space-y-1">
                        <input 
                          placeholder="Recipient Full Name"
                          value={newAddress.full_name}
                          onChange={e => setNewAddress({...newAddress, full_name: e.target.value})}
                          className={`w-full bg-white/10 border border-white/10 rounded-apple-sm px-6 py-4 text-[14px] focus:ring-4 focus:ring-white/5 focus:outline-none placeholder:text-white/30 font-medium transition-all ${addressErrors.full_name ? 'border-red-500' : ''}`}
                        />
                        {addressErrors.full_name && <p className="text-[10px] text-red-300 font-semibold px-2 flex items-center mt-1"><AlertCircle className="h-3 w-3 mr-1" /> {addressErrors.full_name}</p>}
                      </div>

                      <div className="space-y-1">
                        <input 
                          placeholder="Street Address"
                          value={newAddress.address_line}
                          onChange={e => setNewAddress({...newAddress, address_line: e.target.value})}
                          className={`w-full bg-white/10 border border-white/10 rounded-apple-sm px-6 py-4 text-[14px] focus:ring-4 focus:ring-white/5 focus:outline-none placeholder:text-white/30 font-medium transition-all ${addressErrors.address_line ? 'border-red-500' : ''}`}
                        />
                        {addressErrors.address_line && <p className="text-[10px] text-red-300 font-semibold px-2 flex items-center mt-1"><AlertCircle className="h-3 w-3 mr-1" /> {addressErrors.address_line}</p>}
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-1">
                          <input 
                            placeholder="City"
                            value={newAddress.city}
                            onChange={e => setNewAddress({...newAddress, city: e.target.value})}
                            className={`w-full bg-white/10 border border-white/10 rounded-apple-sm px-6 py-4 text-[14px] focus:ring-4 focus:ring-white/5 focus:outline-none placeholder:text-white/30 font-medium transition-all ${addressErrors.city ? 'border-red-500' : ''}`}
                          />
                        </div>
                        <div className="space-y-1">
                          <input 
                            placeholder="Country"
                            value={newAddress.country}
                            onChange={e => setNewAddress({...newAddress, country: e.target.value})}
                            className={`w-full bg-white/10 border border-white/10 rounded-apple-sm px-6 py-4 text-[14px] focus:ring-4 focus:ring-white/5 focus:outline-none placeholder:text-white/30 font-medium transition-all ${addressErrors.country ? 'border-red-500' : ''}`}
                          />
                        </div>
                      </div>
                      <button 
                        disabled={addressLoading}
                        className="w-full bg-white text-[#1F292B] py-4 rounded-full font-semibold text-[14px] transition-all flex justify-center items-center mt-8 active:scale-95 disabled:opacity-50"
                      >
                        {addressLoading ? <Loader2 className="animate-spin h-5 w-5" /> : editingId ? 'Update Hub' : 'Register Hub'}
                      </button>
                    </form>
                  </motion.div>
                )}

                {addresses.map((addr) => (
                  <div key={addr.id} className="bg-white rounded-[2rem] sm:rounded-[2.5rem] p-6 sm:p-10 border border-[#D5E0E2]/30 shadow-sm relative group hover:border-[#F26D0E]/20 hover:shadow-apple transition-all flex flex-col">
                    <div className="flex items-center justify-between mb-6 sm:mb-8">
                      <div className="flex items-center space-x-3">
                        <div className="bg-[#EEF4F5] p-3 rounded-apple-sm">
                          <Home className="h-5 w-5 text-[#1F292B]" />
                        </div>
                        <span className="text-[11px] font-bold uppercase tracking-widest text-[#5A6B6E]">{addr.label}</span>
                      </div>
                      <div className="flex items-center space-x-1 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-all">
                        <button 
                          onClick={() => handleEditAddress(addr)}
                          aria-label="Edit address"
                          className="text-[#5A6B6E] hover:text-[#F26D0E] p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors"
                        >
                          <Edit3 className="h-5 w-5" />
                        </button>
                        <button 
                          onClick={() => handleDeleteAddress(addr.id)}
                          aria-label="Delete address"
                          className="text-[#5A6B6E] hover:text-[#ff3b30] p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center transition-colors"
                        >
                          <Trash2 className="h-5 w-5" />
                        </button>
                      </div>
                    </div>
                    
                    <p className="text-xl sm:text-2xl font-semibold text-[#1F292B] mb-2 leading-tight tracking-tight">{addr.full_name}</p>
                    <p className="text-[#5A6B6E] font-medium leading-relaxed mb-1">{addr.address_line}</p>
                    <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">{addr.city}, {addr.country}</p>
                    
                    <div className="mt-8 sm:mt-10 pt-6 sm:pt-8 border-t border-[#D5E0E2]/20 flex items-center justify-between">
                      <div className="flex items-center text-[10px] font-bold uppercase tracking-widest text-[#34c759]">
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1.5" /> Verified Hub
                      </div>
                      <button className="text-[12px] font-semibold text-[#F26D0E] hover:underline py-1.5">Pick Hub</button>
                    </div>
                  </div>
                ))}
                
                {addresses.length === 0 && !isAddingAddress && (
                  <div className="col-span-1 md:col-span-2 lg:col-span-3 bg-white rounded-[2rem] sm:rounded-[2.5rem] p-10 sm:p-24 text-center border border-[#D5E0E2]/30">
                    <Book className="h-14 w-14 text-[#D5E0E2] mx-auto mb-6" />
                    <h3 className="text-xl font-semibold text-[#1F292B] mb-2">Registry Empty</h3>
                    <p className="text-[#5A6B6E] font-medium text-[15px] mb-8 sm:mb-10 max-w-sm mx-auto">Save your high-priority hubs and shipping end-points for rapid dispatching.</p>
                    <button 
                      onClick={() => setIsAddingAddress(true)}
                      className="bg-[#0B3033] text-white px-8 sm:px-10 py-4 min-h-[48px] rounded-full text-[14px] font-semibold hover:opacity-90 transition-all shadow-apple active:scale-95"
                    >
                      Initialize Registry
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function StatCard({ title, value, icon }: { title: string, value: number, icon: React.ReactNode }) {
  return (
    <div className="bg-white border border-[#D5E0E2]/30 p-5 sm:p-8 rounded-[2rem] shadow-sm hover:shadow-apple transition-all">
      <p className="text-[10px] sm:text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3 sm:mb-4">{title}</p>
      <div className="flex items-end justify-between">
        <p className="text-3xl sm:text-4xl font-semibold text-[#1F292B]">{value}</p>
        <div className="text-[#F26D0E] mb-1 [&>svg]:h-5 [&>svg]:w-5 sm:[&>svg]:h-6 sm:[&>svg]:w-6">
          {icon}
        </div>
      </div>
    </div>
  );
}
