import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Search, Shield, Truck, Clock, Globe, ArrowRight, Package, Calculator, MapPin, CheckCircle2, ChevronRight, Phone } from 'lucide-react';
import { motion } from 'motion/react';
import PriceCalculator from '../components/PriceCalculator';
import { useLanguage } from '../contexts/LanguageContext';

export default function Home() {
  const { t } = useLanguage();
  const [trackingNumber, setTrackingNumber] = useState('');
  const navigate = useNavigate();

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (trackingNumber.trim()) navigate(`/track/${trackingNumber.trim()}`);
  };

  return (
    <div className="flex flex-col min-h-screen bg-white">
      {/* Hero Section */}
      <section className="relative pt-14 sm:pt-24 md:pt-32 pb-14 sm:pb-20 overflow-hidden bg-white">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 relative z-10 text-center">
          <motion.div 
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
          >
            <h1 className="text-4xl sm:text-6xl md:text-[88px] font-semibold tracking-tight text-[#1F292B] mb-5 sm:mb-8 leading-[1.08] sm:leading-[1.05]">
              {t('hero.title')}
            </h1>
            
            <p className="text-lg sm:text-xl md:text-2xl text-[#5A6B6E] font-medium max-w-2xl mx-auto mb-8 sm:mb-12 px-2 sm:px-0">
              {t('hero.subtitle')}
            </p>

            <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6 mb-12 sm:mb-20">
              <Link to="/register" className="w-full sm:w-auto bg-[#F26D0E] hover:bg-[#D35906] text-white px-8 sm:px-10 py-4 rounded-full text-base sm:text-lg font-semibold transition-all active:scale-95 shadow-apple min-h-[48px] inline-flex items-center justify-center">
                {t('nav.join')}
              </Link>
              <Link to="/services" className="text-[#F26D0E] hover:underline text-base sm:text-lg font-semibold inline-flex items-center justify-center min-h-[44px] px-4 group">
                {t('hero.secondary')} <ChevronRight className="h-5 w-5 ml-1 group-hover:translate-x-0.5 transition-transform" />
              </Link>
            </div>

            <div className="max-w-xl mx-auto">
              <p className="text-[12px] sm:text-[14px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3 sm:mb-4">Enter Tracking Number</p>
              <form onSubmit={handleTrack} className="flex items-center p-1.5 bg-[#EEF4F5] rounded-full group transition-all duration-300 focus-within:bg-white focus-within:ring-4 focus-within:ring-[#F26D0E]/10 border border-transparent focus-within:border-[#D5E0E2]/50">
                <input 
                  type="text" 
                  placeholder={t('track.placeholder')}
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  className="min-w-0 flex-1 py-3.5 sm:py-4 px-4 sm:px-8 bg-transparent text-[#1F292B] text-base sm:text-[17px] font-medium focus:outline-none placeholder:text-[#5A6B6E]"
                />
                <button 
                  type="submit" 
                  aria-label="Track Shipment"
                  className="shrink-0 bg-[#0B3033] hover:bg-[#F26D0E] text-white p-3.5 sm:p-4 min-w-[46px] min-h-[46px] rounded-full transition-all active:scale-95 shadow-lg flex items-center justify-center"
                >
                  <ArrowRight className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </form>
            </div>
          </motion.div>
        </div>

        {/* Calculator Visual */}
        <motion.div 
          initial={{ opacity: 0, y: 50 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4, duration: 1, ease: [0.16, 1, 0.3, 1] }}
          className="max-w-5xl mx-auto px-4 sm:px-6 mt-16 sm:mt-24 md:mt-32"
        >
          <PriceCalculator />
        </motion.div>
      </section>

      {/* Benefits Section */}
      <section className="py-16 sm:py-24 md:py-32 bg-[#EEF4F5]">
        <div className="max-w-6xl mx-auto px-5 sm:px-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 sm:gap-12 md:gap-16">
            <motion.div 
              whileHover={{ y: -5 }}
              className="space-y-6 group"
            >
              <div className="h-16 w-16 bg-white rounded-3xl flex items-center justify-center shadow-sm group-hover:shadow-apple transition-all duration-300">
                <Globe className="h-8 w-8 text-[#F26D0E]" />
              </div>
              <h3 className="text-2xl font-semibold text-[#1F292B]">Nationwide Reach</h3>
              <p className="text-[17px] text-[#5A6B6E] font-medium leading-relaxed">From Lusaka to Nakonde, we cover every corner with dedicated local routes.</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -5 }}
              className="space-y-6 group"
            >
              <div className="h-16 w-16 bg-white rounded-3xl flex items-center justify-center shadow-sm group-hover:shadow-apple transition-all duration-300">
                <Shield className="h-8 w-8 text-[#F26D0E]" />
              </div>
              <h3 className="text-2xl font-semibold text-[#1F292B]">Secured Cargo</h3>
              <p className="text-[17px] text-[#5A6B6E] font-medium leading-relaxed">Advanced tracking and comprehensive insurance for peace of mind.</p>
            </motion.div>

            <motion.div 
              whileHover={{ y: -5 }}
              className="space-y-6 group"
            >
              <div className="h-16 w-16 bg-white rounded-3xl flex items-center justify-center shadow-sm group-hover:shadow-apple transition-all duration-300">
                <Clock className="h-8 w-8 text-[#F26D0E]" />
              </div>
              <h3 className="text-2xl font-semibold text-[#1F292B]">Express Speed</h3>
              <p className="text-[17px] text-[#5A6B6E] font-medium leading-relaxed">Overnight deliveries between major capitals ensuring you never stop.</p>
            </motion.div>
          </div>
        </div>
      </section>

      {/* Call to Action */}
      <section className="py-20 sm:py-32 md:py-40 bg-white">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 text-center">
          <h2 className="text-4xl sm:text-5xl md:text-[64px] font-semibold tracking-tight text-[#1F292B] mb-8 sm:mb-12 leading-[1.1]">
            Move with precision.
          </h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            <a 
              href="https://wa.me/260970000000" 
              target="_blank"
              rel="noreferrer"
              className="w-full sm:w-auto bg-[#0B3033] text-white px-8 sm:px-12 py-4 sm:py-5 rounded-full text-base sm:text-lg font-semibold transition-all active:scale-95 shadow-xl hover:bg-[#F26D0E] min-h-[48px] inline-flex items-center justify-center"
            >
              Book via WhatsApp
            </a>
            <Link 
              to="/register" 
              className="text-[#F26D0E] hover:underline text-base sm:text-lg font-semibold inline-flex items-center justify-center min-h-[44px] px-4 group"
            >
              Register account <ChevronRight className="h-5 w-5 ml-1 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
