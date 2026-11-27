import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Truck, Clock, MapPin, Search, AlertCircle, Phone, Info, ChevronRight, Loader2 } from 'lucide-react';
import { motion } from 'motion/react';

interface PricingEntry {
  id: string;
  province: string;
  town: string;
  small_price: number;
  medium_price: number;
  large_price: number;
  fragile_extra: number;
  estimated_days: string;
}

export default function Pricing() {
  const [pricing, setPricing] = useState<PricingEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    fetch('/api/pricing')
      .then(res => res.json())
      .then(data => {
        setPricing(data);
        setLoading(false);
      });
  }, []);

  const filteredPricing = pricing.filter(p => 
    p.town.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.province.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const provinces = Array.from(new Set(pricing.map(p => p.province)));

  return (
    <div className="bg-white min-h-screen">
      {/* Header */}
      <section className="pt-14 sm:pt-24 md:pt-32 pb-12 sm:pb-20 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl sm:text-5xl md:text-[80px] font-semibold tracking-tight text-[#1F292B] mb-5 sm:mb-8 leading-[1.1]">
              Logistics Rates
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-[#5A6B6E] max-w-2xl mx-auto font-medium leading-relaxed">
              Transparent, standard parcel delivery pricing across Zambia.
            </p>
          </motion.div>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-8 sm:py-12 px-4 sm:px-6">
        <div className="max-w-6xl mx-auto">
          {/* Search bar */}
          <div className="flex justify-center mb-12 sm:mb-20">
            <div className="relative w-full max-w-2xl group">
              <Search className="absolute left-5 sm:left-6 top-1/2 -translate-y-1/2 h-5 w-5 text-[#5A6B6E] group-focus-within:text-[#F26D0E] transition-colors" />
              <input 
                type="text" 
                placeholder="Search town or province..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-[#EEF4F5] border border-transparent rounded-full py-4 sm:py-5 pl-13 sm:pl-16 pr-6 sm:pr-8 font-medium text-[#1F292B] focus:bg-white focus:ring-4 focus:ring-[#F26D0E]/5 focus:border-[#D5E0E2]/50 focus:outline-none transition-all shadow-sm"
              />
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center py-20 sm:py-32">
              <Loader2 className="animate-spin h-10 w-10 text-[#F26D0E]" />
            </div>
          ) : (
            <div className="space-y-16 sm:space-y-24">
              {provinces.map(prov => {
                const items = filteredPricing.filter(p => p.province === prov);
                if (items.length === 0) return null;
                return (
                  <div key={prov} className="space-y-6 sm:space-y-10">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D5E0E2]/30 pb-4 sm:pb-6">
                      <h2 className="text-2xl sm:text-3xl font-semibold text-[#1F292B]">{prov}</h2>
                      <span className="text-[12px] sm:text-[13px] font-bold text-[#5A6B6E] uppercase tracking-widest">{items.length} Destinations</span>
                    </div>

                    {/* Mobile Rate Cards */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:hidden">
                      {items.map(item => (
                        <div key={item.id} className="rounded-3xl border border-[#D5E0E2]/40 bg-white p-5 shadow-sm space-y-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2 min-w-0">
                              <MapPin className="h-4 w-4 text-[#F26D0E] shrink-0" />
                              <span className="text-lg font-semibold text-[#1F292B] truncate">{item.town}</span>
                            </div>
                            <div className="flex items-center text-[13px] font-bold text-[#34c759] shrink-0">
                              <Clock className="h-3.5 w-3.5 mr-1.5" />
                              {item.estimated_days}
                            </div>
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#D5E0E2]/20">
                            <div className="bg-[#EEF4F5] rounded-2xl p-2.5 text-center">
                              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E] mb-0.5">Small</span>
                              <span className="text-sm font-bold text-[#1F292B]">K{item.small_price}</span>
                            </div>
                            <div className="bg-[#EEF4F5] rounded-2xl p-2.5 text-center">
                              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#5A6B6E] mb-0.5">Medium</span>
                              <span className="text-sm font-bold text-[#1F292B]">K{item.medium_price}</span>
                            </div>
                            <div className="bg-[#F26D0E]/10 rounded-2xl p-2.5 text-center ring-1 ring-[#F26D0E]/15">
                              <span className="block text-[10px] font-bold uppercase tracking-widest text-[#D35906] mb-0.5">Large</span>
                              <span className="text-sm font-bold text-[#1F292B]">K{item.large_price}</span>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Desktop & Tablet Table */}
                    <div className="hidden md:block overflow-hidden rounded-[2rem] border border-[#D5E0E2]/30 bg-white shadow-sm">
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="bg-[#EEF4F5]">
                              <th className="px-6 lg:px-8 py-5 text-[14px] font-bold text-[#1F292B] uppercase tracking-widest">Destination Hub</th>
                              <th className="px-6 lg:px-8 py-5 text-[14px] font-bold text-[#1F292B] uppercase tracking-widest text-center">Small</th>
                              <th className="px-6 lg:px-8 py-5 text-[14px] font-bold text-[#1F292B] uppercase tracking-widest text-center">Medium</th>
                              <th className="px-6 lg:px-8 py-5 text-[14px] font-bold text-[#1F292B] uppercase tracking-widest text-center">Large</th>
                              <th className="px-6 lg:px-8 py-5 text-[14px] font-bold text-[#1F292B] uppercase tracking-widest text-right">Duration</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-[#D5E0E2]/20">
                            {items.map(item => (
                              <tr key={item.id} className="hover:bg-[#EEF4F5]/50 transition-colors group">
                                <td className="px-6 lg:px-8 py-6">
                                  <div className="flex items-center">
                                    <MapPin className="h-4 w-4 mr-3 text-[#F26D0E] opacity-0 group-hover:opacity-100 transition-opacity" />
                                    <span className="text-[17px] font-semibold text-[#1F292B]">{item.town}</span>
                                  </div>
                                </td>
                                <td className="px-6 lg:px-8 py-6 text-center">
                                  <span className="text-[15px] font-medium text-[#1F292B] bg-[#EEF4F5] px-3 py-1 rounded-full">K{item.small_price}</span>
                                </td>
                                <td className="px-6 lg:px-8 py-6 text-center">
                                  <span className="text-[15px] font-medium text-[#1F292B] bg-[#EEF4F5] px-3 py-1 rounded-full">K{item.medium_price}</span>
                                </td>
                                <td className="px-6 lg:px-8 py-6 text-center">
                                  <span className="text-[17px] font-bold text-[#1F292B] bg-[#F26D0E]/5 px-4 py-1.5 rounded-full ring-1 ring-[#F26D0E]/10">K{item.large_price}</span>
                                </td>
                                <td className="px-6 lg:px-8 py-6 text-right">
                                  <div className="flex items-center justify-end text-[15px] font-bold text-[#34c759]">
                                    <Clock className="h-4 w-4 mr-2" />
                                    {item.estimated_days}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Footer Info */}
      <section className="py-16 sm:py-28 md:py-40 px-4 sm:px-6 bg-[#EEF4F5]">
        <div className="max-w-6xl mx-auto rounded-[2rem] sm:rounded-[3rem] bg-white p-6 sm:p-12 md:p-20 shadow-apple flex flex-col lg:flex-row items-center gap-10 lg:gap-20">
          <div className="flex-1 space-y-6 sm:space-y-8 text-center lg:text-left">
            <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#1F292B]">Need a custom <br className="hidden sm:inline" /> business quote?</h2>
            <p className="text-base sm:text-xl text-[#5A6B6E] font-medium leading-relaxed max-w-xl mx-auto lg:mx-0">
              For bulk shipments or enterprise logistics, contact our business desk for specialized rates and service level agreements.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 pt-2 sm:pt-4 justify-center lg:justify-start">
              <a 
                href="https://wa.me/260970000000"
                className="w-full sm:w-auto bg-[#0B3033] text-white px-8 sm:px-10 py-4 rounded-full font-semibold transition-all active:scale-95 text-center shadow-lg hover:bg-black min-h-[48px] inline-flex items-center justify-center"
              >
                Contact Sales
              </a>
              <Link to="/register" className="text-[#F26D0E] font-semibold text-base sm:text-lg hover:underline inline-flex items-center justify-center min-h-[44px] px-4">
                Create business account &rarr;
              </Link>
            </div>
          </div>
          
          <div className="bg-[#EEF4F5] p-6 sm:p-10 rounded-[2rem] w-full lg:w-1/3 space-y-5 sm:space-y-6">
            <h3 className="text-lg sm:text-xl font-bold text-[#1F292B] uppercase tracking-widest">Pricing Notes</h3>
            <ul className="space-y-4">
              <PricingNote text="Large parcels (15kg+) quoted on volume." />
              <PricingNote text="Fragile fee applies to electronics." />
              <PricingNote text="Times exclude public holidays." />
              <PricingNote text="Insurance included up to K1,000." />
            </ul>
          </div>
        </div>
      </section>
    </div>
  );
}

function PricingNote({ text }: { text: string }) {
  return (
    <li className="flex items-start gap-4 text-[15px] font-medium text-[#5A6B6E]">
      <div className="w-1.5 h-1.5 bg-[#F26D0E] rounded-full mt-2 shrink-0" />
      <span>{text}</span>
    </li>
  );
}
