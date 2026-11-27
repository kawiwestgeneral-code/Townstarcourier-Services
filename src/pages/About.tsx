import React from 'react';
import { Shield, FastForward, Users, Globe } from 'lucide-react';
import { motion } from 'motion/react';

export default function About() {
  return (
    <div className="bg-white min-h-screen">
      <section className="pt-14 sm:pt-24 md:pt-32 pb-12 sm:pb-24 px-4 sm:px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
          >
            <h1 className="text-4xl sm:text-5xl md:text-7xl font-semibold tracking-tight text-[#1F292B] mb-6 sm:mb-8 leading-[1.1]">
              Moving the world, <br className="hidden sm:inline" />one hub at a time.
            </h1>
            <p className="text-lg sm:text-xl md:text-2xl text-[#5A6B6E] max-w-3xl mx-auto font-medium leading-relaxed">
              Townstarcourier Services was founded in 2026 to bridge the gap between physical cargo and digital intelligence. We're building the operating system for modern commerce.
            </p>
          </motion.div>
        </div>
      </section>

      <section className="py-12 sm:py-24 max-w-6xl mx-auto px-4 sm:px-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 sm:gap-20 items-center">
          <div className="space-y-6 sm:space-y-8">
            <h2 className="text-3xl sm:text-4xl font-semibold text-[#1F292B] tracking-tight">Our Mission</h2>
            <p className="text-[#5A6B6E] text-base sm:text-lg leading-relaxed font-medium">
              We don't just deliver parcels; we deliver possibilities. Our mission is to democratize sophisticated logistics technology, making the same tools used by fortune 500 companies available to everyone, from small entrepreneurs to major manufacturers.
            </p>
            <div className="grid grid-cols-2 gap-6 sm:gap-12 pt-4">
              <div className="space-y-2">
                <p className="text-4xl sm:text-5xl font-semibold text-[#1F292B]">24h</p>
                <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Max Dispatch Cycle</p>
              </div>
              <div className="space-y-2">
                <p className="text-4xl sm:text-5xl font-semibold text-[#F26D0E]">0%</p>
                <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Emission Goal 2030</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
            <AboutFeature icon={<Shield className="h-6 w-6" />} text="Secure Handling" />
            <AboutFeature icon={<FastForward className="h-6 w-6" />} text="Rapid Transit" />
            <AboutFeature icon={<Users className="h-6 w-6" />} text="Human Approach" />
            <AboutFeature icon={<Globe className="h-6 w-6" />} text="Global Network" />
          </div>
        </div>
      </section>
    </div>
  );
}

function AboutFeature({ icon, text }: { icon: React.ReactNode, text: string }) {
  return (
    <div className="bg-[#EEF4F5] p-6 sm:p-10 rounded-apple flex flex-col items-center text-center transition-all hover:bg-white hover:shadow-apple border border-transparent hover:border-[#D5E0E2]/30">
      <div className="text-[#1F292B] mb-4 sm:mb-6">{icon}</div>
      <p className="font-semibold text-[15px] text-[#1F292B]">{text}</p>
    </div>
  );
}
