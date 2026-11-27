import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, Briefcase, Building2, Truck, User, Package, ArrowRight, Loader2, Search, Globe } from 'lucide-react';
import { useAuth } from '../AuthContext';
import Logo from '../components/Logo';

interface DemoAccount {
  id: string;
  roleLabel: string;
  description: string;
  email: string;
  password: string;
  redirect: string;
  icon: React.ReactNode;
}

const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: 'admin',
    roleLabel: 'System Admin',
    description: 'Full access to shipments, fleet, branches, pricing, users, and analytics.',
    email: 'admin@townstarcourier.com',
    password: 'admin123',
    redirect: '/admin',
    icon: <Shield className="h-5 w-5 text-[#F26D0E]" />,
  },
  {
    id: 'manager',
    roleLabel: 'Operations Manager',
    description: 'Oversee hub dispatch flow, regional branches, and driver assignments.',
    email: 'manager@townstarcourier.com',
    password: 'admin123',
    redirect: '/manager',
    icon: <Briefcase className="h-5 w-5 text-[#F26D0E]" />,
  },
  {
    id: 'branch',
    roleLabel: 'Branch Manager',
    description: 'Manage branch parcels, assign local drivers, and track branch metrics.',
    email: 'branch@townstarcourier.com',
    password: 'admin123',
    redirect: '/branch-manager',
    icon: <Building2 className="h-5 w-5 text-[#F26D0E]" />,
  },
  {
    id: 'driver',
    roleLabel: 'Fleet Driver',
    description: 'View active dispatch runs, update delivery status, and capture POD.',
    email: 'driver1@townstarcourier.com',
    password: 'admin123',
    redirect: '/driver',
    icon: <Truck className="h-5 w-5 text-[#F26D0E]" />,
  },
  {
    id: 'customer',
    roleLabel: 'Customer Portal',
    description: 'Track active deliveries, review shipment history, and download receipts.',
    email: 'customer1@townstarcourier.com',
    password: 'admin123',
    redirect: '/my-account',
    icon: <User className="h-5 w-5 text-[#F26D0E]" />,
  },
];

const SAMPLE_TRACKING = [
  { code: 'LF-B8C2D4E1', route: 'Kitwe → Livingstone', status: 'In Transit' },
  { code: 'LF-A1X2Y3Z4', route: 'Lusaka → Kabwe', status: 'Out for Delivery' },
  { code: 'LF-77F8A2D9', route: 'Lusaka → Kitwe', status: 'Delivered' },
];

export default function DemoPortal() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [loadingRole, setLoadingRole] = useState<string | null>(null);
  const [error, setError] = useState('');

  const handleQuickLogin = async (account: DemoAccount) => {
    setError('');
    setLoadingRole(account.id);
    try {
      const res = await fetch('/api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: account.email, password: account.password }),
      });
      const data = await res.json();
      if (res.ok) {
        login(data.token, data.user);
        navigate(account.redirect);
      } else {
        setError(data.error || 'Could not sign in to demo account.');
      }
    } catch {
      setError('Unable to reach server. Please try again.');
    } finally {
      setLoadingRole(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#EEF4F5] py-8 sm:py-12 px-4 sm:px-6 lg:px-10">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header Card */}
        <div className="bg-[#0B3033] text-white rounded-3xl p-6 sm:p-10 shadow-apple border border-white/10">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-3">
              <Logo size="md" variant="dark" />
              <h1 className="text-2xl sm:text-4xl font-semibold tracking-tight pt-2">
                Client Preview &amp; Role Access
              </h1>
              <p className="text-white/75 text-sm sm:text-base max-w-2xl leading-relaxed">
                Explore Townstarcourier Services across every portal with one click. All dashboards are preloaded with sample routes, fleet units, and live shipments.
              </p>
            </div>
            <Link
              to="/"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 bg-[#F26D0E] hover:bg-[#D35906] text-white font-semibold px-6 py-3.5 rounded-full transition-all shrink-0 min-h-[48px]"
            >
              <Globe className="h-4 w-4" />
              Public Homepage
            </Link>
          </div>
        </div>

        {error && (
          <div className="p-4 bg-[#ff3b30]/10 border border-[#ff3b30]/30 text-[#ff3b30] rounded-2xl text-sm font-semibold">
            {error}
          </div>
        )}

        {/* Role Quick-Launch Grid */}
        <div className="space-y-4">
          <h2 className="text-lg sm:text-xl font-semibold text-[#1F292B] px-1">
            Launch Portal by Role
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
            {DEMO_ACCOUNTS.map((acc) => (
              <div
                key={acc.id}
                className="bg-white rounded-2xl p-6 border border-[#D5E0E2] shadow-sm flex flex-col justify-between gap-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="w-11 h-11 rounded-xl bg-[#EEF4F5] flex items-center justify-center shrink-0">
                      {acc.icon}
                    </div>
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[#5A6B6E] bg-[#EEF4F5] px-3 py-1 rounded-full">
                      {acc.id}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-[#1F292B]">{acc.roleLabel}</h3>
                    <p className="text-sm text-[#5A6B6E] mt-1 leading-relaxed">{acc.description}</p>
                  </div>
                  <div className="bg-[#EEF4F5] rounded-xl p-3 text-xs space-y-1">
                    <p className="text-[#5A6B6E] truncate">
                      Email: <span className="font-semibold text-[#1F292B]">{acc.email}</span>
                    </p>
                    <p className="text-[#5A6B6E]">
                      Password: <span className="font-semibold text-[#1F292B]">{acc.password}</span>
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={loadingRole !== null}
                  onClick={() => handleQuickLogin(acc)}
                  className="w-full min-h-[46px] bg-[#0B3033] hover:bg-[#F26D0E] text-white font-semibold rounded-full px-5 py-3 text-sm transition-all flex items-center justify-center gap-2 disabled:opacity-60"
                >
                  {loadingRole === acc.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <>
                      <span>Open {acc.roleLabel}</span>
                      <ArrowRight className="h-4 w-4" />
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Live Tracking Numbers & Public Pages */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-white rounded-2xl p-6 border border-[#D5E0E2] space-y-4">
            <div className="flex items-center gap-2.5">
              <Package className="h-5 w-5 text-[#F26D0E]" />
              <h2 className="text-lg font-semibold text-[#1F292B]">Sample Tracking Numbers</h2>
            </div>
            <div className="space-y-2.5">
              {SAMPLE_TRACKING.map((item) => (
                <Link
                  key={item.code}
                  to={`/track/${item.code}`}
                  className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-[#EEF4F5] hover:bg-[#F26D0E]/10 transition-colors min-h-[48px]"
                >
                  <div className="min-w-0">
                    <p className="font-bold text-sm text-[#1F292B]">{item.code}</p>
                    <p className="text-xs text-[#5A6B6E] truncate">{item.route}</p>
                  </div>
                  <span className="text-xs font-semibold text-[#D35906] shrink-0 flex items-center gap-1">
                    {item.status} <Search className="h-3.5 w-3.5" />
                  </span>
                </Link>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl p-6 border border-[#D5E0E2] space-y-4">
            <h2 className="text-lg font-semibold text-[#1F292B]">Customer Website Pages</h2>
            <p className="text-sm text-[#5A6B6E]">
              Jump directly to any public-facing page to test responsive layouts, rate calculators, and inquiries.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              {[
                { label: 'Home & Calculator', to: '/' },
                { label: 'Services', to: '/services' },
                { label: 'Pricing Table', to: '/pricing' },
                { label: 'About Us', to: '/about' },
                { label: 'Contact Form', to: '/contact' },
                { label: 'Standard Sign In', to: '/login' },
              ].map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="flex items-center justify-between px-4 py-3 rounded-xl bg-[#EEF4F5] hover:bg-[#0B3033] hover:text-white text-sm font-semibold text-[#1F292B] transition-colors min-h-[44px]"
                >
                  <span className="truncate">{link.label}</span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 ml-2" />
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
