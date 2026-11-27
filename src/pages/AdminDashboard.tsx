import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../AuthContext';
import { Plus, Package, MapPin, User, Weight, Loader2, List, Shield, ArrowRight, RefreshCcw, Search, ChevronDown, ChevronUp, History, Info, Trash2, AlertTriangle, X, CheckCircle, Clock, Truck, FileText, Banknote, ArrowUpDown, Download, DollarSign, Phone, TrendingUp, Pencil, Activity } from 'lucide-react';
import { format, subDays, startOfDay, isWithinInterval } from 'date-fns';
import { Shipment, TrackingUpdate, PricingEntry } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import ShipmentReceipt from '../components/ShipmentReceipt';
import KpiSummary, { FleetVehicleSummary, SystemNotification } from '../components/KpiSummary';
import { 
  AreaChart, 
  Area, 
  BarChart,
  Bar,
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { ZAMBIAN_DATA } from '../constants';

export default function AdminDashboard() {
  const { user, token, logout } = useAuth();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'shipments' | 'pricing' | 'users' | 'branches' | 'fleet'>('shipments');
  const [shipments, setShipments] = useState<Shipment[]>([]);
  const [pricing, setPricing] = useState<PricingEntry[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [vehicles, setVehicles] = useState<FleetVehicleSummary[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [isCreating, setIsCreating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [originFilter, setOriginFilter] = useState<string>('all');
  const [destinationFilter, setDestinationFilter] = useState<string>('all');
  const [driverFilter, setDriverFilter] = useState<string>('all');
  const [branchFilter, setBranchFilter] = useState<string>('all');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [weightFilter, setWeightFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'created_at' | 'destination' | 'status'>('created_at');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [statusLoading, setStatusLoading] = useState<string | null>(null);
  const [assigningDriverId, setAssigningDriverId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [shipmentUpdates, setShipmentUpdates] = useState<TrackingUpdate[]>([]);
  const [loadingUpdates, setLoadingUpdates] = useState(false);
  const [editingPrice, setEditingPrice] = useState<PricingEntry | null>(null);
  const [pricingSearchQuery, setPricingSearchQuery] = useState('');
  const [pricingProvinceFilter, setPricingProvinceFilter] = useState<string>('all');
  const [pricingSortBy, setPricingSortBy] = useState<'town' | 'province' | 'small_price'>('town');
  const [pricingSortOrder, setPricingSortOrder] = useState<'asc' | 'desc'>('asc');
  const [branches, setBranches] = useState<any[]>([]);
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);
  const [editingBranch, setEditingBranch] = useState<any | null>(null);
  const [newBranch, setNewBranch] = useState({ name: '', location: '', manager_id: '', province: '' });
  const [selectedBranchId, setSelectedBranchId] = useState<string | null>(null);
  const [branchStats, setBranchStats] = useState<any>(null);
  const [loadingBranchStats, setLoadingBranchStats] = useState(false);
  const [priceUpdating, setPriceUpdating] = useState(false);
  const [isCreatingPricing, setIsCreatingPricing] = useState(false);
  const [isCreatingStaff, setIsCreatingStaff] = useState(false);
  const [newStaff, setNewStaff] = useState({
    name: '',
    email: '',
    password: 'password123',
    role: 'driver' as 'driver' | 'admin' | 'manager' | 'branch_manager',
    branch_id: ''
  });
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [usersSearchQuery, setUsersSearchQuery] = useState('');
  
  const [newPricing, setNewPricing] = useState({
    province: '',
    town: '',
    small_price: 0,
    medium_price: 0,
    large_price: 0,
    fragile_extra: 0,
    estimated_days: ''
  });
  
  const [createdShipment, setCreatedShipment] = useState<Shipment | null>(null);
  const [showReceipt, setShowReceipt] = useState<Shipment | null>(null);
  
  const [newUpdate, setNewUpdate] = useState({
    status: 'in_transit' as TrackingUpdate['status'],
    location: '',
    description: ''
  });

  const [newShipment, setNewShipment] = useState({
    sender_name: '',
    receiver_name: '',
    sender_phone: '',
    receiver_phone: '',
    province: '',
    origin: '',
    destination: '',
    weight: 0,
    price: 0,
    delivery_cost: 0,
    parcel_size: 'small' as 'small' | 'medium' | 'large',
    user_id: '',
    product_description: '',
    estimated_delivery: '',
    branch_id: '',
    dispatch_method: 'motorbike' as 'motorbike' | 'car' | 'van' | 'bus',
    dispatch_company_driver: '',
    dispatch_date: ''
  });

  const [originProvince, setOriginProvince] = useState('');
  const [destinationProvince, setDestinationProvince] = useState('');

  // Auto-fill branch_id for managers/branch_managers
  useEffect(() => {
    if (user && (user.role === 'manager' || user.role === 'branch_manager') && user.branch_id) {
      setNewShipment(prev => ({ ...prev, branch_id: user.branch_id }));
    }
  }, [user]);

  // Auto-fill delivery details from pricing
  useEffect(() => {
    if (newShipment.destination && pricing.length > 0) {
      const match = pricing.find(p => p.town.toLowerCase() === newShipment.destination.toLowerCase());
      if (match) {
        setNewShipment(prev => {
          // Only update if destination or size actually changed from last check
          const newPrice = prev.parcel_size === 'small' ? match.small_price : (prev.parcel_size === 'medium' ? match.medium_price : match.large_price);
          
          // Avoid updating if values are already correct to prevent potential loops or UI jumping
          if (prev.province === match.province && 
              prev.estimated_delivery === match.estimated_days && 
              prev.price === newPrice) {
            return prev;
          }

          return {
            ...prev,
            province: match.province,
            estimated_delivery: match.estimated_days,
            price: newPrice
          };
        });
      }
    }
  }, [newShipment.destination, newShipment.parcel_size, pricing]);

  // Auto-select Processing Hub based on Origin Point (Only for Admins)
  useEffect(() => {
    if (user?.role === 'admin' && originProvince && newShipment.origin && branches.length > 0) {
      const matchingBranch = branches.find(b => 
        b.province === originProvince && 
        b.name.toLowerCase() === newShipment.origin.toLowerCase()
      );
      if (matchingBranch) {
        setNewShipment(prev => {
          if (prev.branch_id === matchingBranch.id) return prev;
          return { ...prev, branch_id: matchingBranch.id };
        });
      }
    }
  }, [originProvince, newShipment.origin, branches, user?.role]);

  const fetchUsers = async () => {
    try {
      const res = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) {
        setUsers(data);
      } else {
        console.error('Failed to fetch users:', data.error || data.message || res.statusText);
      }
    } catch (err: any) {
      console.error('Failed to fetch users:', err.message);
    } finally {
      if (activeTab === 'users') setLoading(false);
    }
  };

  const fetchShipments = async () => {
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
      } else {
        console.error('Failed to fetch admin shipments:', data.error || data.message || res.statusText);
      }
    } catch (err: any) {
      console.error('Failed to fetch admin shipments:', err.message);
    } finally {
      if (activeTab === 'shipments') setLoading(false);
    }
  };

  const fetchPricing = async () => {
    try {
      const res = await fetch('/api/pricing');
      const data = await res.json();
      if (res.ok) setPricing(data);
    } catch (err) {
      console.error('Failed to fetch pricing');
    } finally {
      if (activeTab === 'pricing') setLoading(false);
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

  const fetchBranchStats = async (branchId: string) => {
    setLoadingBranchStats(true);
    try {
      const res = await fetch(`/api/admin/branch-stats/${branchId}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      if (res.ok) setBranchStats(data);
    } catch (err) {
      console.error('Failed to fetch branch stats');
    } finally {
      setLoadingBranchStats(false);
    }
  };

  const fetchVehicles = async () => {
    try {
      const res = await fetch('/api/admin/vehicles', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setVehicles(await res.json());
    } catch (err) {
      console.error('Failed to fetch vehicles');
    }
  };

  const fetchNotifications = async () => {
    try {
      const res = await fetch('/api/notifications', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) setNotifications(await res.json());
    } catch (err) {
      console.error('Failed to fetch notifications');
    }
  };

  const handleDismissNotification = async (notificationId: string) => {
    try {
      const res = await fetch(`/api/notifications/${notificationId}/read`, {
        method: 'PATCH',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setNotifications((prev) =>
          prev.map((n) => (n.id === notificationId ? { ...n, read: 1 } : n))
        );
      }
    } catch (err) {
      console.error('Failed to acknowledge notification');
    }
  };

  useEffect(() => {
    if (token) {
      setLoading(true);
      fetchBranches();
      fetchUsers();
      fetchVehicles();
      fetchNotifications();
      if (activeTab === 'shipments') fetchShipments();
      else if (activeTab === 'pricing') fetchPricing();
      else if (activeTab === 'users') setLoading(false);
      else if (activeTab === 'fleet') {
        fetchShipments();
        setLoading(false);
      } else if (activeTab === 'branches') {
        setLoading(false);
      }
    }
  }, [token, activeTab]);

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
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to assign driver');
    } finally {
      setAssigningDriverId(null);
    }
  };

  const handleUpdateStatus = async (userId: string, status: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });
      if (res.ok) {
        setSuccessMessage('User status updated');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchUsers();
      }
    } catch (err) {
      console.error('Failed to update user status');
    }
  };

  const handleUpdateRole = async (userId: string, role: string, branchId?: string) => {
    try {
      const res = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ role, branch_id: branchId })
      });
      if (res.ok) {
        setSuccessMessage('User updated successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchUsers();
      }
    } catch (err) {
      console.error('Failed to update role');
    }
  };

  const handleCreateStaff = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingStaff(true);
    try {
      const res = await fetch('/api/admin/staff', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newStaff),
      });
      if (res.ok) {
        setSuccessMessage('Staff member added successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
        setNewStaff({
          name: '',
          email: '',
          password: 'password123',
          role: 'driver',
          branch_id: ''
        });
        fetchUsers();
      }
    } catch (err) {
      console.error('Failed to create staff member');
    } finally {
      setIsCreatingStaff(false);
    }
  };

  const handleCreateBranch = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingBranch(true);
    try {
      const url = editingBranch ? `/api/admin/branches/${editingBranch.id}` : '/api/admin/branches';
      const method = editingBranch ? 'PUT' : 'POST';
      
      const res = await fetch(url, {
        method,
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newBranch)
      });
      if (res.ok) {
        setNewBranch({ name: '', location: '', manager_id: '', province: '' });
        setEditingBranch(null);
        setSuccessMessage(editingBranch ? 'Branch updated successfully' : 'Branch registered successfully');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchBranches();
      }
    } catch (err) {
      console.error('Failed to save branch');
    } finally {
      setIsCreatingBranch(false);
    }
  };

  const handleDeleteBranch = async (id: string) => {
    if (!confirm('Are you sure you want to delete this hub? All staff associations will be removed.')) return;
    try {
      const res = await fetch(`/api/admin/branches/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setSuccessMessage('Hub removed from network');
        setTimeout(() => setSuccessMessage(null), 3000);
        fetchBranches();
        if (selectedBranchId === id) setSelectedBranchId(null);
      }
    } catch (err) {
      console.error('Failed to delete branch');
    }
  };

  const handleUpdatePrice = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPrice) return;
    setPriceUpdating(true);
    try {
      const res = await fetch(`/api/admin/pricing/${editingPrice.id}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(editingPrice)
      });
      if (res.ok) {
        setEditingPrice(null);
        fetchPricing();
      }
    } catch (err) {
      console.error('Failed to update price');
    } finally {
      setPriceUpdating(false);
    }
  };

  const handleCreatePricing = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreatingPricing(true);
    try {
      const res = await fetch('/api/admin/pricing', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newPricing),
      });
      if (res.ok) {
        setNewPricing({
          province: '',
          town: '',
          small_price: 0,
          medium_price: 0,
          large_price: 0,
          fragile_extra: 0,
          estimated_days: ''
        });
        fetchPricing();
      }
    } catch (err) {
      console.error('Failed to create pricing entry');
    } finally {
      setIsCreatingPricing(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await fetch('/api/admin/shipments', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify(newShipment),
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedShipment({
          ...newShipment,
          tracking_number: data.tracking_number,
          id: data.id,
          status: 'pending',
          created_at: new Date().toISOString()
        } as Shipment);
        setNewShipment({ 
          sender_name: '', 
          receiver_name: '', 
          sender_phone: '', 
          receiver_phone: '', 
          province: '',
          origin: '', 
          destination: '', 
          weight: 0, 
          price: 0, 
          delivery_cost: 0,
          parcel_size: 'small',
          user_id: '',
          product_description: '',
          estimated_delivery: '',
          branch_id: (user?.role === 'manager' || user?.role === 'branch_manager') ? (user.branch_id || '') : '',
          dispatch_method: 'motorbike',
          dispatch_company_driver: '',
          dispatch_date: ''
        });
        setOriginProvince('');
        setDestinationProvince('');
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to create shipment');
    } finally {
      setIsCreating(false);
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
      // Find the tracking number for this shipment ID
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

  const handleDelete = async (id: string) => {
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/shipments/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setConfirmDeleteId(null);
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to delete shipment');
    } finally {
      setDeletingId(null);
    }
  };

  const quickUpdateStatus = async (shipmentId: string, status: string) => {
    setStatusLoading(`quick-${shipmentId}`);
    try {
      const shipment = shipments.find(s => s.id === shipmentId);
      const res = await fetch(`/api/admin/shipments/${shipmentId}/updates`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ 
          status, 
          location: shipment?.destination || 'Final Destination', 
          description: 'Package has been successfully delivered and signed for.' 
        }),
      });
      if (res.ok) {
        fetchShipments();
      }
    } catch (err) {
      console.error('Failed to update status');
    } finally {
      setStatusLoading(null);
    }
  };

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

  const filteredShipments = shipments
    .filter(s => {
      const matchesSearch = 
        s.tracking_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.sender_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.receiver_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.origin.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.destination.toLowerCase().includes(searchQuery.toLowerCase());
      
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'active'
          ? ['picked_up', 'in_transit', 'out_for_delivery', 'delivering'].includes(s.status)
          : s.status === statusFilter);
      const matchesOrigin = originFilter === 'all' || s.origin === originFilter;
      const matchesDestination = destinationFilter === 'all' || s.destination === destinationFilter;

      let matchesDate = true;
      if (startDate || endDate) {
        const shipmentDate = new Date(s.created_at);
        if (startDate && shipmentDate < new Date(startDate)) matchesDate = false;
        if (endDate) {
          const endDateTime = new Date(endDate);
          endDateTime.setHours(23, 59, 59, 999);
          if (shipmentDate > endDateTime) matchesDate = false;
        }
      }

      let matchesDriver = true;
      if (driverFilter !== 'all') {
        if (driverFilter === 'unassigned') {
          matchesDriver = !s.driver_id;
        } else {
          matchesDriver = s.driver_id === driverFilter;
        }
      }
      
      let matchesBranch = true;
      if (branchFilter !== 'all') {
        matchesBranch = s.branch_id === branchFilter;
      }

      let matchesWeight = true;
      if (weightFilter !== 'all') {
        const [min, max] = weightFilter.split('-').map(Number);
        if (weightFilter.includes('+')) {
          matchesWeight = s.weight >= 150;
        } else {
          matchesWeight = s.weight >= min && s.weight < max;
        }
      }
      
      return matchesSearch && matchesStatus && matchesOrigin && matchesDestination && matchesWeight && matchesDriver && matchesDate && matchesBranch;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'created_at') {
        comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      } else if (sortBy === 'destination') {
        comparison = a.destination.localeCompare(b.destination);
      } else if (sortBy === 'status') {
        comparison = a.status.localeCompare(b.status);
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const stats = {
    total: filteredShipments.length,
    pending: filteredShipments.filter(s => ['pending', 'picked_up'].includes(s.status)).length,
    inTransit: filteredShipments.filter(s => ['in_transit', 'out_for_delivery'].includes(s.status)).length,
    delivered: filteredShipments.filter(s => s.status === 'delivered').length,
    totalWeight: filteredShipments.reduce((acc, s) => acc + (s.weight || 0), 0),
    revenue: filteredShipments.reduce((acc, s) => acc + (s.price || 0), 0)
  };

  const chartData = React.useMemo(() => {
    const last14Days = Array.from({ length: 14 }, (_, i) => {
      const date = subDays(new Date(), 13 - i);
      const dateStr = format(date, 'MMM dd');
      const dayInterval = {
        start: startOfDay(date),
        end: new Date(startOfDay(date).getTime() + 86399999)
      };

      const dayShipments = filteredShipments.filter(s => {
        const sDate = new Date(s.created_at);
        return isWithinInterval(sDate, dayInterval);
      });

      return {
        date: dateStr,
        revenue: dayShipments.reduce((acc, s) => acc + (s.price || 0), 0),
        cost: dayShipments.reduce((acc, s) => acc + (s.delivery_cost || 0), 0),
        profit: dayShipments.reduce((acc, s) => acc + ((s.price || 0) - (s.delivery_cost || 0)), 0)
      };
    });
    return last14Days;
  }, [filteredShipments]);

  const uniqueOrigins = Array.from(new Set(shipments.map(s => s.origin))).sort();
  const uniqueDestinations = Array.from(new Set(shipments.map(s => s.destination))).sort();

  const uniquePricingProvinces = Array.from(new Set(pricing.map(p => p.province))).sort();

  const filteredPricing = pricing
    .filter(p => {
      const matchesSearch = 
        p.town.toLowerCase().includes(pricingSearchQuery.toLowerCase()) ||
        p.province.toLowerCase().includes(pricingSearchQuery.toLowerCase());
      
      const matchesProvince = pricingProvinceFilter === 'all' || p.province === pricingProvinceFilter;
      
      return matchesSearch && matchesProvince;
    })
    .sort((a, b) => {
      let comparison = 0;
      if (pricingSortBy === 'town') {
        comparison = a.town.localeCompare(b.town);
      } else if (pricingSortBy === 'province') {
        comparison = a.province.localeCompare(b.province);
      } else if (pricingSortBy === 'small_price') {
        comparison = (a.small_price || 0) - (b.small_price || 0);
      }
      return pricingSortOrder === 'asc' ? comparison : -comparison;
    });

  return (
    <div className="bg-[#EEF4F5] min-h-screen p-6 sm:p-10 pt-32">
      <div className="max-w-7xl mx-auto">
        <KpiSummary
          shipments={shipments}
          vehicles={vehicles}
          users={users}
          notifications={notifications}
          loading={loading && shipments.length === 0}
          onFilterShipments={(status) => {
            setActiveTab('shipments');
            setStatusFilter(status);
          }}
          onOpenFleet={() => navigate('/admin/fleet')}
          onDismissNotification={handleDismissNotification}
        />

        <div className="flex flex-col lg:flex-row gap-8">
          
          {/* Main List */}
          <div className="flex-grow lg:w-2/3">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 gap-8">
              <div>
                <h1 className="text-4xl font-semibold text-[#1F292B] tracking-tight flex items-center">
                  <Shield className="mr-4 h-8 w-8 text-[#F26D0E]" />
                  Admin Control
                </h1>
                <div className="flex items-center space-x-8 mt-8">
                  <button 
                    onClick={() => setActiveTab('shipments')}
                    className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'shipments' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                  >
                    Operations
                  </button>
                  <button 
                    onClick={() => setActiveTab('fleet')}
                    className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'fleet' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                  >
                    Fleet Sync
                  </button>
                  <button 
                    onClick={() => setActiveTab('pricing')}
                    className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'pricing' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                  >
                    Regional Pricing
                  </button>
                  <button 
                    onClick={() => setActiveTab('users')}
                    className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'users' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                  >
                    Staff Directory
                  </button>
                  <button 
                    onClick={() => setActiveTab('branches')}
                    className={`text-[15px] font-semibold pb-3 border-b-2 transition-all ${activeTab === 'branches' ? 'border-[#F26D0E] text-[#1F292B]' : 'border-transparent text-[#5A6B6E] hover:text-[#1F292B]'}`}
                  >
                    Branch Network
                  </button>
                </div>
              </div>
              
              {activeTab === 'shipments' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="relative hidden sm:block">
                      <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                      <input 
                        type="text" 
                        placeholder="Search fleet..."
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
                      <option value="active">Active Deliveries</option>
                      <option value="pending">Pending</option>
                      <option value="picked_up">Picked Up</option>
                      <option value="in_transit">In Transit</option>
                      <option value="out_for_delivery">Out for Delivery</option>
                      <option value="delivered">Delivered</option>
                      <option value="exception">Exception</option>
                    </select>

                    <select 
                      value={driverFilter}
                      onChange={(e) => setDriverFilter(e.target.value)}
                      className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-[13px] font-semibold focus:outline-none transition-all cursor-pointer hover:bg-white/80 shadow-sm"
                    >
                      <option value="all">All Drivers</option>
                      <option value="unassigned">Unassigned</option>
                      {users.filter(u => u.role === 'driver').map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>

                    <select 
                      value={branchFilter}
                      onChange={(e) => setBranchFilter(e.target.value)}
                      className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-[13px] font-semibold focus:outline-none transition-all cursor-pointer hover:bg-white/80 shadow-sm"
                    >
                      <option value="all">All Branches</option>
                      {branches.map(b => (
                        <option key={b.id} value={b.id}>{b.name}</option>
                      ))}
                    </select>

                    <div className="flex items-center bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-2 shadow-sm">
                      <select 
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value as any)}
                        className="bg-transparent border-none py-3 px-2 text-[13px] font-semibold focus:outline-none cursor-pointer"
                      >
                        <option value="created_at">Date</option>
                        <option value="destination">Dest.</option>
                        <option value="status">Status</option>
                      </select>
                      <button 
                        onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                        className="p-1.5 hover:bg-black/5 rounded-lg transition-colors text-[#1F292B]"
                      >
                        <ArrowUpDown className="h-4 w-4" />
                      </button>
                    </div>

                    <button onClick={() => fetchShipments()} className="p-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm hover:bg-[#0B3033] hover:text-white transition-all shadow-sm">
                      <RefreshCcw className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-4 bg-white/40 p-3 rounded-2xl border border-[#D5E0E2]/20">
                    <div className="flex items-center gap-3">
                      <label className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-wider ml-1">Range</label>
                      <div className="flex items-center gap-2">
                        <input 
                          type="date" 
                          value={startDate}
                          onChange={(e) => setStartDate(e.target.value)}
                          className="bg-white border border-[#D5E0E2]/30 rounded-xl px-3 py-2 text-[12px] font-semibold focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 transition-all shadow-sm"
                        />
                        <span className="text-[#5A6B6E] text-[12px] font-bold">to</span>
                        <input 
                          type="date" 
                          value={endDate}
                          onChange={(e) => setEndDate(e.target.value)}
                          className="bg-white border border-[#D5E0E2]/30 rounded-xl px-3 py-2 text-[12px] font-semibold focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 transition-all shadow-sm"
                        />
                      </div>
                    </div>

                    <div className="h-4 w-px bg-[#D5E0E2]/50 hidden md:block" />

                    {(startDate || endDate || statusFilter !== 'all' || originFilter !== 'all' || destinationFilter !== 'all' || driverFilter !== 'all' || branchFilter !== 'all' || weightFilter !== 'all') && (
                      <button 
                        onClick={() => {
                          setStartDate('');
                          setEndDate('');
                          setStatusFilter('all');
                          setOriginFilter('all');
                          setDestinationFilter('all');
                          setDriverFilter('all');
                          setBranchFilter('all');
                          setWeightFilter('all');
                          setSearchQuery('');
                        }}
                        className="text-[11px] font-bold text-[#F26D0E] hover:text-[#D35906] px-3 py-1.5 rounded-full hover:bg-[#F26D0E]/5 transition-all flex items-center gap-1.5"
                      >
                        <X size={12} />
                        Clear All Filters
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'pricing' && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative hidden sm:block">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                    <input 
                      type="text" 
                      placeholder="Search regions..."
                      value={pricingSearchQuery}
                      onChange={(e) => setPricingSearchQuery(e.target.value)}
                      className="pl-11 pr-4 py-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 text-[14px] font-medium transition-all w-48 lg:w-64"
                    />
                  </div>
                  <select 
                    value={pricingProvinceFilter}
                    onChange={(e) => setPricingProvinceFilter(e.target.value)}
                    className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-[13px] font-semibold focus:outline-none cursor-pointer"
                  >
                    <option value="all">All Provinces</option>
                    {uniquePricingProvinces.map(prov => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                  </select>
                </div>
              )}

              {activeTab === 'users' && (
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative hidden sm:block">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                    <input 
                      type="text" 
                      placeholder="Search users..."
                      value={usersSearchQuery}
                      onChange={(e) => setUsersSearchQuery(e.target.value)}
                      className="pl-11 pr-4 py-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 text-[14px] font-medium transition-all w-48 lg:w-64"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Success Message toast */}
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
                  <button onClick={() => setSuccessMessage(null)}>
                    <X className="h-4 w-4 opacity-70 hover:opacity-100" />
                  </button>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Summary Section */}
            {activeTab === 'shipments' && !loading && (
              <div className="space-y-6 mb-12">
                {/* Cash Flow Graph */}
                <div className="bg-white p-8 rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple overflow-hidden">
                  <div className="flex items-center justify-between mb-8">
                    <div>
                      <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Cash Flow Summary</h3>
                      <p className="text-[12px] font-medium text-[#5A6B6E] mt-1">Daily revenue and operational performance (Last 14 Days)</p>
                    </div>
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#F26D0E]" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1F292B]">Revenue</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <div className="w-3 h-3 rounded-full bg-[#34c759]" />
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[#1F292B]">Profit</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="h-[300px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                        <defs>
                          <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#F26D0E" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#F26D0E" stopOpacity={0}/>
                          </linearGradient>
                          <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor="#34c759" stopOpacity={0.1}/>
                            <stop offset="95%" stopColor="#34c759" stopOpacity={0}/>
                          </linearGradient>
                        </defs>
                        <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                        <XAxis 
                          dataKey="date" 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#5A6B6E', fontSize: 10, fontWeight: 600 }} 
                          dy={10}
                        />
                        <YAxis 
                          axisLine={false} 
                          tickLine={false} 
                          tick={{ fill: '#5A6B6E', fontSize: 10, fontWeight: 600 }}
                          tickFormatter={(value) => `K${value}`}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            borderRadius: '16px', 
                            border: 'none', 
                            boxShadow: '0 10px 40px rgba(0,0,0,0.1)',
                            padding: '12px'
                          }}
                          itemStyle={{ fontSize: '12px', fontWeight: 600 }}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="revenue" 
                          stroke="#F26D0E" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorRevenue)" 
                        />
                        <Area 
                          type="monotone" 
                          dataKey="profit" 
                          stroke="#34c759" 
                          strokeWidth={3}
                          fillOpacity={1} 
                          fill="url(#colorProfit)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
                <div className="bg-white p-6 rounded-apple border border-[#D5E0E2]/20 shadow-sm">
                  <div className="bg-black/5 w-10 h-10 rounded-apple-sm flex items-center justify-center mb-4">
                    <Package className="h-5 w-5 text-black" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Total Fleet</p>
                  <p className="text-2xl font-semibold text-[#1F292B] tracking-tight mt-1">{stats.total}</p>
                </div>

                <div className="bg-white p-6 rounded-apple border border-[#D5E0E2]/20 shadow-sm">
                  <div className="bg-yellow-50 w-10 h-10 rounded-apple-sm flex items-center justify-center mb-4">
                    <Clock className="h-5 w-5 text-yellow-600" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Pending</p>
                  <p className="text-2xl font-semibold text-[#1F292B] tracking-tight mt-1">{stats.pending}</p>
                </div>
                
                <div className="bg-white p-6 rounded-apple border border-[#D5E0E2]/20 shadow-sm">
                  <div className="bg-[#F26D0E]/10 w-10 h-10 rounded-apple-sm flex items-center justify-center mb-4">
                    <Truck className="h-5 w-5 text-[#F26D0E]" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">In Transit</p>
                  <p className="text-2xl font-semibold text-[#1F292B] tracking-tight mt-1">{stats.inTransit}</p>
                </div>

                <div className="bg-white p-6 rounded-apple border border-[#D5E0E2]/20 shadow-sm">
                  <div className="bg-green-50 w-10 h-10 rounded-apple-sm flex items-center justify-center mb-4 text-green-600">
                    <CheckCircle className="h-5 w-5" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Done</p>
                  <p className="text-2xl font-semibold text-[#1F292B] tracking-tight mt-1">{stats.delivered}</p>
                </div>

                <div className="bg-white p-6 rounded-apple border border-[#D5E0E2]/20 shadow-sm">
                  <div className="bg-orange-50 w-10 h-10 rounded-apple-sm flex items-center justify-center mb-4">
                    <Weight className="h-5 w-5 text-orange-600" />
                  </div>
                  <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Tonnage (KG)</p>
                  <p className="text-2xl font-semibold text-[#1F292B] tracking-tight mt-1">
                    {stats.totalWeight.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          )}

            {loading ? (
              <div className="flex justify-center py-24">
                <Loader2 className="animate-spin h-10 w-10 text-platinum-blue" />
              </div>
            ) : activeTab === 'shipments' ? (
              <div className="space-y-4">
                {/* Mobile Search & Filter */}
                <div className="space-y-3 sm:hidden mb-6">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input 
                      type="text" 
                      placeholder="Search tracking, names..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-platinum-blue text-sm font-semibold transition-all"
                    />
                  </div>
                  <select 
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                  >
                    <option value="all">All Statuses</option>
                    <option value="active">Active Deliveries</option>
                    <option value="pending">Pending</option>
                    <option value="picked_up">Picked Up</option>
                    <option value="in_transit">In Transit</option>
                    <option value="out_for_delivery">Out for Delivery</option>
                    <option value="delivered">Delivered</option>
                    <option value="exception">Exception</option>
                  </select>

                  <div className="grid grid-cols-2 gap-3">
                    <select 
                      value={originFilter}
                      onChange={(e) => setOriginFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                    >
                      <option value="all">All Origins</option>
                      {uniqueOrigins.map(origin => (
                        <option key={origin} value={origin}>{origin}</option>
                      ))}
                    </select>

                    <select 
                      value={destinationFilter}
                      onChange={(e) => setDestinationFilter(e.target.value)}
                      className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                    >
                      <option value="all">All Dests.</option>
                      {uniqueDestinations.map(dest => (
                        <option key={dest} value={dest}>{dest}</option>
                      ))}
                    </select>
                  </div>

                  <select 
                    value={driverFilter}
                    onChange={(e) => setDriverFilter(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                  >
                    <option value="all">All Drivers</option>
                    <option value="unassigned">Unassigned</option>
                    {users.filter(u => u.role === 'driver').map(d => (
                      <option key={d.id} value={d.id}>{d.name}</option>
                    ))}
                  </select>

                  <select 
                    value={branchFilter}
                    onChange={(e) => setBranchFilter(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                  >
                    <option value="all">All Branches</option>
                    {branches.map(b => (
                      <option key={b.id} value={b.id}>{b.name}</option>
                    ))}
                  </select>

                  <select 
                    value={weightFilter}
                    onChange={(e) => setWeightFilter(e.target.value)}
                    className="w-full bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                  >
                    <option value="all">All Weight Ranges</option>
                    <option value="0-5">0-5 kg</option>
                    <option value="5-20">5-20 kg</option>
                    <option value="20-50">20-50 kg</option>
                    <option value="50-150">50-150 kg</option>
                    <option value="150+">150+ kg</option>
                  </select>

                  <div className="flex gap-2">
                    <select 
                      value={sortBy}
                      onChange={(e) => setSortBy(e.target.value as any)}
                      className="flex-grow bg-white border border-gray-200 rounded-xl px-4 py-3 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-platinum-blue transition-all cursor-pointer"
                    >
                      <option value="created_at">Sort by Date</option>
                      <option value="destination">Sort by Destination</option>
                      <option value="status">Sort by Status</option>
                    </select>
                    <button 
                      onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
                      className="px-4 bg-white border border-gray-200 rounded-xl text-platinum-blue"
                    >
                      <ArrowUpDown className="h-5 w-5" />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">Start Date</label>
                      <input 
                        type="date" 
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none transition-all"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-bold text-gray-400 uppercase tracking-widest ml-1">End Date</label>
                      <input 
                        type="date" 
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full bg-white border border-gray-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  {(startDate || endDate || statusFilter !== 'all' || originFilter !== 'all' || destinationFilter !== 'all' || driverFilter !== 'all' || branchFilter !== 'all' || weightFilter !== 'all' || searchQuery) && (
                    <button 
                      onClick={() => {
                        setStartDate('');
                        setEndDate('');
                        setStatusFilter('all');
                        setOriginFilter('all');
                        setDestinationFilter('all');
                        setDriverFilter('all');
                        setBranchFilter('all');
                        setWeightFilter('all');
                        setSearchQuery('');
                      }}
                      className="w-full py-3 bg-red-50 text-red-600 rounded-xl text-[12px] font-bold flex items-center justify-center gap-2 active:scale-95 transition-all"
                    >
                      <X size={14} />
                      Reset All Filters
                    </button>
                  )}
                </div>

                <div className="flex items-center justify-between mb-4">
                  <p className="text-[10px] font-black text-gray-400 uppercase tracking-widest">
                    {filteredShipments.length} {filteredShipments.length === 1 ? 'Shipment' : 'Shipments'} found
                  </p>
                </div>

                <div className="space-y-4">
                  {filteredShipments.length === 0 ? (
                    <div className="bg-white p-12 rounded-apple border border-[#D5E0E2]/20 text-center">
                      <p className="text-[#5A6B6E] font-medium">No shipments matched your search.</p>
                    </div>
                  ) : filteredShipments.map((s) => (
                    <div key={s.id} className="bg-white rounded-apple border border-[#D5E0E2]/20 shadow-sm overflow-hidden transition-all hover:border-black/10">
                      <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div className="flex items-center space-x-6">
                          <div className="bg-black/5 p-4 rounded-apple-sm text-black">
                            <Package className="h-6 w-6" />
                          </div>
                          <div>
                            <h3 className="text-[17px] font-semibold tracking-tight text-[#1F292B] flex items-center gap-2">
                              {s.tracking_number}
                              {(s as any).driver_name && (
                                <span className="text-[10px] bg-orange-50 text-orange-600 px-2 py-0.5 rounded-full font-bold uppercase border border-orange-100 flex items-center gap-1">
                                  <User size={8} />
                                  {(s as any).driver_name}
                                </span>
                              )}
                            </h3>
                            <div className="flex items-center text-[13px] text-[#5A6B6E] font-medium mt-1">
                              <MapPin className="h-3 w-3 mr-1 text-[#F26D0E]" /> {s.destination}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center space-x-3">
                          <div className="text-right hidden sm:block">
                            <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider mb-0.5">Status</p>
                            <span className={`text-[13px] font-semibold uppercase tracking-tight ${s.status === 'delivered' ? 'text-[#34c759]' : 'text-black'}`}>
                              {s.status.replace('_', ' ')}
                            </span>
                          </div>

                          {s.estimated_delivery && (
                             <div className="text-right hidden md:block border-l border-[#D5E0E2]/30 pl-4 ml-4">
                               <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider mb-0.5">Est. Time</p>
                               <span className="text-[13px] font-semibold text-[#F26D0E]">
                                 {s.estimated_delivery}
                               </span>
                             </div>
                           )}
                          
                          <div className="flex items-center bg-[#EEF4F5] rounded-full p-1 ml-4">
                            {s.status !== 'delivered' && (
                              <button 
                                onClick={() => quickUpdateStatus(s.id, 'delivered')}
                                disabled={statusLoading === `quick-${s.id}`}
                                className="p-2 rounded-full text-[#34c759] hover:bg-white transition-all shadow-sm"
                                title="Mark as Delivered"
                              >
                                {statusLoading === `quick-${s.id}` ? (
                                  <Loader2 className="animate-spin h-4 w-4" />
                                ) : (
                                  <CheckCircle className="h-4 w-4" />
                                )}
                              </button>
                            )}
                            <button 
                              onClick={() => setShowReceipt(s)}
                              className="p-2 rounded-full text-[#5A6B6E] hover:text-[#F26D0E] hover:bg-white transition-all shadow-sm"
                              title="Download Receipt"
                            >
                              <FileText className="h-4 w-4" />
                            </button>
                            <button 
                              onClick={() => toggleExpand(s.id)}
                              className={`p-2 rounded-full transition-all ${expandedId === s.id ? 'bg-white text-black shadow-apple' : 'text-[#5A6B6E] hover:text-black'}`}
                            >
                              {expandedId === s.id ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                            </button>
                            <button 
                              onClick={() => setConfirmDeleteId(s.id)}
                              className="p-2 rounded-full text-[#5A6B6E] hover:text-[#ff3b30] hover:bg-white transition-all shadow-sm"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                      </div>

                      <AnimatePresence>
                        {confirmDeleteId === s.id && (
                          <motion.div
                            initial={{ opacity: 0, scale: 0.98 }}
                            animate={{ opacity: 1, scale: 1 }}
                            exit={{ opacity: 0, scale: 0.98 }}
                            className="p-8 bg-[#ff3b30]/5 border-t border-[#ff3b30]/10"
                          >
                            <div className="flex flex-col sm:flex-row items-center justify-between gap-6">
                              <div className="flex items-center text-[#ff3b30] text-center sm:text-left">
                                <AlertTriangle className="h-6 w-6 mr-4 hidden sm:block" />
                                <div>
                                  <p className="text-[15px] font-semibold">Delete shipment {s.tracking_number}?</p>
                                  <p className="text-[13px] font-medium opacity-80 mt-0.5">This action is irreversible and permanent.</p>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                <button 
                                  onClick={() => setConfirmDeleteId(null)}
                                  className="px-6 py-2 text-[14px] font-medium text-black/60 hover:text-black transition-colors"
                                >
                                  Cancel
                                </button>
                                <button 
                                  onClick={() => handleDelete(s.id)}
                                  disabled={deletingId === s.id}
                                  className="px-6 py-2 bg-[#ff3b30] text-white rounded-full text-[14px] font-medium hover:bg-[#ff3b30]/90 transition-all disabled:opacity-50 shadow-apple"
                                >
                                  {deletingId === s.id ? <Loader2 className="animate-spin h-3 w-3" /> : 'Delete Permanently'}
                                </button>
                              </div>
                            </div>
                          </motion.div>
                        )}
                        {expandedId === s.id && (
                          <motion.div 
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: 'auto', opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            className="bg-[#EEF4F5]/50 border-t border-[#D5E0E2]/30 p-8 md:p-10"
                          >
                            <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
                              {/* Detailed Info */}
                              <div className="space-y-6">
                                <div className="flex items-center justify-between mb-2">
                                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center">
                                    <Info className="h-3 w-3 mr-1.5 text-black" /> Shipment Logistics
                                  </h4>
                                  <button 
                                    onClick={() => setShowReceipt(s)}
                                    className="text-[12px] font-semibold text-[#D35906] hover:underline flex items-center"
                                  >
                                    <FileText className="h-3 w-3 mr-1.5" /> Receipt
                                  </button>
                                </div>
                                <div className="grid grid-cols-1 gap-4">
                                  <div className="bg-white p-5 rounded-apple-sm border border-[#D5E0E2]/20 shadow-sm">
                                    <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-wider mb-2">Sender & Recipient</p>
                                    <div className="space-y-4">
                                      <div>
                                        <p className="text-[14px] font-semibold text-[#1F292B]">{s.sender_name}</p>
                                        <p className="text-[12px] font-medium text-[#5A6B6E]">{s.sender_phone || 'N/A'}</p>
                                      </div>
                                      <div className="w-full h-px bg-[#D5E0E2]/20" />
                                      <div>
                                        <p className="text-[14px] font-semibold text-[#1F292B]">{s.receiver_name}</p>
                                        <p className="text-[12px] font-medium text-[#5A6B6E]">{s.receiver_phone || 'N/A'}</p>
                                      </div>
                                    </div>
                                  </div>
                                  <div className="bg-white p-5 rounded-apple-sm border border-[#D5E0E2]/20 shadow-sm">
                                    <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-wider mb-2">Details</p>
                                    <div className="grid grid-cols-2 gap-4">
                                      <div>
                                        <p className="text-[12px] text-[#5A6B6E]">Route</p>
                                        <p className="text-[13px] font-semibold">{s.origin} → {s.destination}</p>
                                      </div>
                                      <div>
                                        <p className="text-[12px] text-[#5A6B6E]">Weight</p>
                                        <p className="text-[13px] font-semibold">{s.weight} kg</p>
                                      </div>
                                      <div className="col-span-2 pt-2 border-t border-[#D5E0E2]/10">
                                        <p className="text-[12px] text-[#5A6B6E]">Product Description</p>
                                        <p className="text-[13px] font-medium text-[#1F292B] break-words">
                                          {s.product_description || 'No description provided'}
                                        </p>
                                      </div>
                                      <div className="col-span-2 pt-2 border-t border-[#D5E0E2]/10">
                                        <p className="text-[12px] text-[#5A6B6E]">Price</p>
                                        <p className="text-[18px] font-semibold text-[#1F292B]">K{s.price?.toLocaleString() || '0'}</p>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              </div>

                              {/* Proof of Delivery Details for Admin */}
                              {s.status === 'delivered' && (
                                <div className="space-y-6">
                                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center mb-2">
                                    <CheckCircle className="h-3 w-3 mr-1.5 text-[#34c759]" /> Proof of Delivery
                                  </h4>
                                  <div className="bg-white p-5 rounded-apple-sm border border-[#D5E0E2]/20 shadow-sm space-y-6">
                                    <div className="space-y-3">
                                      <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Delivery Photos ({parseProofImages(s.delivery_proof_image).length})</p>
                                      <div className="grid grid-cols-2 gap-2">
                                        {parseProofImages(s.delivery_proof_image).map((img, idx) => (
                                          <div key={idx} className="aspect-square rounded-xl overflow-hidden border border-[#D5E0E2]/20 bg-[#EEF4F5] cursor-pointer hover:opacity-90 transition-opacity">
                                            <img src={img} alt="Proof" className="w-full h-full object-cover" />
                                          </div>
                                        ))}
                                        {parseProofImages(s.delivery_proof_image).length === 0 && (
                                          <div className="col-span-2 py-6 bg-[#EEF4F5] rounded-xl flex items-center justify-center border border-dashed border-[#D5E0E2]">
                                            <p className="text-[12px] font-medium text-[#5A6B6E]">No photos recorded</p>
                                          </div>
                                        )}
                                      </div>
                                    </div>

                                    <div className="pt-4 border-t border-[#D5E0E2]/10 space-y-3">
                                      <p className="text-[10px] font-semibold text-[#5A6B6E] uppercase tracking-wider">Recipient Signature</p>
                                      <div className="h-32 rounded-xl bg-[#EEF4F5] border border-[#D5E0E2]/20 flex items-center justify-center p-4">
                                        {s.delivery_proof_signature ? (
                                          <img src={s.delivery_proof_signature} alt="Signature" className="h-full object-contain mix-blend-multiply" />
                                        ) : (
                                          <p className="text-[12px] font-medium text-[#5A6B6E]">No signature captured</p>
                                        )}
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              )}

                                {/* Field Operation & Assignment */}
                                 <div className="space-y-6">
                                  <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center mb-2">
                                    <Truck className="h-3 w-3 mr-1.5 text-black" /> Field Operation
                                  </h4>
                                  <div className="space-y-5">
                                    <div className="space-y-2">
                                      <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider ml-1">Dispatch Driver</p>
                                      <select 
                                        className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5 appearance-none transition-all shadow-sm cursor-pointer"
                                        value={s.driver_id || ''}
                                        onChange={(e) => handleAssignDriver(s.id, e.target.value)}
                                        disabled={assigningDriverId === s.id}
                                      >
                                        <option value="">No Driver Assigned</option>
                                        {users.filter(u => u.role === 'driver').map(d => (
                                          <option key={d.id} value={d.id}>{d.name}</option>
                                        ))}
                                      </select>
                                    </div>
                                    
                                    <div className="space-y-4 pt-2">
                                      <div className="space-y-2">
                                        <p className="text-[11px] font-semibold text-[#5A6B6E] uppercase tracking-wider ml-1">Update Status</p>
                                        <select 
                                          value={newUpdate.status}
                                          onChange={e => setNewUpdate({...newUpdate, status: e.target.value as TrackingUpdate['status']})}
                                          className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5 appearance-none"
                                        >
                                          <option value="pending">Pending</option>
                                          <option value="picked_up">Picked Up</option>
                                          <option value="in_transit">In Transit</option>
                                          <option value="out_for_delivery">Out for Delivery</option>
                                          <option value="delivered">Delivered</option>
                                          <option value="exception">Exception</option>
                                        </select>
                                      </div>
                                      <input 
                                        placeholder="Current Hub Location"
                                        value={newUpdate.location}
                                        onChange={e => setNewUpdate({...newUpdate, location: e.target.value})}
                                        className="w-full p-3.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm text-[14px] font-medium focus:ring-4 focus:ring-black/5 outline-none"
                                      />
                                      <button 
                                        onClick={() => handleStatusUpdate(s.id)}
                                        disabled={statusLoading === s.id}
                                        className="w-full bg-black hover:bg-black/90 text-white font-medium py-3.5 rounded-full transition-all shadow-apple disabled:opacity-50 text-[14px] flex items-center justify-center mt-2 active:scale-95"
                                      >
                                        {statusLoading === s.id ? <Loader2 className="animate-spin h-5 w-5" /> : 'Confirm Status Update'}
                                      </button>
                                    </div>
                                  </div>
                                </div>
                              {/* History Timeline */}
                              <div className="space-y-6">
                                <h4 className="text-[12px] font-semibold uppercase tracking-wider text-[#5A6B6E] flex items-center mb-2">
                                  <History className="h-3 w-3 mr-1.5 text-black" /> History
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
                                  <div className="space-y-6 max-h-[400px] overflow-y-auto pr-2 custom-scrollbar">
                                    {shipmentUpdates.map((update, idx) => (
                                      <div key={update.id} className="relative pl-6 pb-6 last:pb-0">
                                        {idx !== shipmentUpdates.length - 1 && (
                                          <div className="absolute left-[7px] top-4 bottom-0 w-px bg-[#D5E0E2]"></div>
                                        )}
                                        <div className={`absolute left-0 top-1 w-[15px] h-[15px] rounded-full border-2 border-white ${idx === 0 ? 'bg-black ring-4 ring-black/5' : 'bg-[#D5E0E2]'}`}></div>
                                        <div className="bg-white p-4 rounded-apple-sm border border-[#D5E0E2]/20 shadow-sm">
                                          <div className="flex justify-between items-start mb-1">
                                            <span className="text-[13px] font-semibold text-[#1F292B] uppercase tracking-tight">{update.status.replace('_', ' ')}</span>
                                            <span className="text-[11px] font-medium text-[#5A6B6E]">{format(new Date(update.timestamp), 'MMM dd, HH:mm')}</span>
                                          </div>
                                          <p className="text-[12px] font-medium text-[#5A6B6E] mb-2 flex items-center">
                                            <MapPin className="h-3 w-3 mr-1" /> {update.location || 'Unknown Hub'}
                                          </p>
                                          <p className="text-[12px] text-[#1F292B] leading-relaxed font-medium">{update.description}</p>
                                        </div>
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
                </div>
              </div>
            ) : activeTab === 'pricing' ? (
              <div className="space-y-4">
                {/* Mobile Pricing Search */}
                <div className="sm:hidden mb-6 space-y-3">
                   <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                    <input 
                      type="text" 
                      placeholder="Search towns..."
                      value={pricingSearchQuery}
                      onChange={(e) => setPricingSearchQuery(e.target.value)}
                      className="w-full pl-10 pr-4 py-3 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none focus:ring-4 focus:ring-black/5 text-sm font-medium transition-all"
                    />
                  </div>
                  <select 
                    value={pricingProvinceFilter}
                    onChange={(e) => setPricingProvinceFilter(e.target.value)}
                    className="w-full bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-4 py-3 text-sm font-semibold focus:outline-none transition-all cursor-pointer"
                  >
                    <option value="all">All Provinces</option>
                    {uniquePricingProvinces.map(prov => (
                      <option key={prov} value={prov}>{prov}</option>
                    ))}
                  </select>
                </div>

                <div className="bg-white rounded-apple border border-[#D5E0E2]/20 shadow-sm overflow-hidden">
                  <div className="p-6 overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-[#EEF4F5]/50">
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E] cursor-pointer hover:text-black transition-colors" onClick={() => setPricingSortBy('town')}>Town / Province</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Small (K)</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Medium (K)</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E] cursor-pointer hover:text-black transition-colors" onClick={() => setPricingSortBy('small_price')}>Large (K)</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Fragile (K)</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">ETA</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Action</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D5E0E2]/20">
                        {filteredPricing.map(p => (
                          <tr key={p.id} className="hover:bg-[#EEF4F5] transition-colors group">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-[#1F292B] text-[15px]">{p.town}</span>
                                <span className="text-[10px] font-medium text-[#5A6B6E] uppercase tracking-wider">{p.province}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4 font-medium text-[14px] text-[#1F292B]">K{p.small_price}</td>
                            <td className="px-6 py-4 font-medium text-[14px] text-[#1F292B]">K{p.medium_price}</td>
                            <td className="px-6 py-4 font-semibold text-[14px] text-[#F26D0E]">K{p.large_price}</td>
                            <td className="px-6 py-4 font-medium text-[12px] text-[#5A6B6E]">K{p.fragile_extra}</td>
                            <td className="px-6 py-4 font-medium text-[12px] text-[#34c759]">{p.estimated_days}</td>
                            <td className="px-6 py-4">
                              <button 
                                onClick={() => setEditingPrice(p)}
                                className="text-[12px] font-semibold text-[#D35906] hover:underline opacity-0 group-hover:opacity-100 transition-opacity"
                              >
                                Edit
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            ) : activeTab === 'fleet' ? (
              <div className="space-y-10">
                <div className="bg-gradient-to-br from-[#0B3033] to-[#13464A] rounded-[3rem] p-16 text-white text-center shadow-2xl relative overflow-hidden group">
                  <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2 blur-3xl group-hover:bg-white/10 transition-all duration-1000"></div>
                  <div className="relative z-10 flex flex-col items-center">
                    <div className="p-6 bg-white/10 rounded-[2rem] backdrop-blur-md mb-8 border border-white/20">
                      <Truck size={64} className="text-[#34c759]" />
                    </div>
                    <h2 className="text-5xl font-black tracking-tight mb-6">Fleet Management System</h2>
                    <p className="text-xl text-white/70 max-w-2xl mx-auto leading-relaxed mb-12">
                      Full lifecycle vehicle tracking, maintenance scheduling, and real-time driver assignments for the entire Platinum network.
                    </p>
                    <Link 
                      to="/admin/fleet" 
                      className="bg-white text-black px-12 py-5 rounded-full font-bold text-lg hover:bg-[#EEF4F5] transition-all shadow-2xl flex items-center gap-3 active:scale-95"
                    >
                      Enter Fleet Command <ArrowRight size={20} />
                    </Link>
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="bg-white p-10 rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-sm">
                    <Activity className="text-green-500 mb-6" size={32} />
                    <h3 className="text-2xl font-bold text-[#1F292B] mb-4 tracking-tight">Maintenance IQ</h3>
                    <p className="text-[#5A6B6E] leading-relaxed font-medium">Predictive maintenance alerts based on vehicle mileage and historical performance data to minimize downtime.</p>
                  </div>
                  <div className="bg-white p-10 rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-sm">
                    <Truck className="text-blue-500 mb-6" size={32} />
                    <h3 className="text-2xl font-bold text-[#1F292B] mb-4 tracking-tight">Assignment Engine</h3>
                    <p className="text-[#5A6B6E] leading-relaxed font-medium">Dynamically link drivers to vehicles based on routes, capacity, and current vehicle status.</p>
                  </div>
                </div>
              </div>
            ) : activeTab === 'branches' ? (
              <div className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {branches.map((b) => (
                    <button 
                      key={b.id} 
                      onClick={() => {
                        setSelectedBranchId(b.id);
                        fetchBranchStats(b.id);
                      }}
                      className={`text-left bg-white border rounded-apple p-8 shadow-sm transition-all hover:shadow-md ${selectedBranchId === b.id ? 'border-[#F26D0E] ring-1 ring-[#F26D0E]' : 'border-[#D5E0E2]/20 hover:border-black/20'}`}
                    >
                      <div className="flex items-start justify-between mb-6">
                        <div className={`w-14 h-14 rounded-apple-sm flex items-center justify-center ${selectedBranchId === b.id ? 'bg-[#F26D0E] text-white' : 'bg-[#EEF4F5] text-[#F26D0E]'}`}>
                          <Shield size={32} />
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <div className="text-right">
                            <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest block mb-1">{b.province || 'Province'}</span>
                            <span className="text-[13px] font-semibold text-[#34c759]">Active Hub</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                setEditingBranch(b);
                                setNewBranch({ name: b.name, location: b.location, manager_id: b.manager_id || '', province: b.province || '' });
                              }}
                              className="p-1.5 hover:bg-black/5 rounded-full transition-colors text-[#5A6B6E] hover:text-[#F26D0E]"
                            >
                              <Pencil size={14} />
                            </button>
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                handleDeleteBranch(b.id);
                              }}
                              className="p-1.5 hover:bg-black/5 rounded-full transition-colors text-[#5A6B6E] hover:text-[#ff3b30]"
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                      <h3 className="text-xl font-bold text-[#1F292B] mb-1">{b.name}</h3>
                      <p className="text-[14px] font-medium text-[#5A6B6E] flex items-center mb-6">
                        <MapPin className="h-3 w-3 mr-1.5" />
                        {b.location}
                      </p>
                      
                      <div className="pt-6 border-t border-[#D5E0E2]/10">
                        <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3">Branch Manager</p>
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 bg-[#F26D0E]/10 rounded-full flex items-center justify-center text-[#F26D0E] text-[12px] font-bold">
                            {users.find(u => u.id === b.manager_id)?.name.charAt(0) || '?'}
                          </div>
                          <div>
                            <p className="text-[14px] font-bold text-[#1F292B] truncate w-full">{users.find(u => u.id === b.manager_id)?.name || 'Unassigned'}</p>
                          </div>
                        </div>
                      </div>
                    </button>
                  ))}
                  
                  {branches.length === 0 && (
                    <div className="col-span-full text-center py-20 bg-gray-50 rounded-[2.5rem] border border-dashed border-[#D5E0E2]">
                      <Shield size={48} className="mx-auto text-[#D5E0E2] mb-4" />
                      <p className="text-lg font-semibold text-[#5A6B6E]">No branches registered in the network</p>
                    </div>
                  )}
                </div>

                {selectedBranchId && (
                  <div className="pt-10 border-t border-[#D5E0E2]/30">
                    <div className="flex items-center justify-between mb-8">
                      <h2 className="text-2xl font-bold text-[#1F292B] tracking-tight flex items-center">
                        <TrendingUp size={24} className="mr-3 text-[#F26D0E]" />
                        Performance Metrics: <span className="text-[#F26D0E] ml-2">{branches.find(b => b.id === selectedBranchId)?.name}</span>
                      </h2>
                      <button 
                        onClick={() => setSelectedBranchId(null)}
                        className="text-[13px] font-bold text-[#5A6B6E] hover:text-black transition-colors"
                      >
                        ✕ Close Analysis
                      </button>
                    </div>

                    {loadingBranchStats ? (
                      <div className="flex justify-center py-20">
                        <Loader2 className="animate-spin h-8 w-8 text-[#F26D0E]" />
                      </div>
                    ) : branchStats ? (
                      <div className="space-y-8">
                        {/* Highlights */}
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                          {[
                            { label: 'Total Shipments', value: branchStats.total_shipments, icon: <Package className="text-blue-500" /> },
                            { label: 'Delivered', value: branchStats.delivered_parcels, icon: <CheckCircle className="text-green-500" /> },
                            { label: 'Revenue', value: `K${(branchStats.total_revenue || 0).toLocaleString()}`, icon: <DollarSign className="text-orange-500" /> },
                            { label: 'Net Profit', value: `K${(branchStats.total_profit || 0).toLocaleString()}`, icon: <Banknote className="text-purple-500" /> }
                          ].map((item, idx) => (
                            <div key={idx} className="bg-white p-8 rounded-[2rem] border border-[#D5E0E2]/20 shadow-sm">
                              <div className="p-3 bg-[#EEF4F5] w-fit rounded-xl mb-4">
                                {item.icon}
                              </div>
                              <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{item.label}</p>
                              <p className="text-3xl font-bold text-[#1F292B] tracking-tight">{item.value}</p>
                            </div>
                          ))}
                        </div>

                        {/* Charts */}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                          <div className="bg-white p-8 rounded-[2rem] border border-[#D5E0E2]/20 shadow-sm">
                            <h4 className="text-[15px] font-bold text-[#1F292B] mb-8 flex items-center justify-between">
                              Financial Distribution
                              <span className="text-[10px] uppercase tracking-widest text-[#5A6B6E]">Revenue vs Profit (K)</span>
                            </h4>
                            <div className="h-[300px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <BarChart data={branchStats.trends}>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                  <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 10, fill: '#5A6B6E', fontWeight: 600 }}
                                    tickFormatter={(val) => {
                                      const d = new Date(val);
                                      return format(d, 'dd MMM');
                                    }}
                                  />
                                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#5A6B6E', fontWeight: 600 }} />
                                  <Tooltip 
                                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
                                    cursor={{ fill: '#EEF4F5' }}
                                  />
                                  <Bar dataKey="revenue" fill="#F26D0E" radius={[4, 4, 0, 0]} barSize={20} />
                                  <Bar dataKey="profit" fill="#34c759" radius={[4, 4, 0, 0]} barSize={20} />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          </div>

                          <div className="bg-white p-8 rounded-[2rem] border border-[#D5E0E2]/20 shadow-sm">
                            <h4 className="text-[15px] font-bold text-[#1F292B] mb-8 flex items-center justify-between">
                              Volume Performance
                              <span className="text-[10px] uppercase tracking-widest text-[#5A6B6E]">Daily Shipments</span>
                            </h4>
                            <div className="h-[300px]">
                              <ResponsiveContainer width="100%" height="100%">
                                <AreaChart data={branchStats.trends}>
                                  <defs>
                                    <linearGradient id="colorVolume" x1="0" y1="0" x2="0" y2="1">
                                      <stop offset="5%" stopColor="#F26D0E" stopOpacity={0.1}/>
                                      <stop offset="95%" stopColor="#F26D0E" stopOpacity={0}/>
                                    </linearGradient>
                                  </defs>
                                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                                  <XAxis 
                                    dataKey="date" 
                                    axisLine={false} 
                                    tickLine={false} 
                                    tick={{ fontSize: 10, fill: '#5A6B6E', fontWeight: 600 }}
                                    tickFormatter={(val) => {
                                      const d = new Date(val);
                                      return format(d, 'dd MMM');
                                    }}
                                  />
                                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: '#5A6B6E', fontWeight: 600 }} />
                                  <Tooltip 
                                    contentStyle={{ borderRadius: '1rem', border: 'none', boxShadow: '0 10px 40px rgba(0,0,0,0.1)' }}
                                  />
                                  <Area type="monotone" dataKey="shipments" stroke="#F26D0E" strokeWidth={3} fillOpacity={1} fill="url(#colorVolume)" />
                                </AreaChart>
                              </ResponsiveContainer>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="text-center py-20 bg-[#EEF4F5] rounded-[2rem]">
                        <p className="text-[#5A6B6E] font-medium">Select a hub to view its performance data.</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-4">
                <div className="bg-white rounded-apple border border-[#D5E0E2]/20 shadow-sm overflow-hidden">
                  <div className="p-6 overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-[#EEF4F5]/50">
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">User Details</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Current Role</th>
                          <th className="px-6 py-4 text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E]">Switch Permission</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D5E0E2]/20">
                        {users.filter(u => 
                          u.name.toLowerCase().includes(usersSearchQuery.toLowerCase()) || 
                          u.email.toLowerCase().includes(usersSearchQuery.toLowerCase())
                        ).map(u => (
                          <tr key={u.id} className="hover:bg-[#EEF4F5] transition-colors">
                            <td className="px-6 py-4">
                              <div className="flex flex-col">
                                <span className="font-semibold text-[#1F292B] text-[15px]">{u.name}</span>
                                <span className="text-[10px] font-medium text-[#5A6B6E] tracking-wider">{u.email}</span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-1">
                                <span className={`px-2.5 py-1 rounded-apple-sm font-semibold text-[10px] uppercase tracking-wider inline-block w-fit ${
                                  u.role === 'admin' ? 'bg-purple-100 text-purple-600' :
                                  u.role === 'manager' ? 'bg-orange-100 text-orange-600' :
                                  u.role === 'branch_manager' ? 'bg-amber-100 text-amber-600' :
                                  u.role === 'driver' ? 'bg-[#F26D0E]/10 text-[#F26D0E]' :
                                  'bg-gray-100 text-gray-600'
                                }`}>
                                  {u.role}
                                </span>
                                {u.branch_id && (
                                  <span className="text-[9px] font-bold text-[#5A6B6E] uppercase tracking-tighter">
                                    Branch: {branches.find(b => b.id === u.branch_id)?.name || 'Unknown'}
                                  </span>
                                )}
                                <span className={`text-[9px] font-bold uppercase tracking-tighter ${u.status === 'active' ? 'text-[#34c759]' : 'text-[#ff3b30]'}`}>
                                  Status: {u.status === 'suspended' ? 'Suspended' : 'Active'}
                                </span>
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <div className="flex flex-col gap-2">
                                <div className="flex gap-2">
                                    <select 
                                      value={u.role}
                                      onChange={(e) => handleUpdateRole(u.id, e.target.value, u.branch_id)}
                                      className="bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm px-3 py-2 text-[12px] font-semibold text-[#1F292B] focus:outline-none transition-all cursor-pointer w-full"
                                    >
                                      <option value="user">Customer</option>
                                      <option value="driver">Driver</option>
                                      <option value="manager">Manager</option>
                                      <option value="branch_manager">Branch Manager</option>
                                      <option value="admin">Administrator</option>
                                    </select>
                                  <select 
                                    value={u.status || 'active'}
                                    onChange={(e) => handleUpdateStatus(u.id, e.target.value)}
                                    className={`border border-[#D5E0E2]/30 rounded-apple-sm px-3 py-2 text-[12px] font-semibold focus:outline-none transition-all cursor-pointer ${u.status === 'suspended' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}
                                  >
                                    <option value="active">Active</option>
                                    <option value="suspended">Suspended</option>
                                  </select>
                                </div>
                                {(u.role === 'manager' || u.role === 'branch_manager' || u.role === 'driver') && (
                                  <select 
                                    value={u.branch_id || ''}
                                    onChange={(e) => handleUpdateRole(u.id, u.role, e.target.value)}
                                    className="bg-white border border-[#D5E0E2]/30 rounded-apple-sm px-3 py-2 text-[12px] font-semibold text-[#1F292B] focus:outline-none transition-all cursor-pointer"
                                  >
                                    <option value="">No Branch</option>
                                    {branches.map(b => (
                                      <option key={b.id} value={b.id}>{b.name}</option>
                                    ))}
                                  </select>
                                )}
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Creation Panel */}
          <div className="lg:w-1/3">
            {activeTab === 'pricing' ? (
              <div className="bg-white p-10 rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 sticky top-24">
                <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight mb-10 flex items-center">
                  <Plus className="mr-3 h-6 w-6 text-[#F26D0E]" />
                  New Pricing Entry
                </h2>
                
                <form onSubmit={handleCreatePricing} className="space-y-6">
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Zambian Province</label>
                      <select 
                        required
                        value={newPricing.province}
                        onChange={(e) => {
                          setNewPricing({...newPricing, province: e.target.value, town: ''});
                        }}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 font-medium text-[#1F292B] text-[15px] transition-all appearance-none"
                      >
                        <option value="">Select Province</option>
                        {Object.keys(ZAMBIAN_DATA).sort().map(p => (
                          <option key={p} value={p}>{p}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Town Name</label>
                      <select 
                        required
                        disabled={!newPricing.province}
                        value={newPricing.town}
                        onChange={(e) => setNewPricing({...newPricing, town: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none focus:ring-4 focus:ring-[#F26D0E]/5 font-medium text-[#1F292B] text-[15px] transition-all appearance-none disabled:opacity-50"
                      >
                        <option value="">Select Town</option>
                        {newPricing.province && ZAMBIAN_DATA[newPricing.province].sort().map(town => (
                          <option key={town} value={town}>{town}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Base Rates (ZMW)</label>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-[#5A6B6E] uppercase ml-1">Small</span>
                          <input 
                            type="number" 
                            required
                            value={newPricing.small_price || ''}
                            onChange={(e) => setNewPricing({...newPricing, small_price: parseFloat(e.target.value)})}
                            className="w-full px-4 py-3 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none text-[14px] font-semibold"
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-[#5A6B6E] uppercase ml-1">Medium</span>
                          <input 
                            type="number" 
                            required
                            value={newPricing.medium_price || ''}
                            onChange={(e) => setNewPricing({...newPricing, medium_price: parseFloat(e.target.value)})}
                            className="w-full px-4 py-3 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none text-[14px] font-semibold"
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] font-bold text-[#5A6B6E] uppercase ml-1">Large</span>
                          <input 
                            type="number" 
                            required
                            value={newPricing.large_price || ''}
                            onChange={(e) => setNewPricing({...newPricing, large_price: parseFloat(e.target.value)})}
                            className="w-full px-4 py-3 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none text-[14px] font-semibold"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Fragile Cap</label>
                        <input 
                          type="number" 
                          required
                          value={newPricing.fragile_extra || ''}
                          onChange={(e) => setNewPricing({...newPricing, fragile_extra: parseFloat(e.target.value)})}
                          className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none text-[15px] font-medium"
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[13px] font-semibold text-[#1F292B] ml-1">SLA Days</label>
                        <input 
                          type="text" 
                          required
                          placeholder="1-2 Days" 
                          value={newPricing.estimated_days}
                          onChange={(e) => setNewPricing({...newPricing, estimated_days: e.target.value})}
                          className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none text-[15px] font-medium"
                        />
                      </div>
                    </div>
                  </div>

                  <button 
                    type="submit" 
                    disabled={isCreatingPricing}
                    className="w-full bg-[#F26D0E] hover:bg-[#F26D0E]/90 text-white font-semibold py-4 rounded-full transition-all shadow-apple flex items-center justify-center mt-6 active:scale-95"
                  >
                    {isCreatingPricing ? <Loader2 className="animate-spin h-6 w-6" /> : (
                      <>Register Pricing <Plus className="ml-2 h-5 w-5" /></>
                    )}
                  </button>
                </form>
              </div>
    ) : activeTab === 'users' ? (
              <div className="bg-white p-10 rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 sticky top-24">
                <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight mb-10 flex items-center">
                  <Plus className="mr-3 h-6 w-6 text-[#F26D0E]" />
                  Add New Staff
                </h2>
                
                <form onSubmit={handleCreateStaff} className="space-y-6">
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Full Name</label>
                      <input 
                        type="text" 
                        required
                        placeholder="Staff Name" 
                        value={newStaff.name}
                        onChange={(e) => setNewStaff({...newStaff, name: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Email Address</label>
                      <input 
                        type="email" 
                        required
                        placeholder="staff@platinumcourier.com" 
                        value={newStaff.email}
                        onChange={(e) => setNewStaff({...newStaff, email: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Default Password</label>
                      <input 
                        type="text" 
                        required
                        value={newStaff.password}
                        onChange={(e) => setNewStaff({...newStaff, password: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Assign Role</label>
                      <select 
                        required
                        value={newStaff.role}
                        onChange={(e) => setNewStaff({...newStaff, role: e.target.value as any})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      >
                        <option value="driver">Driver</option>
                        <option value="branch_manager">Branch Manager</option>
                        <option value="manager">Manager</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </div>

                    {(newStaff.role === 'driver' || newStaff.role === 'manager' || newStaff.role === 'branch_manager') && (
                      <div className="space-y-2">
                        <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Assign Branch</label>
                        <select 
                          required
                          value={newStaff.branch_id}
                          onChange={(e) => setNewStaff({...newStaff, branch_id: e.target.value})}
                          className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                        >
                          <option value="">Select Branch</option>
                          {branches.map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>

                  <button 
                    type="submit" 
                    disabled={isCreatingStaff}
                    className="w-full bg-[#F26D0E] hover:bg-[#F26D0E]/90 text-white font-semibold py-4 rounded-full transition-all shadow-apple flex items-center justify-center mt-6 active:scale-95"
                  >
                    {isCreatingStaff ? <Loader2 className="animate-spin h-6 w-6" /> : (
                      <>Add Staff Member <ArrowRight className="ml-2 h-5 w-5" /></>
                    )}
                  </button>
                </form>
              </div>
    ) : activeTab === 'branches' ? (
              <div className="bg-white p-10 rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 sticky top-24">
                <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight mb-10 flex items-center">
                  <Shield className="mr-3 h-6 w-6 text-[#F26D0E]" />
                  {editingBranch ? 'Edit Global Hub' : 'Register New Hub'}
                </h2>
                
                <form onSubmit={handleCreateBranch} className="space-y-6">
                  <div className="space-y-5">
                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Province</label>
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
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px] appearance-none"
                      >
                        <option value="">Select a Province</option>
                        {Object.keys(ZAMBIAN_DATA).sort().map(province => (
                          <option key={province} value={province}>{province}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Hub Name (Town)</label>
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
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px] appearance-none disabled:opacity-50"
                      >
                        <option value="">Select a Town</option>
                        {newBranch.province && ZAMBIAN_DATA[newBranch.province].sort().map(town => (
                          <option key={town} value={town}>{town}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-2">
                      <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Location / District</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Kitwe, Zambia" 
                        value={newBranch.location}
                        onChange={(e) => setNewBranch({...newBranch, location: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      />
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Branch Manager</label>
                        <span className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest">Optional</span>
                      </div>
                      <select 
                        value={newBranch.manager_id}
                        onChange={(e) => setNewBranch({...newBranch, manager_id: e.target.value})}
                        className="w-full px-5 py-4 bg-[#EEF4F5] border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[15px]"
                      >
                        <option value="">No Manager Assigned</option>
                        {users.filter(u => u.role === 'manager' || u.role === 'branch_manager').map(u => (
                          <option key={u.id} value={u.id}>{u.name} ({u.email}) - {u.role === 'branch_manager' ? 'Branch Manager' : 'Manager'}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="flex gap-4">
                    {editingBranch && (
                      <button 
                        type="button"
                        onClick={() => {
                          setEditingBranch(null);
                          setNewBranch({ name: '', location: '', manager_id: '', province: '' });
                        }}
                        className="flex-1 bg-[#EEF4F5] hover:bg-[#e8e8ed] text-[#1F292B] font-semibold py-4 rounded-full transition-all"
                      >
                        Cancel
                      </button>
                    )}
                    <button 
                      type="submit" 
                      disabled={isCreatingBranch}
                      className="flex-[2] bg-[#F26D0E] hover:bg-[#F26D0E]/90 text-white font-semibold py-4 rounded-full transition-all shadow-apple flex items-center justify-center active:scale-95"
                    >
                      {isCreatingBranch ? <Loader2 className="animate-spin h-6 w-6" /> : (
                        editingBranch ? <>Update Hub <RefreshCcw className="ml-2 h-5 w-5" /></> : <>Create Hub <ArrowRight className="ml-2 h-5 w-5" /></>
                      )}
                    </button>
                  </div>
                </form>
              </div>
    ) : (
              <div className="bg-white p-8 rounded-apple shadow-apple border border-[#D5E0E2]/20 sticky top-24">
                <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight mb-8 flex items-center">
                  <Plus className="mr-3 h-6 w-6 text-black" />
                  New Dispatch
                </h2>
                
                <form onSubmit={handleCreate} className="space-y-6">
                  <div className="space-y-3">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Logistics Entities</label>
                    <div className="space-y-3">
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                        <input 
                          type="text" 
                          required
                          placeholder="Sender Name" 
                          value={newShipment.sender_name}
                          onChange={(e) => setNewShipment({...newShipment, sender_name: e.target.value})}
                          className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                        />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                        <input 
                          type="tel" 
                          required
                          placeholder="Sender Phone Number" 
                          value={newShipment.sender_phone}
                          onChange={(e) => setNewShipment({...newShipment, sender_phone: e.target.value})}
                          className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                        />
                      </div>
                      <div className="relative">
                        <User className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                        <input 
                          type="text" 
                          required
                          placeholder="Receiver Name" 
                          value={newShipment.receiver_name}
                          onChange={(e) => setNewShipment({...newShipment, receiver_name: e.target.value})}
                          className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                        />
                      </div>
                      <div className="relative">
                        <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                        <input 
                          type="tel" 
                          required
                          placeholder="Receiver Phone Number" 
                          value={newShipment.receiver_phone}
                          onChange={(e) => setNewShipment({...newShipment, receiver_phone: e.target.value})}
                          className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                        />
                      </div>
                    </div>
                  </div>

                    <div className="grid grid-cols-1 gap-4">
                      <div className="space-y-4 p-4 bg-[#EEF4F5]/40 rounded-apple-sm border border-[#D5E0E2]/20">
                        <h4 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Origin Point</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Province</label>
                            <select 
                              className="w-full px-3 py-2.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none transition-all font-medium text-[#1F292B] text-[13px] appearance-none"
                              value={originProvince}
                              onChange={(e) => {
                                setOriginProvince(e.target.value);
                                setNewShipment({...newShipment, origin: ''});
                              }}
                            >
                              <option value="">Select Province</option>
                              {Object.keys(ZAMBIAN_DATA).sort().map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Town</label>
                            <select 
                              required
                              disabled={!originProvince}
                              value={newShipment.origin}
                              onChange={(e) => setNewShipment({...newShipment, origin: e.target.value})}
                              className="w-full px-3 py-2.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none transition-all font-medium text-[#1F292B] text-[13px] appearance-none disabled:opacity-50"
                            >
                              <option value="">Select Town</option>
                              {originProvince && ZAMBIAN_DATA[originProvince].sort().map(town => (
                                <option key={town} value={town}>{town}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="space-y-4 p-4 bg-[#EEF4F5]/40 rounded-apple-sm border border-[#D5E0E2]/20">
                        <h4 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Destination Point</h4>
                        <div className="grid grid-cols-2 gap-3">
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Province</label>
                            <select 
                              className="w-full px-3 py-2.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none transition-all font-medium text-[#1F292B] text-[13px] appearance-none"
                              value={destinationProvince}
                              onChange={(e) => {
                                setDestinationProvince(e.target.value);
                                setNewShipment({...newShipment, destination: ''});
                              }}
                            >
                              <option value="">Select Province</option>
                              {Object.keys(ZAMBIAN_DATA).sort().map(p => (
                                <option key={p} value={p}>{p}</option>
                              ))}
                            </select>
                          </div>
                          <div className="space-y-1">
                            <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Town</label>
                            <select 
                              required
                              disabled={!destinationProvince}
                              value={newShipment.destination}
                              onChange={(e) => setNewShipment({...newShipment, destination: e.target.value})}
                              className="w-full px-3 py-2.5 bg-white border border-[#D5E0E2]/30 rounded-apple-sm focus:outline-none transition-all font-medium text-[#1F292B] text-[13px] appearance-none disabled:opacity-50"
                            >
                              <option value="">Select Town</option>
                              {destinationProvince && ZAMBIAN_DATA[destinationProvince].sort().map(town => (
                                <option key={town} value={town}>{town}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>

                  <div className="grid grid-cols-3 gap-3">
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">KG</label>
                      <input 
                        type="number" 
                        required
                        value={newShipment.weight || ''}
                        onChange={(e) => setNewShipment({...newShipment, weight: parseFloat(e.target.value)})}
                        className="w-full px-3 py-3 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Rev (K)</label>
                      <input 
                        type="number" 
                        required
                        value={newShipment.price || ''}
                        onChange={(e) => setNewShipment({...newShipment, price: parseFloat(e.target.value)})}
                        className="w-full px-3 py-3 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1">Size</label>
                      <select 
                        required
                        value={newShipment.parcel_size}
                        onChange={(e) => setNewShipment({...newShipment, parcel_size: e.target.value as any})}
                        className="w-full px-3 py-3 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px] appearance-none"
                      >
                        <option value="small">S</option>
                        <option value="medium">M</option>
                        <option value="large">L</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Product Description</label>
                    <div className="relative">
                      <FileText className="absolute left-4 top-4 h-4 w-4 text-[#5A6B6E]" />
                      <textarea 
                        placeholder="What's inside the parcel? (e.g. 2x Laptops, Electronics, Documents)" 
                        value={newShipment.product_description}
                        onChange={(e) => setNewShipment({...newShipment, product_description: e.target.value})}
                        rows={3}
                        className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px] resize-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Assign Processing Hub</label>
                    <select 
                      required
                      value={newShipment.branch_id}
                      onChange={(e) => setNewShipment({...newShipment, branch_id: e.target.value})}
                      disabled={user?.role !== 'admin'}
                      className="w-full px-4 py-3 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px] appearance-none disabled:opacity-75 disabled:cursor-not-allowed"
                    >
                      <option value="">{originProvince ? `Select Hub in ${originProvince}` : 'Select Active Hub'}</option>
                      {Object.keys(ZAMBIAN_DATA).sort().map(province => {
                        // Filter by origin province if selected
                        if (originProvince && originProvince !== province) return null;
                        
                        const provinceBranches = branches.filter(b => b.province === province);
                        if (provinceBranches.length === 0) return null;
                        return (
                          <optgroup key={province} label={province}>
                            {provinceBranches.map(b => (
                              <option key={b.id} value={b.id}>{b.name} Hub ({province})</option>
                            ))}
                          </optgroup>
                        );
                      })}
                      {(!originProvince && branches.filter(b => !b.province).length > 0) && (
                        <optgroup label="Other Hubs">
                          {branches.filter(b => !b.province).map(b => (
                            <option key={b.id} value={b.id}>{b.name}</option>
                          ))}
                        </optgroup>
                      )}
                    </select>
                    {user?.role !== 'admin' && user?.branch_id && (
                      <p className="text-[10px] text-[#5A6B6E] mt-1 ml-1 italic">
                        Automatically assigned to your hub: {branches.find(b => b.id === user.branch_id)?.name || 'Processing Hub'}
                      </p>
                    )}
                  </div>

                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Est. Delivery Time</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 3 Days, 5 Hours..." 
                      value={newShipment.estimated_delivery}
                      onChange={(e) => setNewShipment({...newShipment, estimated_delivery: e.target.value})}
                      className="w-full px-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                    />
                  </div>

                  {/* Dispatch Method */}
                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Dispatch Method</label>
                    <div className="grid grid-cols-4 gap-2">
                      {[
                        { id: 'motorbike', label: 'Motorbike', icon: '🏍️' },
                        { id: 'car', label: 'Car', icon: '🚗' },
                        { id: 'van', label: 'Van', icon: '🚐' },
                        { id: 'bus', label: 'Bus', icon: '🚌' }
                      ].map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setNewShipment({...newShipment, dispatch_method: m.id as any})}
                          className={`flex flex-col items-center justify-center py-2.5 px-1 border rounded-2xl transition-all cursor-pointer ${
                            newShipment.dispatch_method === m.id
                              ? 'border-[#F26D0E] bg-[#F26D0E]/5 text-[#F26D0E] font-bold shadow-sm'
                              : 'border-[#D5E0E2]/30 bg-transparent text-[#1F292B] hover:bg-[#EEF4F5]'
                          }`}
                        >
                          <span className="text-xl mb-1">{m.icon}</span>
                          <span className="text-[10px] leading-tight font-semibold capitalize">{m.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Company/Driver */}
                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Company / Driver Assignment</label>
                    <div className="relative">
                      <Truck className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A6B6E]" />
                      <input 
                        type="text" 
                        required
                        placeholder="Assign vehicle (e.g. Plate # or Carrier name)" 
                        value={newShipment.dispatch_company_driver}
                        onChange={(e) => setNewShipment({...newShipment, dispatch_company_driver: e.target.value})}
                        className="w-full pl-11 pr-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                      />
                    </div>
                  </div>

                  {/* Dispatch Date & Time */}
                  <div className="space-y-2">
                    <label className="text-[13px] font-semibold text-[#1F292B] ml-1">Dispatch Date & Time</label>
                    <input 
                      type="datetime-local" 
                      required
                      value={newShipment.dispatch_date}
                      onChange={(e) => setNewShipment({...newShipment, dispatch_date: e.target.value})}
                      className="w-full px-4 py-3.5 bg-[#EEF4F5]/60 border border-[#D5E0E2]/30 rounded-apple-sm focus:bg-white focus:outline-none transition-all font-medium text-[#1F292B] text-[14px]"
                    />
                  </div>

                  <button 
                    type="submit" 
                    disabled={isCreating}
                    className="w-full bg-black hover:bg-black/90 text-white font-semibold py-4 rounded-full transition-all shadow-apple flex items-center justify-center text-[16px] mt-4 active:scale-95"
                  >
                    {isCreating ? <Loader2 className="animate-spin h-5 w-5" /> : (
                      <>Initialize Dispatch <ArrowRight className="ml-2 h-4 w-4" /></>
                    )}
                  </button>
                </form>
              </div>
            )}
          </div>
        </div>
      </div>
      
      {/* Price Editing Modal */}
      <AnimatePresence>
        {editingPrice && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setEditingPrice(null)}
              className="absolute inset-0 bg-black/40 backdrop-blur-sm"
            />
            <motion.div 
              initial={{ opacity: 0, scale: 0.95, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95, y: 20 }}
              className="relative bg-white w-full max-w-lg rounded-apple shadow-apple overflow-hidden"
            >
              <div className="p-8">
                <div className="flex items-center justify-between mb-8">
                  <div>
                    <h2 className="text-2xl font-semibold text-[#1F292B] tracking-tight">Update Rates</h2>
                    <p className="text-[12px] font-medium text-[#5A6B6E] mt-1">{editingPrice.town}, {editingPrice.province}</p>
                  </div>
                  <button onClick={() => setEditingPrice(null)} className="p-2 hover:bg-[#EEF4F5] rounded-apple-sm transition-colors">
                    <X className="h-6 w-6 text-[#5A6B6E]" />
                  </button>
                </div>

                <form onSubmit={handleUpdatePrice} className="space-y-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1 uppercase tracking-wider">Small (K)</label>
                      <input 
                        type="number"
                        value={editingPrice.small_price}
                        onChange={e => setEditingPrice({...editingPrice, small_price: parseInt(e.target.value)})}
                        className="w-full p-4 bg-[#EEF4F5] rounded-apple-sm border border-[#D5E0E2]/30 focus:bg-white focus:outline-none font-medium transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1 uppercase tracking-wider">Medium (K)</label>
                      <input 
                        type="number"
                        value={editingPrice.medium_price}
                        onChange={e => setEditingPrice({...editingPrice, medium_price: parseInt(e.target.value)})}
                        className="w-full p-4 bg-[#EEF4F5] rounded-apple-sm border border-[#D5E0E2]/30 focus:bg-white focus:outline-none font-medium transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1 uppercase tracking-wider">Large (K)</label>
                      <input 
                        type="number"
                        value={editingPrice.large_price}
                        onChange={e => setEditingPrice({...editingPrice, large_price: parseInt(e.target.value)})}
                        className="w-full p-4 bg-[#EEF4F5] rounded-apple-sm border border-[#D5E0E2]/30 focus:bg-white focus:outline-none font-medium transition-all"
                      />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1 uppercase tracking-wider">Fragile (K)</label>
                      <input 
                        type="number"
                        value={editingPrice.fragile_extra}
                        onChange={e => setEditingPrice({...editingPrice, fragile_extra: parseInt(e.target.value)})}
                        className="w-full p-4 bg-[#EEF4F5] rounded-apple-sm border border-[#D5E0E2]/30 focus:bg-white focus:outline-none font-medium transition-all"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <label className="text-[11px] font-semibold text-[#5A6B6E] ml-1 uppercase tracking-wider">Lead Time</label>
                    <input 
                      type="text"
                      value={editingPrice.estimated_days}
                      onChange={e => setEditingPrice({...editingPrice, estimated_days: e.target.value})}
                      className="w-full p-4 bg-[#EEF4F5] rounded-apple-sm border border-[#D5E0E2]/30 focus:bg-white focus:outline-none font-medium transition-all"
                    />
                  </div>

                  <button 
                    type="submit"
                    disabled={priceUpdating}
                    className="w-full bg-black text-white py-4 rounded-full font-semibold text-[16px] shadow-apple hover:bg-black/90 transition-all flex items-center justify-center active:scale-95"
                  >
                    {priceUpdating ? <Loader2 className="animate-spin h-5 w-5" /> : 'Apply New Rates'}
                  </button>
                </form>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Modals & Overlays */}
        <AnimatePresence>
          {showReceipt && (
            <ShipmentReceipt 
              shipment={showReceipt} 
              onClose={() => setShowReceipt(null)} 
            />
          )}
          
          {createdShipment && (
            <ShipmentReceipt 
              shipment={createdShipment} 
              onClose={() => setCreatedShipment(null)} 
            />
          )}
        </AnimatePresence>
      </div>
  );
}
