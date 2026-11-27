import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from "@google/genai";
import { Shipment } from '../types';
import { X, MapPin, Truck, Brain, Navigation, Clock, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface RouteOptimizerProps {
  shipments: Shipment[];
  onClose: () => void;
  onApplyRoute: (optimizedShipments: Shipment[]) => void;
}

export default function RouteOptimizer({ shipments, onClose, onApplyRoute }: RouteOptimizerProps) {
  const [isOptimizing, setIsOptimizing] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  const [optimizedList, setOptimizedList] = useState<Shipment[]>([]);
  const [error, setError] = useState<string | null>(null);

  const runAiOptimization = async () => {
    setIsOptimizing(true);
    setError(null);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const prompt = `
        You are a high-level logistics dispatcher for Townstarcourier Services in Zambia.
        Given the following shipments for today's delivery run, suggest the most efficient sequence.
        
        Consider:
        1. Proximity of towns/provinces.
        2. Typical road conditions in Zambia (e.g., T4 Great East Road, T2 North-South corridor).
        3. Grouping deliveries within the same town/province to minimize backtracking.
        
        Shipments:
        ${shipments.map(s => `- ID: ${s.id}, Destination: ${s.destination}, Province: ${s.province}, Town: ${s.town}, Tracking: ${s.tracking_number}`).join('\n')}
        
        Return your response in JSON format:
        {
          "optimizedSequence": ["id1", "id2", ...],
          "reasoning": "A paragraph explaining the operational plan and logic."
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              optimizedSequence: {
                type: Type.ARRAY,
                items: { type: Type.STRING }
              },
              reasoning: { type: Type.STRING }
            },
            required: ["optimizedSequence", "reasoning"]
          }
        }
      });

      const data = JSON.parse(response.text);
      const sequence = data.optimizedSequence as string[];

      const sorted = sequence
        .map(id => shipments.find(s => s.id === id))
        .filter((s): s is Shipment => !!s);

      const missing = shipments.filter(s => !sequence.includes(s.id));
      const finalResult = [...sorted, ...missing];

      setOptimizedList(finalResult);
      setAiAnalysis(data.reasoning);
    } catch (err) {
      console.error('AI Optimization Error:', err);
      setError("AI was unable to calculate the perfect route at this moment. Our fallback algorithm has been engaged.");
      const fallback = [...shipments].sort((a, b) => (a.town || '').localeCompare(b.town || ''));
      setOptimizedList(fallback);
    } finally {
      setIsOptimizing(false);
    }
  };

  useEffect(() => {
    if (shipments.length > 1) {
      runAiOptimization();
    } else {
      setOptimizedList(shipments);
    }
  }, [shipments]);

  return (
    <div className="fixed inset-0 z-[200] bg-black/40 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6">
      <div className="w-full max-w-2xl bg-white rounded-3xl sm:rounded-[2.5rem] shadow-apple border border-[#D5E0E2]/20 flex flex-col max-h-[92vh] overflow-hidden">
        <div className="p-5 sm:p-8 pb-4">
          <div className="flex justify-between items-center mb-4 sm:mb-6">
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#1F292B]">Optimized Fleet Route</h2>
            <button
              onClick={onClose}
              aria-label="Close route optimizer"
              className="w-10 h-10 bg-[#EEF4F5] rounded-full flex items-center justify-center text-[#5A6B6E] hover:text-[#1F292B] transition-colors shrink-0"
            >
              <X size={18} />
            </button>
          </div>

          <div className="flex items-center gap-4 p-4 bg-[#EEF4F5] rounded-apple-sm mb-4">
            <div className="w-12 h-12 bg-black text-white rounded-apple-sm flex items-center justify-center">
              <Navigation size={24} />
            </div>
            <div>
              <p className="text-[13px] font-bold text-[#1F292B]">{optimizedList.length} Stops</p>
              <p className="text-[11px] text-[#5A6B6E] font-medium">Calculated for maximum uptime</p>
            </div>
          </div>

          {error && (
            <div className="mb-4 p-4 rounded-2xl bg-[#ff9500]/10 text-[#1F292B] flex items-start gap-3 text-[12px] font-medium">
              <AlertCircle size={16} className="text-[#ff9500] shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <AnimatePresence>
            {aiAnalysis && (
              <motion.div
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                className="mb-4 bg-[#EEF4F5] p-5 rounded-2xl border border-[#D5E0E2]/20"
              >
                <div className="flex items-center gap-2 mb-2 text-[#F26D0E]">
                  <Brain size={16} />
                  <span className="text-[10px] font-bold uppercase tracking-widest">AI Logistics Insight</span>
                </div>
                <p className="text-[13px] leading-relaxed text-[#1F292B] font-medium italic">
                  "{aiAnalysis}"
                </p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <div className="flex-grow overflow-y-auto px-5 sm:px-8 space-y-2">
          {isOptimizing ? (
            <div className="py-12 sm:py-16 text-center space-y-4">
              <Truck className="mx-auto text-[#F26D0E] animate-bounce" size={48} />
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#5A6B6E]">Gemini AI is analyzing current fleet data...</p>
            </div>
          ) : (
            optimizedList.map((stop, idx) => (
              <div key={stop.id} className="relative pl-8 pb-6">
                {idx !== optimizedList.length - 1 && (
                  <div className="absolute left-[11px] top-6 bottom-0 w-[2px] bg-[#D5E0E2]/30" />
                )}

                <div className={`absolute left-0 top-1.5 w-6 h-6 rounded-full flex items-center justify-center text-[10px] font-bold ${
                  idx === 0 ? 'bg-[#34c759] text-white shadow-lg' : 'bg-white border-2 border-[#F26D0E] text-[#F26D0E]'
                }`}>
                  {idx + 1}
                </div>

                <div className={`p-4 rounded-2xl border transition-all ${
                  idx === 0 ? 'bg-white shadow-apple border-[#D5E0E2]/10' : 'bg-[#EEF4F5] border-transparent'
                }`}>
                  <div className="flex justify-between items-start gap-2 mb-1">
                    <p className="text-[13px] font-bold text-[#1F292B] truncate min-w-0">{stop.receiver_name}</p>
                    <span className="text-[9px] font-bold text-[#5A6B6E] uppercase shrink-0">{stop.tracking_number}</span>
                  </div>
                  <div className="flex items-start gap-2 text-[#5A6B6E]">
                    <MapPin size={12} className="mt-0.5 shrink-0" />
                    <p className="text-[11px] leading-tight font-medium">{stop.destination}</p>
                  </div>
                  {idx === 0 && (
                    <div className="mt-3 flex items-center gap-2 text-[10px] font-bold uppercase text-[#34c759]">
                      <Clock size={12} />
                      <span>Recommended Start: Now</span>
                    </div>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        <div className="p-5 sm:p-8 border-t border-[#D5E0E2]/20 bg-white">
          <button
            onClick={() => onApplyRoute(optimizedList)}
            disabled={isOptimizing || optimizedList.length === 0}
            className="w-full bg-[#F26D0E] text-white py-4 sm:py-5 rounded-full font-bold text-base sm:text-lg shadow-apple active:scale-95 transition-all disabled:opacity-50"
          >
            Set Active Mission Route
          </button>
          <p className="text-center text-[10px] text-[#5A6B6E] mt-3 sm:mt-4 font-medium uppercase tracking-widest">
            Secured by Platinum Core AI
          </p>
        </div>
      </div>
    </div>
  );
}
