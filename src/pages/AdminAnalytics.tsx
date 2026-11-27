import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../AuthContext';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, AreaChart, Area, PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  TrendingUp, Users, Package, MapPin, DollarSign, ArrowUpRight, ArrowDownRight, 
  Calendar, Filter, RefreshCcw, LayoutDashboard, ChevronRight, FileText, Download,
  CheckCircle, Clock, AlertTriangle, Database, Brain, Info
} from 'lucide-react';
import { AnalyticsSummary } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Link, useNavigate } from 'react-router-dom';
import { GoogleGenAI } from "@google/genai";

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    const formattedDate = label && !isNaN(Date.parse(label)) 
      ? new Date(label).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
      : label;

    return (
      <div className="bg-white/95 backdrop-blur-md border border-[#D5E0E2]/30 p-4 rounded-2xl shadow-apple text-[#1F292B] font-sans min-w-[180px]">
        <p className="text-[10px] font-bold uppercase tracking-[0.1em] text-[#5A6B6E] mb-2">{formattedDate}</p>
        <div className="space-y-1.5">
          {payload.map((entry: any, index: number) => (
            <div key={index} className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color || entry.fill }} />
                <span className="text-[12px] font-medium text-[#1F292B]">{entry.name}</span>
              </div>
              <span className="text-[13px] font-bold tabular-nums">
                {entry.name.toLowerCase().includes('revenue') || entry.name.toLowerCase().includes('profit') 
                  ? `K ${entry.value.toLocaleString()}` 
                  : entry.value.toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

const COLORS = ['#F26D0E', '#34c759', '#ff9500', '#ff3b30', '#8e8e93', '#af52de'];

export default function AdminAnalytics() {
  const { token, logout } = useAuth();
  const navigate = useNavigate();
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [locations, setLocations] = useState<any[]>([]);
  const [trends, setTrends] = useState<{ daily: any[], monthly: any[] }>({ daily: [], monthly: [] });
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'30d' | '90d' | 'all'>('30d');
  const [trendingView, setTrendingView] = useState<'daily' | 'monthly'>('daily');
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [generatingInsight, setGeneratingInsight] = useState(false);

  const provinceData = useMemo(() => {
    const map = new Map<string, number>();
    locations.forEach(loc => {
      const current = map.get(loc.province) || 0;
      map.set(loc.province, current + loc.revenue);
    });
    return Array.from(map.entries()).map(([province, revenue]) => ({
      province,
      revenue
    })).sort((a, b) => b.revenue - a.revenue);
  }, [locations]);

  const handleExportSQL = async () => {
    try {
      const response = await fetch('/api/admin/export/sql', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        const blob = await response.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = 'platinum_courier_dump.sql';
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
      }
    } catch (err) {
      console.error('Export failed:', err);
    }
  };

  const fetchData = async (rangeOverride?: string) => {
    const range = rangeOverride || timeRange;
    setLoading(true);
    try {
      const headers = { 'Authorization': `Bearer ${token}` };
      const [sumRes, locRes, trendRes] = await Promise.all([
        fetch(`/api/admin/analytics/summary?range=${range}`, { headers }),
        fetch(`/api/admin/analytics/locations?range=${range}`, { headers }),
        fetch(`/api/admin/analytics/trends?range=${range}`, { headers })
      ]);

      if (sumRes.status === 401 || locRes.status === 401 || trendRes.status === 401) {
        logout();
        navigate('/login');
        return;
      }

      if (sumRes.ok) setSummary(await sumRes.json());
      if (locRes.ok) setLocations(await locRes.json());
      if (trendRes.ok) setTrends(await trendRes.json());
    } catch (err) {
      console.error('Failed to fetch analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const [structuredInsights, setStructuredInsights] = useState<{
    predictions: { label: string; value: string; detail: string }[];
    efficiencies: { title: string; score: number; observation: string }[];
    strategy: string[];
    riskFactor: string;
  } | null>(null);

  const generateAIInsight = async () => {
    if (!summary || !locations.length) return;
    setGeneratingInsight(true);
    try {
      const ai = new GoogleGenAI({ apiKey: (window as any).process?.env?.GEMINI_API_KEY || '' });
      const prompt = `
        You are a Logistics Revenue Strategist for Townstarcourier Services, Zambia.
        Context: Current operational data for the past ${timeRange}.
        
        Metrics:
        - Total Revenue: K${summary.total_revenue}
        - Total Profit: K${summary.total_profit} (Margin: ${((summary.total_profit/summary.total_revenue)*100).toFixed(1)}%)
        - Volume: ${summary.total_shipments} shipments.
        - Performance: ${summary.delivered_parcels} delivered vs ${summary.failed_deliveries} failed.
        - Geographic Concentration: ${locations.slice(0, 5).map(l => `${l.town} in ${l.province} (K${l.revenue})`).join(', ')}

        Task: Analyze these metrics and provide a strategic intelligence report in JSON format.
        
        JSON Structure:
        {
          "predictions": [
            { "label": "Next Month Revenue", "value": "estimated K amount", "detail": "1-sentence reason" },
            { "label": "Peak Demand Sector", "value": "Province/Town", "detail": "reasoning" }
          ],
          "efficiencies": [
            { "title": "Fleet Utilization", "score": 0-100, "observation": "brief note" },
            { "title": "Route Profitability", "score": 0-100, "observation": "brief note" }
          ],
          "strategy": ["bullet point 1", "bullet point 2", "bullet point 3"],
          "riskFactor": "A critical risk identified (e.g. failed deliveries at X%)"
        }
      `;

      const response = await ai.models.generateContent({
        model: "gemini-3-flash-preview",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        }
      });

      const data = JSON.parse(response.text);
      setStructuredInsights(data);
      setAiInsight(data.strategy.join('\n'));
    } catch (err) {
       console.error(err);
       setAiInsight("AI Engine offline. Please check API configuration.");
    } finally {
      setGeneratingInsight(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [token, timeRange]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#EEF4F5] flex items-center justify-center">
        <div className="flex flex-col items-center">
          <RefreshCcw className="h-10 w-10 text-[#F26D0E] animate-spin mb-4" />
          <p className="text-[#5A6B6E] font-semibold tracking-wider text-[11px]">Aggregating Intelligence...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#EEF4F5] p-4 sm:p-6 md:p-10 text-[#1F292B]">
      <div className="max-w-7xl mx-auto space-y-6 sm:space-y-10">
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-5 sm:gap-6">
          <div>
            <div className="flex items-center gap-2 text-[11px] font-bold text-[#F26D0E] uppercase tracking-widest mb-2">
              <LayoutDashboard size={14} />
              <span>Intelligence Center</span>
            </div>
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-semibold text-[#1F292B] tracking-tight">Townstarcourier Services <span className="text-[#F26D0E]">Analytics</span></h1>
            <p className="text-[#5A6B6E] text-[14px] sm:text-[15px] font-medium mt-1 tracking-tight">Performance metrics and financial intelligence</p>
          </div>
          <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
            <div className="flex bg-white border border-[#D5E0E2]/30 p-1 rounded-full shadow-apple">
              {[
                { id: '30d', label: '30D' },
                { id: '90d', label: '90D' },
                { id: 'all', label: 'ALL' }
              ].map((range) => (
                <button
                  key={range.id}
                  onClick={() => setTimeRange(range.id as any)}
                  className={`px-4 sm:px-5 py-2 min-h-[38px] rounded-full text-[11px] font-bold transition-all ${
                    timeRange === range.id 
                      ? 'bg-[#F26D0E] text-white shadow-lg' 
                      : 'text-[#5A6B6E] hover:text-[#1F292B]'
                  }`}
                >
                  {range.label}
                </button>
              ))}
            </div>
            <Link to="/admin" className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-white border border-[#D5E0E2]/30 px-5 sm:px-6 py-3 min-h-[44px] rounded-full text-[14px] font-semibold text-[#1F292B] hover:bg-[#EEF4F5] transition-all shadow-apple">
              <Package size={16} /> Shipments
            </Link>
            <button onClick={() => fetchData()} aria-label="Refresh analytics" className="p-3 min-w-[44px] min-h-[44px] flex items-center justify-center bg-white border border-[#D5E0E2]/30 rounded-apple-sm hover:bg-[#EEF4F5] transition-all text-[#5A6B6E] shadow-sm">
              <RefreshCcw size={20} />
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 sm:gap-6">
          {[
            { label: 'Revenue', value: `K ${summary?.total_revenue?.toLocaleString()}`, icon: DollarSign, color: 'blue', trend: '+12.5%' },
            { label: 'Profit', value: `K ${summary?.total_profit?.toLocaleString()}`, icon: TrendingUp, color: 'emerald', trend: '+8.2%' },
            { label: 'Shipments', value: summary?.total_shipments?.toString(), icon: Package, color: 'indigo', trend: '+15.1%' },
            { label: 'Success', value: summary?.delivered_parcels?.toString(), icon: CheckCircle, color: 'green', trend: '94% Rate' },
            { label: 'Pending', value: summary?.pending_deliveries?.toString(), icon: Clock, color: 'amber', trend: 'Active' },
            { label: 'Failed', value: summary?.failed_deliveries?.toString(), icon: AlertTriangle, color: 'red', trend: 'Critical' },
          ].map((stat, i) => (
            <motion.div 
              key={stat.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="bg-white p-5 sm:p-8 rounded-apple border border-[#D5E0E2]/20 shadow-apple hover:shadow-apple-hover transition-all group"
            >
              <div className={`p-3 rounded-apple-sm w-fit mb-3 sm:mb-4 transition-colors ${
                stat.color === 'blue' ? 'bg-[#F26D0E]/10 text-[#F26D0E]' :
                stat.color === 'emerald' ? 'bg-[#34c759]/10 text-[#34c759]' :
                stat.color === 'indigo' ? 'bg-indigo-50 text-indigo-600' :
                stat.color === 'green' ? 'bg-[#34c759]/10 text-[#34c759]' :
                stat.color === 'amber' ? 'bg-[#ff9500]/10 text-[#ff9500]' :
                'bg-[#ff3b30]/10 text-[#ff3b30]'
              }`}>
                <stat.icon size={20} />
              </div>
              <p className="text-[10px] font-bold text-[#5A6B6E] uppercase tracking-widest mb-1">{stat.label}</p>
              <h3 className="text-lg sm:text-xl font-semibold text-[#1F292B] tracking-tight mb-1 truncate">{stat.value || '0'}</h3>
              <p className="text-[11px] font-bold text-[#34c759] flex items-center gap-1">
                <ArrowUpRight size={10} /> {stat.trend}
              </p>
            </motion.div>
          ))}
        </div>

        {/* AI Strategic Command Center */}
        <div className="bg-[#0B3033] rounded-[2rem] sm:rounded-[2.5rem] p-5 sm:p-8 md:p-10 shadow-apple border border-white/5 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-full h-full bg-gradient-to-br from-[#F26D0E]/10 to-transparent pointer-events-none" />
          
          <div className="relative z-10">
            <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-6 sm:gap-8 mb-8 sm:mb-12">
              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
                <div className="w-14 h-14 sm:w-16 sm:h-16 bg-[#F26D0E] rounded-[1.25rem] sm:rounded-[1.5rem] flex items-center justify-center shadow-lg shadow-[#F26D0E]/40 shrink-0">
                  <Brain size={28} className="text-white sm:w-8 sm:h-8" />
                </div>
                <div>
                  <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white mb-1">Strategic Command Center</h3>
                  <p className="text-white/50 text-[14px] sm:text-[15px] font-medium">Predictive modeling & operational intelligence engine</p>
                </div>
              </div>
              <button 
                onClick={generateAIInsight}
                disabled={generatingInsight}
                className="w-full lg:w-auto bg-white text-[#1F292B] px-8 sm:px-10 py-4 sm:py-5 min-h-[48px] rounded-full text-[15px] font-bold hover:bg-[#EEF4F5] transition-all flex items-center justify-center gap-3 shadow-apple active:scale-95 disabled:opacity-50"
              >
                {generatingInsight ? <RefreshCcw size={18} className="animate-spin" /> : <TrendingUp size={18} />}
                {structuredInsights ? 'Refresh Analytics' : 'Initiate AI Scan'}
              </button>
            </div>

            <AnimatePresence mode="wait">
              {structuredInsights ? (
                <motion.div 
                  key="insights-grid"
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-6"
                >
                  {/* Predictions Column */}
                  <div className="xl:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-6">
                    {structuredInsights.predictions.map((p, i) => (
                      <div key={i} className="bg-white/5 backdrop-blur-md border border-white/10 p-8 rounded-[2rem] hover:bg-white/10 transition-colors group">
                        <p className="text-[10px] font-bold text-white/40 uppercase tracking-[0.2em] mb-4">{p.label}</p>
                        <h4 className="text-3xl font-bold text-white mb-4 tracking-tighter">{p.value}</h4>
                        <div className="flex items-start gap-2 text-white/70">
                          <Info size={14} className="mt-0.5 shrink-0 text-[#F26D0E]" />
                          <p className="text-[13px] font-medium leading-relaxed italic">"{p.detail}"</p>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Efficiency / Risk Bento Block */}
                  <div className="bg-gradient-to-br from-[#1F292B] to-black border border-white/10 p-8 rounded-[2rem] space-y-8">
                     <div className="flex items-center justify-between mb-2">
                        <span className="text-[10px] font-bold text-white/40 uppercase tracking-widest">Efficiency Benchmark</span>
                        <div className="flex items-center gap-1 text-[#34c759]">
                           <TrendingUp size={12} />
                           <span className="text-[10px] font-bold">LIVE</span>
                        </div>
                     </div>
                     
                     <div className="space-y-6">
                        {structuredInsights.efficiencies.map((e, i) => (
                          <div key={i}>
                             <div className="flex justify-between items-center mb-2">
                                <span className="text-[13px] font-bold text-white">{e.title}</span>
                                <span className="text-[13px] font-bold text-[#F26D0E]">{e.score}%</span>
                             </div>
                             <div className="h-1.5 w-full bg-white/10 rounded-full overflow-hidden">
                                <motion.div 
                                  initial={{ width: 0 }}
                                  animate={{ width: `${e.score}%` }}
                                  className="h-full bg-[#F26D0E]"
                                  transition={{ duration: 1, delay: i * 0.2 }}
                                />
                             </div>
                             <p className="text-[11px] text-white/50 mt-2 font-medium">{e.observation}</p>
                          </div>
                        ))}
                     </div>
                  </div>

                  {/* Operational Risk Card */}
                  <div className="bg-[#ff3b30]/10 border border-[#ff3b30]/20 p-8 rounded-[2rem] flex flex-col justify-between">
                     <div>
                        <div className="flex items-center gap-2 text-[#ff3b30] mb-4">
                           <AlertTriangle size={20} />
                           <span className="text-[10px] font-bold uppercase tracking-widest">Critical Alert</span>
                        </div>
                        <h4 className="text-xl font-bold text-white tracking-tight mb-4 leading-tight">Operational Anomaly Detected</h4>
                        <p className="text-white/70 text-[14px] font-medium leading-relaxed">
                           {structuredInsights.riskFactor}
                        </p>
                     </div>
                     <button className="mt-8 py-3 rounded-full bg-[#ff3b30] text-white text-[12px] font-bold uppercase tracking-widest active:scale-95 transition-all">
                        Execute Mitigation
                     </button>
                  </div>

                  {/* Strategic Roadmap (Wide) */}
                  <div className="xl:col-span-4 bg-white p-6 sm:p-10 rounded-[2rem] mt-4">
                     <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 sm:gap-6 mb-6 sm:mb-8">
                        <div>
                           <h4 className="text-lg sm:text-xl font-bold text-[#1F292B] tracking-tight">AI Strategic Roadmap</h4>
                           <p className="text-[#5A6B6E] text-[13px] font-medium italic">Gemini Advanced Operational Directives</p>
                        </div>
                        <div className="px-4 py-1.5 bg-[#F26D0E]/10 text-[#F26D0E] text-[11px] font-black rounded-full uppercase">Priority Execution List</div>
                     </div>
                     
                     <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-8">
                        {structuredInsights.strategy.map((s, i) => (
                          <div key={i} className="flex gap-4 p-5 sm:p-6 bg-[#EEF4F5] rounded-3xl group hover:bg-[#F26D0E] transition-all duration-300">
                             <div className="w-10 h-10 shrink-0 rounded-2xl bg-white flex items-center justify-center text-[14px] font-black text-[#1F292B] group-hover:scale-110 transition-transform">
                                {i + 1}
                             </div>
                             <p className="text-[14px] font-semibold text-[#1F292B] leading-relaxed group-hover:text-white transition-colors">
                                {s}
                             </p>
                          </div>
                        ))}
                     </div>
                  </div>
                </motion.div>
              ) : (
                <motion.div 
                  key="insight-placeholder"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  className="py-20 text-center space-y-6"
                >
                   <div className="w-20 h-20 bg-white/5 rounded-full flex items-center justify-center mx-auto border border-white/10">
                      <Database className="text-white/20" size={32} />
                   </div>
                   <div className="max-w-md mx-auto">
                      <p className="text-white/40 text-[15px] font-medium leading-relaxed">
                         Platinum Core AI is ready to audit your logistics data. Click start to perform a deep-layer strategic analysis.
                      </p>
                   </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
          {/* Status Distribution */}
          <div className="bg-white p-5 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple flex flex-col items-center">
            <div className="w-full mb-6 sm:mb-8">
              <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Status Distribution</h3>
              <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">Network health overview</p>
            </div>
            <div className="h-[280px] sm:h-[350px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip content={<CustomTooltip />} />
                  <Pie
                    data={[
                      { name: 'Delivered', value: summary?.delivered_parcels || 0 },
                      { name: 'In Transit', value: summary?.in_transit_deliveries || 0 },
                      { name: 'Pending', value: summary?.pending_deliveries || 0 },
                      { name: 'Exception', value: summary?.failed_deliveries || 0 },
                    ]}
                    cx="50%"
                    cy="50%"
                    innerRadius={70}
                    outerRadius={95}
                    paddingAngle={5}
                    dataKey="value"
                    animationDuration={1500}
                  >
                    {[0,1,2,3].map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={['#34c759', '#F26D0E', '#ff9500', '#ff3b30'][index]} stroke="none" />
                    ))}
                  </Pie>
                  <Legend 
                    verticalAlign="bottom" 
                    height={36}
                    content={(props) => (
                      <div className="flex flex-wrap justify-center gap-x-4 sm:gap-x-6 gap-y-2 mt-4">
                        {props.payload?.map((entry: any, index: number) => (
                          <div key={index} className="flex items-center gap-2">
                            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                            <span className="text-[10px] font-bold uppercase tracking-widest text-[#1F292B]">{entry.value}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Revenue per Province */}
          <div className="bg-white p-5 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple">
            <div className="flex justify-between items-center mb-6 sm:mb-10">
              <div>
                <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Revenue per Province</h3>
                <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">Provincial Market Share</p>
              </div>
              <Database size={24} className="text-[#D5E0E2] shrink-0" />
            </div>
            <div className="h-[280px] sm:h-[350px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={provinceData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" horizontal={true} vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                  <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} tickFormatter={(val) => `K${val >= 1000 ? (val/1000).toFixed(0) + 'k' : val}`} />
                  <YAxis dataKey="province" type="category" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#1F292B' }} width={80} />
                  <Tooltip cursor={{ fill: '#EEF4F5', opacity: 0.5 }} content={<CustomTooltip />} />
                  <Bar 
                    name="Revenue"
                    dataKey="revenue" 
                    fill="#af52de" 
                    radius={[0, 8, 8, 0]} 
                    barSize={20}
                    animationDuration={1500}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Revenue Trend */}
          <div className="lg:col-span-2 bg-white p-5 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6 sm:mb-10">
              <div>
                <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Financial Trajectory</h3>
                <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">Revenue vs Profit Growth</p>
              </div>
              <div className="flex bg-[#EEF4F5] p-1 rounded-apple-sm">
                <button 
                  onClick={() => setTrendingView('daily')}
                  className={`px-4 sm:px-5 py-2 text-[11px] font-bold rounded-apple-sm transition-all ${
                    trendingView === 'daily' ? 'bg-white shadow-sm text-[#1F292B]' : 'text-[#5A6B6E] hover:text-[#1F292B]'
                  }`}
                >
                  DAILY
                </button>
                <button 
                  onClick={() => setTrendingView('monthly')}
                  className={`px-4 sm:px-5 py-2 text-[11px] font-bold rounded-apple-sm transition-all ${
                    trendingView === 'monthly' ? 'bg-white shadow-sm text-[#1F292B]' : 'text-[#5A6B6E] hover:text-[#1F292B]'
                  }`}
                >
                  MONTHLY
                </button>
              </div>
            </div>
            <div className="h-[250px] sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendingView === 'daily' ? trends.daily : trends.monthly} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#F26D0E" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#F26D0E" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#34c759" stopOpacity={0.15}/>
                      <stop offset="95%" stopColor="#34c759" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                  <XAxis 
                    dataKey={trendingView === 'daily' ? 'date' : 'month'} 
                    axisLine={false} 
                    tickLine={false} 
                    tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }}
                    tickFormatter={(val) => {
                      if (trendingView === 'monthly') {
                        const [year, month] = val.split('-');
                        const date = new Date(parseInt(year), parseInt(month) - 1);
                        return date.toLocaleDateString('en-GB', { month: 'short', year: '2-digit' });
                      }
                      const date = new Date(val);
                      return date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
                    }}
                    minTickGap={30}
                  />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} tickFormatter={(val) => `K${val >= 1000 ? (val/1000).toFixed(0) + 'k' : val}`} />
                  <Tooltip content={<CustomTooltip />} />
                  <Legend 
                    verticalAlign="top" 
                    align="right" 
                    iconType="circle"
                    content={(props) => {
                      const { payload } = props;
                      return (
                        <div className="flex gap-6 mb-6">
                          {payload?.map((entry: any, index: number) => (
                            <div key={index} className="flex items-center gap-2">
                              <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: entry.color }} />
                              <span className="text-[10px] font-bold uppercase tracking-widest text-[#1F292B]">{entry.value}</span>
                            </div>
                          ))}
                        </div>
                      );
                    }}
                  />
                  <Area 
                    name="Revenue"
                    type="monotone" 
                    dataKey="revenue" 
                    stroke="#F26D0E" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorRev)" 
                    activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                    animationDuration={1500}
                  />
                  <Area 
                    name="Profit"
                    type="monotone" 
                    dataKey="profit" 
                    stroke="#34c759" 
                    strokeWidth={3} 
                    fillOpacity={1} 
                    fill="url(#colorProfit)" 
                    activeDot={{ r: 6, stroke: '#fff', strokeWidth: 2 }}
                    animationDuration={1500}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Regional Performance (Cities) */}
          <div className="bg-white p-5 sm:p-8 md:p-10 rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple">
            <div className="flex justify-between items-center mb-6 sm:mb-10">
              <div>
                <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Top Cities</h3>
                <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">Revenue by Town</p>
              </div>
              <MapPin size={24} className="text-[#D5E0E2] shrink-0" />
            </div>
            <div className="h-[250px] sm:h-[300px]">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={locations.slice(0, 8)} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#D5E0E2" strokeOpacity={0.3} />
                  <XAxis dataKey="town" axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 10, fontWeight: 600, fill: '#5A6B6E' }} tickFormatter={(val) => `K${val >= 1000 ? (val/1000).toFixed(0) + 'k' : val}`} />
                  <Tooltip cursor={{ fill: '#EEF4F5', opacity: 0.5 }} content={<CustomTooltip />} />
                  <Bar 
                    name="Revenue"
                    dataKey="revenue" 
                    fill="#F26D0E" 
                    radius={[8, 8, 0, 0]} 
                    barSize={24}
                    animationDuration={1500}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Data Table */}
        <div className="bg-white rounded-[2rem] sm:rounded-[2.5rem] border border-[#D5E0E2]/20 shadow-apple overflow-hidden">
          <div className="p-6 sm:p-10 border-b border-[#D5E0E2]/20 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 sm:gap-6">
            <div>
              <h3 className="text-xl font-semibold text-[#1F292B] tracking-tight">Profit Breakdown</h3>
              <p className="text-[#5A6B6E] text-[11px] font-bold uppercase tracking-widest">Unit profitability analysis per route</p>
            </div>
            <button 
              onClick={handleExportSQL}
              className="w-full sm:w-auto justify-center bg-black text-white px-6 sm:px-8 py-3.5 min-h-[44px] rounded-full text-[13px] font-semibold flex items-center gap-2 hover:opacity-90 transition-all shadow-apple active:scale-95"
            >
              <Download size={16} /> SQL Export (XAMPP)
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left">
              <thead>
                <tr className="bg-[#EEF4F5]/50 border-b border-[#D5E0E2]/20">
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Province</th>
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Town / Route</th>
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest text-center">Shipments</th>
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Revenue</th>
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest">Profit</th>
                  <th className="px-5 sm:px-8 py-4 sm:py-5 text-[11px] font-bold text-[#5A6B6E] uppercase tracking-widest text-right">Margin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D5E0E2]/10">
                {locations.map((loc, i) => (
                  <tr key={i} className="hover:bg-[#EEF4F5]/50 transition-all cursor-default text-[#1F292B]">
                    <td className="px-8 py-6">
                      <span className="text-[11px] font-bold text-[#F26D0E] bg-[#F26D0E]/10 px-3 py-1.5 rounded-apple-sm uppercase">{loc.province}</span>
                    </td>
                    <td className="px-8 py-6 font-semibold text-[14px]">{loc.town}</td>
                    <td className="px-8 py-6 font-medium text-center text-[14px]">{loc.shipments}</td>
                    <td className="px-8 py-6 font-semibold text-[14px]">K {loc.revenue?.toLocaleString()}</td>
                    <td className="px-8 py-6 font-semibold text-[#34c759] text-[14px]">K {loc.profit?.toLocaleString()}</td>
                    <td className="px-8 py-6 text-right">
                      <span className="text-[12px] font-bold text-[#5A6B6E]">
                        {((loc.profit / loc.revenue) * 100).toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}

