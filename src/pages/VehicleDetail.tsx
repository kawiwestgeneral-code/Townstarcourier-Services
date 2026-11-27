import React, { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { 
  Truck, ArrowLeft, Calendar, User, MapPin, Fuel, Wrench, 
  Settings, CheckCircle2, AlertCircle, RefreshCcw, Bell, Milestone
} from 'lucide-react';
import { motion } from 'motion/react';
import { useAuth } from '../AuthContext';

interface VehicleDetails {
  id: string;
  plate_number: string;
  type: string;
  make: string;
  model: string;
  mileage: number;
  status: 'active' | 'maintenance' | 'out_of_service';
  last_maintenance: string;
  next_maintenance_date: string;
  current_driver?: string;
  current_driver_id?: string;
  branch_name?: string;
}

const VehicleDetail: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const { token, user } = useAuth();
  const navigate = useNavigate();
  const [vehicle, setVehicle] = useState<VehicleDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [updatingMileage, setUpdatingMileage] = useState(false);
  const [newMileage, setNewMileage] = useState<number>(0);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    fetchVehicleDetails();
  }, [id]);

  const fetchVehicleDetails = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await fetch(`/api/vehicles/${id}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!res.ok) {
        throw new Error('Could not retrieve vehicle details.');
      }
      const data = await res.json();
      setVehicle(data);
      setNewMileage(data.mileage || 0);
    } catch (err: any) {
      setError(err.message || 'An error occurred while loading the vehicle passport.');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateMileage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vehicle) return;
    try {
      setUpdatingMileage(true);
      const res = await fetch(`/api/admin/vehicles/${vehicle.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          plate_number: vehicle.plate_number,
          type: vehicle.type,
          make: vehicle.make,
          model: vehicle.model,
          mileage: newMileage,
          status: vehicle.status,
          last_maintenance: vehicle.last_maintenance,
          next_maintenance_date: vehicle.next_maintenance_date
        })
      });

      if (res.ok) {
        setSuccessMessage('Mileage updated successfully.');
        setVehicle({ ...vehicle, mileage: newMileage });
        setTimeout(() => setSuccessMessage(null), 3500);
      } else {
        throw new Error('Failed to update mileage.');
      }
    } catch (err: any) {
      alert(err.message || 'Error updating mileage');
    } finally {
      setUpdatingMileage(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-bold text-[#34c759] bg-[#34c759]/10 uppercase tracking-widest border border-[#34c759]/20">
            <CheckCircle2 size={13} /> Active Service
          </span>
        );
      case 'maintenance':
        return (
          <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-bold text-[#ff9500] bg-[#ff9500]/10 uppercase tracking-widest border border-[#ff9500]/20">
            <Wrench size={13} /> Undergoing Maintenance
          </span>
        );
      case 'out_of_service':
        return (
          <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-bold text-[#ff3b30] bg-[#ff3b30]/10 uppercase tracking-widest border border-[#ff3b30]/20">
            <AlertCircle size={13} /> Out Of Service
          </span>
        );
      default:
        return (
          <span className="flex items-center gap-1.5 px-4 py-1.5 rounded-full text-[12px] font-bold text-gray-500 bg-gray-100 uppercase tracking-widest border border-gray-200">
            Unknown
          </span>
        );
    }
  };

  const getVehicleIcon = (type: string) => {
    switch (type) {
      case 'truck': return <Truck size={48} className="text-[#F26D0E]" />;
      case 'bike': return <Fuel size={48} className="text-[#34c759]" />;
      default: return <Settings size={48} className="text-[#5856d6]" />;
    }
  };

  const getBackUrl = () => {
    if (user?.role === 'admin' || user?.role === 'manager' || user?.role === 'branch_manager') {
      return '/admin/fleet';
    }
    return '/driver';
  };

  if (loading) return (
    <div className="min-h-screen bg-[#EEF4F5] flex items-center justify-center">
      <div className="text-center space-y-4">
        <div className="w-12 h-12 border-4 border-[#F26D0E] border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-[13px] font-bold text-[#5A6B6E] uppercase tracking-widest">Loading Digital Passport...</p>
      </div>
    </div>
  );

  if (error || !vehicle) return (
    <div className="min-h-screen bg-[#EEF4F5] flex items-center justify-center px-6">
      <div className="max-w-md w-full bg-white p-10 rounded-[2.5rem] shadow-apple text-center border border-[#D5E0E2]/20">
        <div className="p-4 bg-[#ff3b30]/15 w-16 h-16 rounded-3xl flex items-center justify-center text-[#ff3b30] mx-auto mb-6">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-[#1F292B] mb-2">Access Restriced</h2>
        <p className="text-[#5A6B6E] text-[15px] leading-relaxed mb-8">{error || 'This vehicle passport could not be found or verified.'}</p>
        <Link 
          to={getBackUrl()}
          className="inline-block w-full bg-[#0B3033] text-white py-4 rounded-full font-bold text-[14px] shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all"
        >
          Return to Dashboard
        </Link>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#EEF4F5] py-6 sm:py-12 px-4 sm:px-6 lg:px-12">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
        
        {/* Navigation back and header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link 
            to={getBackUrl()}
            className="flex items-center gap-2 px-5 py-2.5 min-h-[44px] bg-white rounded-full text-sm font-bold text-gray-600 hover:text-[#F26D0E] transition-all shadow-sm border border-gray-100 hover:scale-105"
          >
            <ArrowLeft size={16} /> Dashboard
          </Link>
          <span className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest bg-white px-4 py-2 rounded-full shadow-sm border border-gray-100">
            ID: {vehicle.id.slice(0, 8)}...
          </span>
        </div>

        {/* Digital Passport Header Card */}
        <motion.div 
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 p-6 sm:p-10 shadow-apple flex flex-col md:flex-row gap-6 sm:gap-8 items-start md:items-center justify-between"
        >
          <div className="flex items-center gap-4 sm:gap-6">
            <div className="w-16 h-16 sm:w-20 sm:h-20 bg-[#EEF4F5] rounded-[1.5rem] sm:rounded-[2rem] flex items-center justify-center shadow-inner shrink-0">
              {getVehicleIcon(vehicle.type)}
            </div>
            <div>
              <div className="flex items-center gap-3 mb-1.5 flex-wrap">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1F292B]">{vehicle.plate_number}</h1>
                {getStatusBadge(vehicle.status)}
              </div>
              <p className="text-base sm:text-lg font-semibold text-[#5A6B6E]">
                {vehicle.make ? `${vehicle.make} ${vehicle.model || ''}` : 'Generic Fleet Unit'}
              </p>
            </div>
          </div>
          <div className="text-left md:text-right">
            <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-[0.2em] block mb-1">Current Mileage</span>
            <div className="flex items-baseline gap-1 md:justify-end">
              <span className="text-3xl sm:text-4xl font-black tracking-tight text-[#101010]">{vehicle.mileage.toLocaleString()}</span>
              <span className="text-sm font-bold text-[#5A6B6E] uppercase">KM</span>
            </div>
          </div>
        </motion.div>

        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-[#34c759]/10 border border-[#34c759]/20 text-[#34c759] p-4 rounded-2xl text-[14px] font-bold text-center"
          >
            {successMessage}
          </motion.div>
        )}

        {/* Breakdown details */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          
          {/* Driver details and branch information */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 p-6 sm:p-8 shadow-apple space-y-6"
          >
            <h3 className="text-lg font-bold text-[#1F292B] border-b border-gray-100 pb-4">Assignment & Location</h3>
            
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#F26D0E]/5 text-[#F26D0E] flex items-center justify-center">
                <User size={20} />
              </div>
              <div>
                <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest block mb-0.5">Assigned Specialist</span>
                <p className="text-[15px] font-bold text-[#1F292B]">{vehicle.current_driver || 'No Active Assignment'}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#543b30]/5 text-[#543b30] flex items-center justify-center">
                <MapPin size={20} />
              </div>
              <div>
                <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest block mb-0.5">Assigned Hub / Branch</span>
                <p className="text-[15px] font-bold text-[#1F292B]">{vehicle.branch_name || 'Global Logistics Grid'}</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-2xl bg-[#5856d6]/5 text-[#5856d6] flex items-center justify-center">
                <Fuel size={20} />
              </div>
              <div>
                <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest block mb-0.5">Vehicle Type Classification</span>
                <p className="text-[15px] font-bold text-[#1F292B] capitalize">{vehicle.type.replace('_', ' ')}</p>
              </div>
            </div>
          </motion.div>

          {/* Maintenance schedules */}
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 p-6 sm:p-8 shadow-apple space-y-6"
          >
            <h3 className="text-lg font-bold text-[#1F292B] border-b border-gray-100 pb-4">Servicing Schedule</h3>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-gray-50 text-gray-500 flex items-center justify-center shrink-0">
                  <Calendar size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest block">Last Maintenance Done</span>
                  <p className="text-[14px] font-bold text-[#1F292B]">
                    {vehicle.last_maintenance ? new Date(vehicle.last_maintenance).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-4">
                <div className="w-11 h-11 rounded-2xl bg-[#ff9500]/5 text-[#ff9500] flex items-center justify-center shrink-0">
                  <Calendar size={18} />
                </div>
                <div>
                  <span className="text-[10px] font-black text-[#5A6B6E] uppercase tracking-widest block">Next Scheduled Service</span>
                  <p className={`text-[14px] font-bold ${new Date(vehicle.next_maintenance_date) < new Date() ? 'text-[#ff3b30]' : 'text-[#1F292B]'}`}>
                    {vehicle.next_maintenance_date ? new Date(vehicle.next_maintenance_date).toLocaleDateString() : 'N/A'}
                  </p>
                </div>
              </div>
              {vehicle.next_maintenance_date && new Date(vehicle.next_maintenance_date) < new Date() && (
                <span className="px-3 py-1 rounded-full bg-[#ff3b30]/10 text-[#ff3b30] text-[10px] font-black uppercase tracking-widest">
                  Overdue
                </span>
              )}
            </div>

            <div className="p-4 bg-[#EEF4F5]/60 rounded-2xl text-[12px] font-semibold text-[#5A6B6E]/90 leading-relaxed">
              * Maintenance tasks should occur every 8,000 KM of active use or 6 calendar months to maintain your official active rating.
            </div>
          </motion.div>
        </div>

        {/* Quick actions or simple driver updating tool */}
        {user?.role === 'driver' && (
          <motion.div 
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 p-6 sm:p-8 shadow-apple"
          >
            <div className="flex items-center gap-3 mb-6">
              <Milestone className="text-[#F26D0E]" size={22} />
              <h3 className="text-xl font-bold tracking-tight text-[#1F292B]">Driver Quick Update</h3>
            </div>
            
            <form onSubmit={handleUpdateMileage} className="space-y-6">
              <div className="space-y-2">
                <label className="text-[11px] font-black text-[#5A6B6E] uppercase tracking-widest pl-1">
                  Log Current Odometer / Mileage Reading (KM)
                </label>
                <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                  <input 
                    required
                    type="number" 
                    min={vehicle.mileage}
                    value={newMileage}
                    onChange={e => setNewMileage(parseInt(e.target.value) || 0)}
                    className="flex-grow bg-[#EEF4F5] border border-[#D5E0E2]/35 rounded-2xl py-4 px-6 font-bold text-[#1F292B] focus:outline-none focus:ring-2 focus:ring-[#F26D0E]"
                  />
                  <button 
                    type="submit"
                    disabled={updatingMileage || newMileage <= vehicle.mileage}
                    className="w-full sm:w-auto px-8 py-4 min-h-[48px] bg-[#0B3033] hover:bg-[#333] text-white rounded-2xl text-[14px] font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {updatingMileage ? 'Saving...' : 'Sync Odometer'}
                  </button>
                </div>
                {newMileage < vehicle.mileage && (
                  <p className="text-[11px] text-[#ff3b30] font-bold pl-1 uppercase tracking-widest mt-1">
                    Value cannot be lower than the current mileage ({vehicle.mileage.toLocaleString()} KM)
                  </p>
                )}
              </div>
            </form>
          </motion.div>
        )}

      </div>
    </div>
  );
};

export default VehicleDetail;
