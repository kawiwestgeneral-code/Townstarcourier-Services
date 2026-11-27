import React from 'react';
import { Mail, Phone, MapPin, Globe, MessageSquare } from 'lucide-react';

export default function Contact() {
  return (
    <div className="bg-white min-h-screen">
      <section className="pt-14 sm:pt-24 md:pt-32 pb-12 sm:pb-20 px-4 sm:px-6 text-center">
        <div className="max-w-4xl mx-auto">
          <h1 className="text-4xl sm:text-5xl md:text-6xl font-semibold tracking-tight text-[#1F292B] mb-5 sm:mb-8">Get in touch.</h1>
          <p className="text-lg sm:text-xl text-[#5A6B6E] max-w-2xl mx-auto font-medium leading-relaxed">
            Whether you're moving a single parcel or managing a global fleet, we're here to help.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-20 max-w-6xl mx-auto px-4 sm:px-6 mb-16 sm:mb-32">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-16 items-start">
          <div className="space-y-8 sm:space-y-12">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#1F292B] tracking-tight">Main Hub</h2>
            <div className="space-y-6 sm:space-y-8">
              <ContactItem icon={<MapPin className="h-5 w-5" />} title="Address" value="Townstarcourier Services Hub, 12 Tech Blvd, Lusaka, ZM" />
              <ContactItem icon={<Phone className="h-5 w-5" />} title="Phone" value="+260 97 000 0000" />
              <ContactItem icon={<Mail className="h-5 w-5" />} title="Email" value="hello@platinumcourier.com" />
            </div>
          </div>

          <div className="bg-[#EEF4F5] p-6 sm:p-10 md:p-12 rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/30 shadow-apple flex flex-col">
            <h3 className="text-xl sm:text-2xl font-semibold text-[#1F292B] mb-6 sm:mb-10">Direct Message</h3>
            <form className="space-y-4 sm:space-y-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-5">
                <input placeholder="Name" className="bg-white border border-[#D5E0E2]/30 focus:border-[#F26D0E] p-4 rounded-apple-sm w-full font-medium focus:outline-none transition-all" />
                <input placeholder="Email" className="bg-white border border-[#D5E0E2]/30 focus:border-[#F26D0E] p-4 rounded-apple-sm w-full font-medium focus:outline-none transition-all" />
              </div>
              <input placeholder="Subject" className="bg-white border border-[#D5E0E2]/30 focus:border-[#F26D0E] p-4 rounded-apple-sm w-full font-medium focus:outline-none transition-all" />
              <textarea placeholder="How can we help?" rows={4} className="bg-white border border-[#D5E0E2]/30 focus:border-[#F26D0E] p-4 rounded-apple-sm w-full font-medium focus:outline-none transition-all"></textarea>
              <button type="button" className="w-full bg-[#F26D0E] hover:bg-[#D35906] text-white font-semibold py-4 min-h-[48px] rounded-full transition-all active:scale-95 shadow-apple mt-4">Send Message</button>
            </form>
          </div>
        </div>
      </section>
    </div>
  );
}

function ContactItem({ icon, title, value }: { icon: React.ReactNode, title: string, value: string }) {
  return (
    <div className="flex items-start space-x-4 sm:space-x-5">
      <div className="p-3.5 sm:p-4 bg-[#EEF4F5] rounded-apple-sm text-[#1F292B] shadow-sm shrink-0">{icon}</div>
      <div className="min-w-0">
        <p className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{title}</p>
        <p className="text-base sm:text-[17px] font-semibold text-[#1F292B] break-words">{value}</p>
      </div>
    </div>
  );
}
