import React, { useState, useEffect } from 'react';
import { 
  Truck, Settings, Calendar, PenTool, AlertCircle, CheckCircle2, 
  ChevronRight, Plus, Search, Filter, Fuel, Timer, MapPin, User,
  MoreVertical, Trash2, Edit3, Wrench, LayoutDashboard, ArrowLeft, QrCode, Download, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useAuth } from '../AuthContext';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

interface Vehicle {
  id: string;
  plate_number: string;
  type: string;
  make: string;
  model: string;
  mileage: number;
  status: 'active' | 'maintenance' | 'out_of_service';
  last_maintenance: string;
  next_maintenance_date: string;
  driver_name?: string;
  driver_id?: string;
  branch_name?: string;
}

interface Driver {
  id: string;
  name: string;
}

const FleetManagement: React.FC = () => {
  const { token, user } = useAuth();
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [drivers, setDrivers] = useState<Driver[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [currentVehicle, setCurrentVehicle] = useState<Vehicle | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [selectedQrVehicle, setSelectedQrVehicle] = useState<Vehicle | null>(null);

  const downloadQR = (plateNumber: string) => {
    const svg = document.getElementById(`qr-code-${plateNumber}`);
    if (!svg) return;
    const svgString = new XMLSerializer().serializeToString(svg);
    const svgBlob = new Blob([svgString], { type: "image/svg+xml;charset=utf-8" });
    const svgUrl = URL.createObjectURL(svgBlob);
    const downloadLink = document.createElement("a");
    downloadLink.href = svgUrl;
    downloadLink.download = `QR_Passport_${plateNumber}.svg`;
    document.body.appendChild(downloadLink);
    downloadLink.click();
    document.body.removeChild(downloadLink);
    URL.revokeObjectURL(svgUrl);
  };

  const [formData, setFormData] = useState({
    plate_number: '',
    type: 'van',
    make: '',
    model: '',
    mileage: 0,
    status: 'active',
    last_maintenance: '',
    next_maintenance_date: ''
  });

  const [assignData, setAssignData] = useState({
    vehicleId: '',
    driverId: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [vRes, dRes] = await Promise.all([
        fetch('/api/admin/vehicles', {
          headers: { 'Authorization': `Bearer ${token}` }
        }),
        fetch('/api/admin/drivers/unassigned', {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ]);

      if (vRes.ok) setVehicles(await vRes.json());
      if (dRes.ok) setDrivers(await dRes.json());
    } catch (err) {
      console.error('Error fetching fleet data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = currentVehicle ? `/api/admin/vehicles/${currentVehicle.id}` : '/api/admin/vehicles';
      const method = currentVehicle ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(formData)
      });

      if (res.ok) {
        setShowModal(false);
        fetchData();
        resetForm();
      }
    } catch (err) {
      console.error('Error saving vehicle:', err);
    }
  };

  const handleAssign = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await fetch(`/api/admin/vehicles/${assignData.vehicleId}/assign`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ driver_id: assignData.driverId })
      });

      if (res.ok) {
        setShowAssignModal(false);
        fetchData();
      }
    } catch (err) {
      console.error('Error assigning driver:', err);
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to decommission this vehicle?')) return;
    try {
      const res = await fetch(`/api/admin/vehicles/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) fetchData();
    } catch (err) {
      console.error('Error deleting vehicle:', err);
    }
  };

  const resetForm = () => {
    setCurrentVehicle(null);
    setFormData({
      plate_number: '',
      type: 'van',
      make: '',
      model: '',
      mileage: 0,
      status: 'active',
      last_maintenance: '',
      next_maintenance_date: ''
    });
  };

  const filteredVehicles = vehicles.filter(v => {
    const matchesSearch = v.plate_number.toLowerCase().includes(searchQuery.toLowerCase()) || 
                          v.make?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                          v.model?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = filterStatus === 'all' || v.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-[#34c759] bg-[#34c759]/10';
      case 'maintenance': return 'text-[#ff9500] bg-[#ff9500]/10';
      case 'out_of_service': return 'text-[#ff3b30] bg-[#ff3b30]/10';
      default: return 'text-[#5A6B6E] bg-[#5A6B6E]/10';
    }
  };

  const stats = {
    total: vehicles.length,
    active: vehicles.filter(v => v.status === 'active').length,
    maintenance: vehicles.filter(v => v.status === 'maintenance').length,
    unassigned: vehicles.filter(v => !v.driver_name).length
  };

  if (loading) return (
    <div className="min-h-screen bg-[#EEF4F5] flex items-center justify-center">
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 border-[#F26D0E] border-t-transparent rounded-full animate-spin" />
        <p className="text-[13px] font-bold text-[#5A6B6E] uppercase tracking-widest">Scanning Fleet...</p>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#EEF4F5] py-6 sm:py-12 px-4 sm:px-6 lg:px-12">
      <div className="max-w-7xl mx-auto space-y-8 sm:space-y-12">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-5 sm:gap-6 text-[#1F292B]">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <Link 
                to={user?.role === 'admin' ? '/admin' : user?.role === 'manager' ? '/manager' : '/branch-manager'}
                className="p-2.5 min-w-[42px] min-h-[42px] flex items-center justify-center bg-white rounded-full text-gray-500 hover:text-[#F26D0E] transition-all shadow-sm border border-gray-100 hover:scale-110 active:scale-90 shrink-0"
              >
                <ArrowLeft size={20} />
              </Link>
              <Truck size={28} className="text-[#F26D0E] sm:w-8 sm:h-8 shrink-0" />
              <h1 className="text-2xl sm:text-[34px] font-bold tracking-tight">Fleet Command</h1>
            </div>
            <p className="text-[15px] sm:text-[17px] font-medium text-[#5A6B6E] ml-0 sm:ml-14">Operational management of the Platinum Transit Grid</p>
          </div>
          
          <div className="flex items-center gap-4 w-full md:w-auto">
            <button 
              onClick={() => { resetForm(); setShowModal(true); }}
              className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#0B3033] text-white px-6 py-3.5 min-h-[48px] rounded-full text-[14px] font-bold shadow-xl hover:scale-[1.02] active:scale-[0.98] transition-all"
            >
              <Plus size={18} />
              Register Vehicle
            </button>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
          {[
            { label: 'Total Units', value: stats.total, icon: Truck, color: 'text-[#1F292B]' },
            { label: 'Operational', value: stats.active, icon: CheckCircle2, color: 'text-[#34c759]' },
            { label: 'In Service', value: stats.maintenance, icon: Wrench, color: 'text-[#ff9500]' },
            { label: 'Unassigned', value: stats.unassigned, icon: User, color: 'text-[#ff3b30]' },
          ].map((stat, i) => (
            <motion.div 
              key={i}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-5 sm:p-8 rounded-[2rem] shadow-apple border border-[#D5E0E2]/20"
            >
              <div className="flex justify-between items-start mb-3 sm:mb-4">
                <div className={`p-3 rounded-2xl ${stat.color} bg-current/5`}>
                  <stat.icon size={20} />
                </div>
              </div>
              <p className="text-[11px] sm:text-[13px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{stat.label}</p>
              <h3 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F292B]">{stat.value}</h3>
            </motion.div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white/50 backdrop-blur-md p-3.5 sm:p-4 rounded-[2rem] border border-[#D5E0E2]/20 flex flex-col md:flex-row gap-3 sm:gap-4">
          <div className="relative flex-grow">
            <Search className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2 text-[#5A6B6E]" size={18} />
            <input 
              type="text" 
              placeholder="Search by Plate, Make or Model..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border border-[#D5E0E2]/30 rounded-full py-3.5 sm:py-4 pl-12 sm:pl-14 pr-6 text-[15px] focus:outline-none focus:ring-2 focus:ring-[#F26D0E] transition-all"
            />
          </div>
          <div className="flex items-center gap-3 sm:gap-4">
            <Filter size={18} className="text-[#5A6B6E] ml-2 shrink-0" />
            <select 
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value)}
              className="w-full md:w-auto bg-white border border-[#D5E0E2]/30 rounded-full px-5 sm:px-6 py-3.5 sm:py-4 text-[14px] font-bold focus:outline-none cursor-pointer"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="maintenance">Maintenance</option>
              <option value="out_of_service">Out of Service</option>
            </select>
          </div>
        </div>

        {/* Vehicles Table/Grid */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] border-collapse">
              <thead>
                <tr className="bg-[#EEF4F5]/50 border-b border-[#D5E0E2]/20">
                  <th className="px-6 sm:px-8 py-4 sm:py-5 text-left text-[11px] font-black text-[#5A6B6E] uppercase tracking-[0.2em]">Vehicle Unit</th>
                  <th className="px-6 sm:px-8 py-4 sm:py-5 text-left text-[11px] font-black text-[#5A6B6E] uppercase tracking-[0.2em]">Operational Status</th>
                  <th className="px-6 sm:px-8 py-4 sm:py-5 text-left text-[11px] font-black text-[#5A6B6E] uppercase tracking-[0.2em]">Assignment</th>
                  <th className="px-6 sm:px-8 py-4 sm:py-5 text-left text-[11px] font-black text-[#5A6B6E] uppercase tracking-[0.2em]">Usage & Maintenance</th>
                  <th className="px-6 sm:px-8 py-4 sm:py-5 text-right text-[11px] font-black text-[#5A6B6E] uppercase tracking-[0.2em]">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5E0E2]/10">
                {filteredVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-[#EEF4F5]/30 transition-colors group">
                    <td className="px-6 sm:px-8 py-5 sm:py-6">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-2xl bg-[#EEF4F5] flex items-center justify-center text-[#F26D0E] shrink-0">
                           {v.type === 'truck' ? <Truck size={24} /> : v.type === 'bike' ? <Fuel size={24} /> : <Settings size={24} />}
                        </div>
                        <div>
                          <p className="text-[15px] font-bold text-[#1F292B] tracking-tight">{v.plate_number}</p>
                          <p className="text-[12px] font-medium text-[#5A6B6E]">{v.make} {v.model}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 sm:px-8 py-5 sm:py-6">
                      <span className={`px-4 py-1.5 rounded-full text-[11px] font-black uppercase tracking-widest whitespace-nowrap ${getStatusColor(v.status)}`}>
                        {v.status.replace('_', ' ')}
                      </span>
                    </td>
                    <td className="px-6 sm:px-8 py-5 sm:py-6">
                      {v.driver_name ? (
                        <div className="flex flex-col gap-1">
                          <div className="flex items-center gap-2">
                             <User size={14} className="text-[#F26D0E]" />
                             <span className="text-[14px] font-bold text-[#1F292B]">{v.driver_name}</span>
                          </div>
                          <span className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-tighter flex items-center gap-1">
                            <MapPin size={10} /> {v.branch_name || 'Global Grid'}
                          </span>
                        </div>
                      ) : (
                        <button 
                          onClick={() => { setAssignData({ vehicleId: v.id, driverId: '' }); setShowAssignModal(true); }}
                          className="text-[12px] font-bold text-[#F26D0E] hover:underline flex items-center gap-1 py-1.5"
                        >
                          <Plus size={14} /> Assign Driver
                        </button>
                      )}
                    </td>
                    <td className="px-6 sm:px-8 py-5 sm:py-6 text-[#1F292B]">
                       <div className="flex items-center gap-6">
                          <div className="flex flex-col gap-1">
                             <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Mileage</span>
                             <span className="text-[13px] font-bold">{v.mileage.toLocaleString()} KM</span>
                          </div>
                          <div className="h-8 w-px bg-[#D5E0E2]/30" />
                          <div className="flex flex-col gap-1">
                             <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Next Service</span>
                             <span className={`text-[13px] font-bold ${new Date(v.next_maintenance_date) < new Date() ? 'text-[#ff3b30]' : ''}`}>
                               {v.next_maintenance_date ? new Date(v.next_maintenance_date).toLocaleDateString() : 'N/A'}
                             </span>
                          </div>
                       </div>
                    </td>
                    <td className="px-6 sm:px-8 py-5 sm:py-6 text-right">
                       <div className="flex justify-end gap-2 sm:gap-3 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                          <button 
                             onClick={() => setSelectedQrVehicle(v)}
                             className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#5A6B6E] hover:text-[#5856d6] hover:bg-[#5856d6]/10 rounded-full transition-all"
                             title="Digital QR Passport"
                          >
                             <QrCode size={18} />
                          </button>
                          <button 
                             onClick={() => {
                               setCurrentVehicle(v);
                               setFormData({
                                 plate_number: v.plate_number,
                                 type: v.type,
                                 make: v.make || '',
                                 model: v.model || '',
                                 mileage: v.mileage,
                                 status: v.status,
                                 last_maintenance: v.last_maintenance?.split('T')[0] || '',
                                 next_maintenance_date: v.next_maintenance_date?.split('T')[0] || ''
                               });
                               setShowModal(true);
                             }}
                             className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#5A6B6E] hover:text-[#F26D0E] hover:bg-[#F26D0E]/10 rounded-full transition-all"
                             aria-label="Edit vehicle"
                          >
                             <Edit3 size={18} />
                          </button>
                          <button 
                             onClick={() => handleDelete(v.id)}
                             className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center text-[#5A6B6E] hover:text-[#ff3b30] hover:bg-[#ff3b30]/10 rounded-full transition-all"
                             aria-label="Delete vehicle"
                          >
                             <Trash2 size={18} />
                          </button>
                       </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Vehicle Form Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0B3033]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
            onClick={() => setShowModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2rem] sm:rounded-[2.5rem] w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <form onSubmit={handleSubmit}>
                <div className="p-5 sm:p-8 md:p-10 border-b border-[#D5E0E2]/30 bg-[#EEF4F5]/50">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F292B]">
                    {currentVehicle ? 'Update Vehicle' : 'Register New Unit'}
                  </h2>
                </div>
                
                <div className="p-5 sm:p-8 md:p-10 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-8">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Plate Number</label>
                    <input 
                      required
                      type="text" 
                      value={formData.plate_number}
                      onChange={e => setFormData({...formData, plate_number: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Vehicle Type</label>
                    <select 
                      value={formData.type}
                      onChange={e => setFormData({...formData, type: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    >
                      <option value="van">Delivery Van</option>
                      <option value="truck">Heavy Truck</option>
                      <option value="bike">Logistics Bike</option>
                      <option value="car">Small Courier Car</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Make / Manufacturer</label>
                    <input 
                      type="text" 
                      value={formData.make}
                      onChange={e => setFormData({...formData, make: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Model Name</label>
                    <input 
                      type="text" 
                      value={formData.model}
                      onChange={e => setFormData({...formData, model: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Current Mileage (KM)</label>
                    <input 
                      type="number" 
                      value={formData.mileage}
                      onChange={e => setFormData({...formData, mileage: parseInt(e.target.value)})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Status</label>
                    <select 
                      value={formData.status}
                      onChange={e => setFormData({...formData, status: e.target.value as any})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                    >
                      <option value="active">Active Service</option>
                      <option value="maintenance">Maintenance</option>
                      <option value="out_of_service">Out of Service</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Last Maintenance</label>
                    <input 
                      type="date" 
                      value={formData.last_maintenance}
                      onChange={e => setFormData({...formData, last_maintenance: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none"
                    />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Next Maintenance Due</label>
                    <input 
                      type="date" 
                      value={formData.next_maintenance_date}
                      onChange={e => setFormData({...formData, next_maintenance_date: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-3.5 sm:py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none"
                    />
                  </div>
                </div>

                <div className="p-5 sm:p-8 md:p-10 bg-[#EEF4F5] flex flex-col-reverse sm:flex-row justify-end gap-3 sm:gap-4">
                  <button 
                    type="button"
                    onClick={() => setShowModal(false)}
                    className="w-full sm:w-auto px-8 py-3.5 min-h-[44px] rounded-full text-[14px] font-bold text-[#1F292B] hover:bg-[#D5E0E2]/30 transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="w-full sm:w-auto px-10 py-3.5 min-h-[44px] rounded-full bg-[#F26D0E] text-white text-[14px] font-bold shadow-lg shadow-[#F26D0E]/20 hover:scale-[1.02] active:scale-[0.98] transition-all"
                  >
                    {currentVehicle ? 'Update Unit Records' : 'Initialize Vehicle'}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assignment Modal */}
      <AnimatePresence>
        {showAssignModal && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0B3033]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
            onClick={() => setShowAssignModal(false)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2rem] sm:rounded-[2.5rem] w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl"
              onClick={e => e.stopPropagation()}
            >
              <form onSubmit={handleAssign}>
                <div className="p-6 sm:p-10 border-b border-[#D5E0E2]/30">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F292B]">Assign Specialist</h2>
                  <p className="text-[#5A6B6E] text-[14px] font-medium mt-1">Select a driver for this unit from the unassigned roster.</p>
                </div>
                
                <div className="p-6 sm:p-10 space-y-6">
                  <div className="space-y-2">
                    <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">Available Drivers</label>
                    <select 
                      required
                      value={assignData.driverId}
                      onChange={e => setAssignData({...assignData, driverId: e.target.value})}
                      className="w-full bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-2xl py-4 px-5 sm:px-6 font-bold text-[#1F292B] focus:outline-none"
                    >
                      <option value="">Select a Driver...</option>
                      {drivers.map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="p-6 sm:p-10 bg-[#EEF4F5] flex flex-col gap-3">
                  <button 
                    type="submit"
                    className="w-full py-4 min-h-[48px] rounded-full bg-[#0B3033] text-white text-[15px] font-bold shadow-xl active:scale-[0.98] transition-all"
                  >
                    Confirm Assignment
                  </button>
                  <button 
                    type="button"
                    onClick={() => setShowAssignModal(false)}
                    className="w-full py-3 min-h-[44px] text-[14px] font-bold text-[#5A6B6E] hover:text-[#1F292B] transition-all"
                  >
                    Dismiss
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Digital QR Passport Modal */}
      <AnimatePresence>
        {selectedQrVehicle && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-[#0B3033]/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 sm:p-6"
            onClick={() => setSelectedQrVehicle(null)}
          >
            <motion.div 
              initial={{ scale: 0.9, y: 20 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 20 }}
              className="bg-white rounded-[2rem] sm:rounded-[2.5rem] w-full max-w-md max-h-[90vh] overflow-y-auto shadow-2xl border border-[#D5E0E2]/20"
              onClick={e => e.stopPropagation()}
            >
              <div className="p-5 sm:p-8 border-b border-[#D5E0E2]/20 bg-[#EEF4F5]/50 flex justify-between items-center">
                <div>
                  <h2 className="text-xl font-bold tracking-tight text-[#1F292B]">Digital QR Passport</h2>
                  <p className="text-[#5A6B6E] text-[12px] font-medium mt-0.5">Scannable vehicle unit identity pass</p>
                </div>
                <button 
                  onClick={() => setSelectedQrVehicle(null)}
                  className="p-2.5 min-w-[40px] min-h-[40px] flex items-center justify-center hover:bg-black/5 rounded-full text-slate-400 hover:text-slate-800 transition-colors"
                >
                  <ArrowLeft size={18} className="rotate-90 md:rotate-0" />
                </button>
              </div>

              <div className="p-5 sm:p-8 flex flex-col items-center text-center space-y-5 sm:space-y-6">
                
                {/* QR Container code frame */}
                <div className="p-4 sm:p-6 bg-[#EEF4F5] rounded-[2rem] border border-[#D5E0E2]/30 shadow-inner inline-flex items-center justify-center">
                  <QRCodeSVG 
                    id={`qr-code-${selectedQrVehicle.plate_number}`}
                    value={`${window.location.origin}/vehicle/${selectedQrVehicle.id}`}
                    size={180}
                    level={"H"}
                    includeMargin={true}
                  />
                </div>

                {/* Target URL Info */}
                <div className="space-y-1 w-full">
                  <span className="text-[10px] font-black tracking-[0.15em] text-[#5A6B6E] uppercase block">Scannable Live URL</span>
                  <p className="font-mono text-[11px] bg-[#EEF4F5] py-2 px-4 rounded-xl text-[#F26D0E] overflow-hidden truncate max-w-full border border-gray-100">
                    {window.location.origin}/vehicle/{selectedQrVehicle.id}
                  </p>
                </div>

                {/* Vehicle specifications card */}
                <div className="w-full bg-[#EEF4F5]/80 rounded-[1.5rem] border border-[#D5E0E2]/15 p-4 sm:p-5 text-left grid grid-cols-2 gap-4">
                  <div>
                    <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-wider block">Plate ID</span>
                    <span className="text-[14px] font-bold text-[#1F292B] tracking-tight">{selectedQrVehicle.plate_number}</span>
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-wider block">Odometer</span>
                    <span className="text-[14px] font-bold text-[#1F292B]">{selectedQrVehicle.mileage.toLocaleString()} KM</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-wider block">Model / Manufacturer</span>
                    <span className="text-[13px] font-semibold text-[#1F292B]">
                      {selectedQrVehicle.make ? `${selectedQrVehicle.make} ${selectedQrVehicle.model}` : 'Platinum Grid Specialist'}
                    </span>
                  </div>
                </div>

                {/* Info Text */}
                <p className="text-[12px] font-medium text-[#5A6B6E] leading-relaxed max-w-sm">
                  Drivers card is updated in real-time. Scan this code with any smartphone to quickly access current maintenance grids, submit updates, or request support channels instantly.
                </p>
              </div>

              {/* Action buttons */}
              <div className="p-5 sm:p-8 bg-[#EEF4F5] flex flex-col gap-3">
                <button 
                  onClick={() => downloadQR(selectedQrVehicle.plate_number)}
                  className="w-full py-4 min-h-[48px] rounded-full bg-[#0B3033] hover:bg-[#333] text-white text-[14px] font-bold shadow-xl flex items-center justify-center gap-2 transition-all"
                >
                  <Download size={16} />
                  Download Scalable QR Code
                </button>
                <Link 
                  to={`/vehicle/${selectedQrVehicle.id}`}
                  onClick={() => setSelectedQrVehicle(null)}
                  className="w-full py-3.5 min-h-[44px] rounded-full bg-white hover:bg-gray-50 text-[#F26D0E] border border-[#F26D0E]/20 text-[14px] font-bold shadow-sm flex items-center justify-center gap-2 transition-all text-center"
                >
                  <ExternalLink size={15} />
                  View Live Passport Page
                </Link>
                <button 
                  onClick={() => setSelectedQrVehicle(null)}
                  className="w-full py-2.5 min-h-[44px] text-[13px] font-semibold text-gray-500 hover:text-[#1F292B] transition-all"
                >
                  Dismiss Scan View
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default FleetManagement;
