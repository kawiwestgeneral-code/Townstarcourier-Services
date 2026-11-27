import React from 'react';
import { Truck, Ship, Plane, Warehouse, ShieldAlert, BadgeCheck, Globe } from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Services() {
  return (
    <div className="bg-white min-h-screen">
      {/* Hero */}
      <section className="pt-14 sm:pt-24 md:pt-32 pb-14 sm:pb-24 px-4 sm:px-6">
        <div className="max-w-5xl mx-auto text-center">
          <h1 className="text-4xl sm:text-5xl md:text-[80px] font-semibold tracking-tight text-[#1F292B] mb-6 sm:mb-8 leading-[1.1]">
            Global logistics <br className="hidden md:block" /> for a local economy.
          </h1>
          <p className="text-lg sm:text-xl md:text-2xl text-[#5A6B6E] max-w-3xl mx-auto font-medium leading-relaxed">
            From overnight documents to industrial heavy-lifting, Townstarcourier Services provides the operational backbone for Southern Africa.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="py-14 sm:py-20 px-4 sm:px-6 bg-[#EEF4F5]">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            <ServiceCard 
              icon={<Truck className="h-8 w-8 text-[#F26D0E]" />}
              title="Road Freight"
              description="Our specialized fleet handles regional and cross-border transport with zero-delay precision."
              features={['Inter-city overnight', 'Bulk transport', 'Temperature control']}
            />
            <ServiceCard 
              icon={<Plane className="h-8 w-8 text-[#F26D0E]" />}
              title="Air Express"
              description="Global air connectivity for time-sensitive cargo, reaching major hubs in record time."
              features={['Next-flight-out', 'Customs clearance', 'Global tracking']}
            />
            <ServiceCard 
              icon={<ShieldAlert className="h-8 w-8 text-[#F26D0E]" />}
              title="Secured Transit"
              description="High-value and sensitive cargo protected by specialized surveillance and armored transport."
              features={['24/7 Monitoring', 'Armed escort', 'Full insurance']}
            />
            <ServiceCard 
              icon={<Warehouse className="h-8 w-8 text-[#F26D0E]" />}
              title="Smart Warehousing"
              description="Strategic storage hubs equipped with automated inventory management and fulfillment."
              features={['Inventory sync', 'Cold storage', 'Distribution']}
            />
            <ServiceCard 
              icon={<BadgeCheck className="h-8 w-8 text-[#F26D0E]" />}
              title="Trade Advisory"
              description="Expert navigational support for regulatory compliance and international shipping laws."
              features={['ZRA Documentation', 'Import/Export', 'Audit logs']}
            />
            <ServiceCard 
              icon={<Globe className="h-8 w-8 text-[#F26D0E]" />}
              title="Port Logistics"
              description="Seamless corridor mapping for sea-to-road transitions through regional gateways."
              features={['Container handling', 'Bulk breaking', 'Final mile']}
            />
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20 sm:py-32 md:py-40 px-4 sm:px-6 bg-white">
        <div className="max-w-4xl mx-auto text-center space-y-8 sm:space-y-10">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight text-[#1F292B]">Ready to move?</h2>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-6">
            <Link to="/register" className="w-full sm:w-auto bg-[#F26D0E] text-white px-10 py-4 rounded-full text-base sm:text-lg font-semibold shadow-apple hover:bg-[#D35906] transition-all active:scale-95 min-h-[48px] inline-flex items-center justify-center">
              Open Account
            </Link>
            <a href="https://wa.me/260970000000" className="text-[#F26D0E] font-semibold text-base sm:text-lg hover:underline min-h-[44px] inline-flex items-center justify-center px-4">
              Speak to an expert &rarr;
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

function ServiceCard({ icon, title, description, features }: { icon: React.ReactNode, title: string, description: string, features: string[] }) {
  return (
    <div className="bg-white p-6 sm:p-10 rounded-[2rem] shadow-sm border border-[#D5E0E2]/30 hover:shadow-apple transition-all group">
      <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#EEF4F5] rounded-2xl flex items-center justify-center mb-6 sm:mb-8 group-hover:scale-110 transition-transform duration-500">
        {icon}
      </div>
      <h3 className="text-xl sm:text-2xl font-semibold text-[#1F292B] mb-3 sm:mb-4">{title}</h3>
      <p className="text-base sm:text-[17px] text-[#5A6B6E] font-medium leading-relaxed mb-6 sm:mb-8">{description}</p>
      <ul className="space-y-3">
        {features.map((f, i) => (
          <li key={i} className="flex items-center text-[14px] font-semibold text-[#1F292B]">
            <div className="w-1 h-1 bg-[#F26D0E] rounded-full mr-3" />
            {f}
          </li>
        ))}
      </ul>
    </div>
  );
}
