import { useParams, Link } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { Package, MapPin, Calendar, Clock, ChevronRight, AlertCircle, CheckCircle2, Truck, Box, FileText } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { format } from 'date-fns';
import { Shipment, TrackingUpdate } from '../types';
import ShipmentReceipt from '../components/ShipmentReceipt';
import TrackingSearchBar from '../components/TrackingSearchBar';

export default function Tracking() {
  const { trackingNumber } = useParams();
  const [shipment, setShipment] = useState<Shipment | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(trackingNumber));
  const [isUpdating, setIsUpdating] = useState(false);
  const [isLive, setIsLive] = useState(Boolean(trackingNumber));
  const [lastUpdateId, setLastUpdateId] = useState<string | null>(null);
  const [showReceipt, setShowReceipt] = useState(false);

  useEffect(() => {
    if (!trackingNumber) {
      setShipment(null);
      setError(null);
      setLoading(false);
      setIsLive(false);
      return;
    }

    setIsLive(true);
    let interval: NodeJS.Timeout;

    async function fetchShipment(isInitial = false) {
      try {
        if (isInitial) setLoading(true);
        setIsUpdating(true);
        const res = await fetch(`/api/track/${trackingNumber}`);
        const data = await res.json();
        if (res.ok) {
          if (data.updates && data.updates.length > 0) {
            const latest = data.updates[0];
            if (lastUpdateId && latest.id !== lastUpdateId) {
              // New update received!
              setLastUpdateId(latest.id);
            } else if (!lastUpdateId) {
              setLastUpdateId(latest.id);
            }
          }
          setShipment(data);
          setError(null);
        } else {
          setError(data.error);
          setIsLive(false);
        }
      } catch (err) {
        if (isInitial) setError('Failed to fetch tracking information.');
      } finally {
        if (isInitial) setLoading(false);
        setIsUpdating(false);
      }
    }

    fetchShipment(true);

    // Setup polling every 5 seconds
    interval = setInterval(() => {
      if (isLive && !document.hidden) {
        fetchShipment();
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [trackingNumber, isLive]);

  if (loading) return (
    <div className="min-h-screen bg-[#EEF4F5] py-8 sm:py-16 px-4 sm:px-10">
      <div className="max-w-4xl mx-auto space-y-6 sm:space-y-10">
        {/* Breadcrumb Skeleton */}
        <div className="h-4 w-32 bg-[#D5E0E2]/30 rounded-full animate-pulse" />

        {/* Header Card Skeleton */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 overflow-hidden">
          <div className="bg-[#0B3033] px-5 py-8 sm:px-10 sm:py-12">
            <div className="space-y-6">
              <div className="h-4 w-24 bg-[#F26D0E]/20 rounded-full animate-pulse" />
              <div className="h-10 sm:h-14 w-48 sm:w-64 bg-white/10 rounded-2xl animate-pulse" />
              <div className="flex flex-wrap gap-4">
                <div className="h-6 w-32 bg-white/5 rounded-full animate-pulse" />
                <div className="h-6 w-32 bg-white/5 rounded-full animate-pulse" />
              </div>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-[#D5E0E2]/20">
            <div className="p-6 sm:p-10 space-y-3">
              <div className="h-3 w-16 bg-[#D5E0E2]/30 rounded-full animate-pulse" />
              <div className="h-6 w-32 bg-[#D5E0E2]/50 rounded-lg animate-pulse" />
            </div>
            <div className="p-6 sm:p-10 space-y-3">
              <div className="h-3 w-16 bg-[#D5E0E2]/30 rounded-full animate-pulse" />
              <div className="h-6 w-32 bg-[#D5E0E2]/50 rounded-lg animate-pulse" />
            </div>
          </div>
        </div>

        {/* History Skeleton */}
        <div className="bg-white rounded-apple border border-[#D5E0E2]/20 p-6 sm:p-12 shadow-apple space-y-8 sm:space-y-12">
           <div className="h-8 w-48 bg-[#D5E0E2]/30 rounded-lg animate-pulse mb-6 sm:mb-8" />
           {[1, 2, 3].map(i => (
             <div key={i} className="flex gap-4 sm:gap-10">
                <div className="h-11 w-11 sm:h-14 sm:w-14 bg-[#EEF4F5] rounded-apple-sm animate-pulse shrink-0" />
                <div className="flex-1 space-y-4">
                   <div className="flex justify-between gap-2">
                      <div className="h-5 w-32 bg-[#EEF4F5] rounded-md animate-pulse" />
                      <div className="h-4 w-24 bg-[#EEF4F5] rounded-md animate-pulse" />
                   </div>
                   <div className="h-4 w-full bg-[#EEF4F5] rounded-md animate-pulse" />
                   <div className="h-4 w-2/3 bg-[#EEF4F5] rounded-md animate-pulse" />
                </div>
             </div>
           ))}
        </div>
      </div>
    </div>
  );

  if (!trackingNumber) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-[#EEF4F5]">
      <div className="bg-white p-6 sm:p-12 rounded-[2rem] shadow-apple border border-[#D5E0E2]/30 max-w-xl w-full space-y-6">
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-[#EEF4F5] text-[#F26D0E] flex items-center justify-center mx-auto mb-3">
            <Package className="h-7 w-7" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F292B] tracking-tight">Track Your Parcel</h1>
          <p className="text-sm sm:text-base text-[#5A6B6E] font-medium">
            Type your tracking code or tap the microphone to speak your tracking number.
          </p>
        </div>

        <TrackingSearchBar />
      </div>
    </div>
  );

  if (error || !shipment) return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 sm:p-6 bg-[#EEF4F5]">
      <div className="bg-white p-6 sm:p-12 rounded-apple shadow-apple border border-[#D5E0E2]/20 text-center max-w-lg w-full space-y-6">
        <div>
          <AlertCircle className="h-16 w-16 sm:h-20 sm:w-20 text-[#ff3b30] mx-auto mb-5" />
          <h2 className="text-2xl sm:text-3xl font-semibold text-[#1F292B] tracking-tight mb-2">Tracking Not Found</h2>
          <p className="text-[#5A6B6E] font-medium">
            We couldn't find any shipment matching tracking number: <span className="font-semibold text-[#1F292B] break-all">{trackingNumber}</span>
          </p>
        </div>

        <div className="text-left">
          <TrackingSearchBar initialValue={trackingNumber || ''} compact />
        </div>

        <Link 
          to="/" 
          className="inline-flex items-center justify-center bg-[#EEF4F5] text-[#1F292B] hover:bg-[#0B3033] hover:text-white px-7 py-3.5 min-h-[44px] rounded-full text-sm font-semibold transition-all active:scale-95"
        >
          Back to Home
        </Link>
      </div>
    </div>
  );

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'delivered': return <CheckCircle2 className="text-[#34c759] h-6 w-6" />;
      case 'in_transit': return <Truck className="text-[#F26D0E] h-6 w-6" />;
      case 'picked_up': return <Box className="text-[#ff9500] h-6 w-6" />;
      default: return <Clock className="text-[#5A6B6E] h-6 w-6" />;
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

  const proofImages = parseProofImages(shipment.delivery_proof_image);

  return (
    <div className="bg-[#EEF4F5] min-h-screen py-8 sm:py-16 px-4 sm:px-10">
      <div className="max-w-4xl mx-auto">
        <div className="flex items-center space-x-2 text-[11px] text-[#5A6B6E] mb-5 sm:mb-6 font-bold uppercase tracking-widest">
          <Link to="/" className="hover:text-[#F26D0E] transition-colors py-1">Home</Link>
          <ChevronRight className="h-3 w-3" />
          <span className="text-[#1F292B]">Tracking Detail</span>
        </div>

        {/* Voice & Text Tracking Lookup Bar */}
        <div className="mb-6 sm:mb-8">
          <TrackingSearchBar initialValue={trackingNumber || ''} compact />
        </div>

        {/* Header Dashboard Card */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 overflow-hidden mb-6 sm:mb-10">
          <div className="bg-[#0B3033] text-white px-5 py-8 sm:px-10 sm:py-12 relative overflow-hidden">
            <div className="absolute top-0 right-0 w-64 h-64 bg-[#F26D0E]/20 blur-[100px] rounded-full" />
            <div className="relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 sm:gap-8">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3 mb-4">
                  <span className="text-[#F26D0E] text-[12px] font-bold uppercase tracking-widest block">Parcel Identifier</span>
                  {isLive && (
                    <div className="flex items-center space-x-2 bg-white/10 px-3 py-1 rounded-full border border-white/10">
                      <span className="relative flex h-2 w-2">
                        <span className={`absolute inline-flex h-full w-full rounded-full bg-[#34c759] opacity-75 ${isUpdating ? 'animate-ping' : ''}`}></span>
                        <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34c759]"></span>
                      </span>
                      <span className="text-[10px] font-bold uppercase tracking-widest text-[#34c759]">
                        {isUpdating ? 'Synchronizing...' : 'Live Pulse'}
                      </span>
                    </div>
                  )}
                </div>
                <h1 className="text-3xl sm:text-4xl md:text-5xl font-semibold tracking-tight break-all">{shipment.tracking_number}</h1>
                <div className="mt-5 sm:mt-8 flex flex-wrap items-center gap-x-6 sm:gap-x-8 gap-y-3">
                  <div className="flex items-center space-x-2.5">
                    <MapPin className="h-4 w-4 text-[#5A6B6E] shrink-0" />
                    <span className="text-[15px] font-medium text-[#D5E0E2]">{shipment.destination}</span>
                  </div>
                  <div className="flex items-center space-x-2.5">
                    <Calendar className="h-4 w-4 text-[#5A6B6E] shrink-0" />
                    <span className="text-[15px] font-medium text-[#D5E0E2]">Est. {shipment.estimated_delivery || 'Calculating...'}</span>
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-3 w-full md:w-auto shrink-0">
                <div className="bg-[#F26D0E] px-6 sm:px-10 py-3.5 sm:py-4 rounded-full text-center shadow-apple active:scale-95 transition-all">
                  <span className="text-[10px] font-bold uppercase tracking-widest block mb-1 opacity-80">Live Status</span>
                  <span className="text-lg sm:text-xl font-semibold uppercase tracking-tight">{shipment.status.replace('_', ' ')}</span>
                </div>
                <button 
                  onClick={() => setShowReceipt(true)}
                  className="bg-white/10 backdrop-blur-md border border-white/20 px-6 sm:px-10 py-3.5 rounded-full text-center shadow-sm hover:bg-white/20 transition-all flex items-center justify-center gap-2 min-h-[44px]"
                >
                  <FileText size={16} />
                  <span className="text-[12px] font-bold uppercase tracking-widest">Download Receipt</span>
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-[#D5E0E2]/20">
            <div className="p-6 sm:p-10">
              <h3 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3 sm:mb-4">Origin Hub</h3>
              <p className="text-lg sm:text-xl font-semibold text-[#1F292B] mb-1 break-words">{shipment.sender_name}</p>
              <p className="text-[15px] text-[#5A6B6E] font-medium break-words">{shipment.origin}</p>
            </div>
            <div className="p-6 sm:p-10">
              <h3 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-3 sm:mb-4">Final Destination</h3>
              <p className="text-lg sm:text-xl font-semibold text-[#1F292B] mb-1 break-words">{shipment.receiver_name}</p>
              <p className="text-[15px] text-[#5A6B6E] font-medium break-words">{shipment.destination}</p>
            </div>
          </div>
        </div>

        {/* Proof of Delivery Section */}
        {shipment.status === 'delivered' && (
          <motion.div 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-white rounded-[2rem] sm:rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 overflow-hidden mb-6 sm:mb-10"
          >
            <div className="bg-[#34c759]/5 px-5 py-6 sm:px-10 sm:py-10 border-b border-[#34c759]/10 flex items-center justify-between gap-4">
              <div>
                <h2 className="text-xl sm:text-2xl font-semibold text-[#1F292B] tracking-tight">Proof of Delivery</h2>
                <p className="text-[#5A6B6E] font-medium text-[14px] mt-1">Confirmed shipment hand-over</p>
              </div>
              <CheckCircle2 size={32} className="text-[#34c759] shrink-0" />
            </div>

            <div className="p-5 sm:p-10">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8 sm:gap-10">
                {/* Images */}
                <div className="space-y-4">
                  <h4 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest flex items-center">
                    <Box size={14} className="mr-2" /> Delivery Photos
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {proofImages.length > 0 ? proofImages.map((img, idx) => (
                      <div key={idx} className="aspect-square rounded-apple overflow-hidden border border-[#D5E0E2]/30 group cursor-zoom-in">
                        <img src={img} alt="Delivery Proof" className="w-full h-full object-cover transition-transform group-hover:scale-110" />
                      </div>
                    )) : (
                      <div className="col-span-2 py-10 bg-[#EEF4F5] rounded-apple flex items-center justify-center border border-dashed border-[#D5E0E2]">
                         <p className="text-[12px] font-medium text-[#5A6B6E]">No photos provided</p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Signature */}
                <div className="space-y-4">
                  <h4 className="text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest flex items-center">
                    <FileText size={14} className="mr-2" /> Digital Signature
                  </h4>
                  <div className="aspect-video relative rounded-apple border border-[#D5E0E2]/30 bg-[#EEF4F5] flex items-center justify-center p-4 sm:p-6">
                    {shipment.delivery_proof_signature ? (
                      <img src={shipment.delivery_proof_signature} alt="Recipient Signature" className="max-h-full max-w-full object-contain mix-blend-multiply" />
                    ) : (
                      <p className="text-[12px] font-medium text-[#5A6B6E]">No signature captured</p>
                    )}
                  </div>
                  <div className="flex items-center justify-center pt-2">
                    <p className="text-[12px] font-bold text-[#1F292B] uppercase tracking-widest">Signee: Verified Recipient</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        <div className="bg-white rounded-apple border border-[#D5E0E2]/20 p-5 sm:p-8 md:p-12 shadow-apple">
          <div className="mb-8 sm:mb-14">
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#1F292B] tracking-tight">
              Journey History
            </h2>
          </div>

          <div className="space-y-8 sm:space-y-12 relative before:absolute before:inset-0 before:ml-5 before:md:ml-7 before:w-px before:bg-[#D5E0E2]">
            {shipment.updates?.map((update, index) => (
              <motion.div 
                key={update.id}
                initial={{ opacity: 0, x: -10 }}
                animate={{ 
                  opacity: 1, 
                  x: 0,
                  backgroundColor: update.id === lastUpdateId ? ['rgba(0, 113, 227, 0.05)', 'rgba(0, 113, 227, 0)'] : 'rgba(255, 255, 255, 0)'
                }}
                transition={{ 
                  delay: index * 0.1,
                  backgroundColor: { duration: 2, repeat: update.id === lastUpdateId ? 2 : 0 }
                }}
                className={`relative flex gap-4 sm:gap-6 md:gap-10 p-3 sm:p-5 -m-2 sm:-m-5 rounded-apple transition-colors ${update.id === lastUpdateId ? 'bg-[#F26D0E]/5' : ''}`}
              >
                <div className={`relative z-10 flex h-11 w-11 md:h-14 md:w-14 shrink-0 items-center justify-center rounded-apple-sm shadow-sm border ${index === 0 ? 'bg-black border-black text-white' : 'bg-white border-[#D5E0E2]/30 text-[#5A6B6E]'}`}>
                  {getStatusIcon(update.status)}
                </div>
                <div className="flex-1 min-w-0 pb-2 sm:pb-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-2 gap-1 sm:gap-2">
                    <h4 className={`text-base sm:text-[17px] font-semibold tracking-tight uppercase ${index === 0 ? 'text-[#1F292B]' : 'text-[#5A6B6E]'}`}>
                      {update.status.replace('_', ' ')}
                    </h4>
                    <span className="text-[12px] font-medium text-[#5A6B6E] tracking-wider">
                      {format(new Date(update.timestamp), 'MMM dd | HH:mm')}
                    </span>
                  </div>
                  <p className="text-[#1F292B] font-semibold text-[14px] sm:text-[15px] mb-1 flex items-center">
                    <MapPin className="h-3.5 w-3.5 mr-1.5 text-[#F26D0E] shrink-0" /> <span className="break-words">{update.location}</span>
                  </p>
                  <p className="text-[#1F292B] text-[14px] sm:text-[15px] leading-relaxed font-medium break-words">
                    {update.description}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
      <AnimatePresence>
        {showReceipt && shipment && (
          <ShipmentReceipt 
            shipment={shipment} 
            onClose={() => setShowReceipt(false)} 
          />
        )}
      </AnimatePresence>
    </div>
  );
}
