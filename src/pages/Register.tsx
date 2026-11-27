import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Lock, Loader2, ArrowRight } from 'lucide-react';

export default function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    try {
      const res = await fetch('/api/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password }),
      });
      const data = await res.json();
      if (res.ok) {
        navigate('/login');
      } else {
        setError(data.error || 'Registration failed');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left Column: Visual Side */}
      <div className="hidden lg:flex w-1/2 bg-black relative overflow-hidden flex-col justify-between p-16">
        <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1590602847861-f357a9332bbc?ixlib=rb-1.2.1&auto=format&fit=crop&w=2000&q=80')] opacity-40 bg-cover bg-center mix-blend-multiply" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/40 to-black/80" />
        
        <div className="relative z-10">
          <Link to="/" className="text-2xl font-bold tracking-tight text-white italic">
            Town<span className="text-[#F26D0E]">star</span>
          </Link>
        </div>

        <div className="relative z-10 max-w-md">
          <h2 className="text-5xl font-semibold text-white tracking-tight leading-[1.1] mb-6">
            Scale your supply chain today.
          </h2>
          <p className="text-white/60 font-medium text-lg leading-relaxed">
            Join the elite network of Zambian businesses leveraging Townstarcourier Services for optimized dispatching and tracking.
          </p>
        </div>

        <div className="relative z-10 flex items-center space-x-6">
           <div className="flex bg-white/5 backdrop-blur-xl p-4 rounded-apple-sm border border-white/10">
             <div className="flex -space-x-2 mr-4">
               {[5, 6, 7].map(i => (
                 <div key={i} className="w-8 h-8 rounded-full border-2 border-white/20 bg-gray-800 overflow-hidden">
                   <img src={`https://i.pravatar.cc/150?u=${i}`} alt="user" className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                 </div>
               ))}
             </div>
             <p className="text-white/80 font-medium text-[11px] leading-snug">Trusted by top<br/>local exporters</p>
           </div>
        </div>
      </div>

      {/* Right Column: Auth Side */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-5 sm:p-8 bg-white relative">
        <div className="max-w-md w-full py-6 sm:py-0">
          <div className="lg:hidden text-center mb-8 sm:mb-12">
            <h1 className="text-2xl font-bold tracking-tight text-black italic">
              Town<span className="text-[#F26D0E]">star</span>
            </h1>
          </div>

          <div className="mb-8 sm:mb-10 text-center lg:text-left">
            <h1 className="text-2xl sm:text-3xl font-semibold text-[#1F292B] mb-1 tracking-tight">Create your account</h1>
            <p className="text-[#5A6B6E] font-medium text-base sm:text-[17px]">Join the logistics network.</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-4 bg-[#ff3b30]/5 rounded-apple-sm text-[#ff3b30] text-[15px] font-medium flex items-center">
                <Lock className="h-4 w-4 mr-3" />
                {error}
              </div>
            )}
            
            <div className="space-y-5">
              <div className="group">
                <label className="block text-[12px] font-semibold text-[#5A6B6E] mb-1.5 ml-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#5A6B6E] group-focus-within:text-black transition-colors" />
                  <input 
                    type="text" 
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-[#EEF4F5] border-2 border-transparent focus:border-[#F26D0E]/20 focus:bg-white rounded-apple-sm focus:outline-none font-medium transition-all text-[#1F292B] placeholder:text-[#5A6B6E]/50"
                    placeholder="Mwansa Kapwepwe"
                  />
                </div>
              </div>

              <div className="group">
                <label className="block text-[12px] font-semibold text-[#5A6B6E] mb-1.5 ml-1">Email</label>
                <div className="relative">
                  <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#5A6B6E] group-focus-within:text-black transition-colors" />
                  <input 
                    type="email" 
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-[#EEF4F5] border-2 border-transparent focus:border-[#F26D0E]/20 focus:bg-white rounded-apple-sm focus:outline-none font-medium transition-all text-[#1F292B] placeholder:text-[#5A6B6E]/50"
                    placeholder="name@business.zm"
                  />
                </div>
              </div>

              <div className="group">
                <label className="block text-[12px] font-semibold text-[#5A6B6E] mb-1.5 ml-1">Password</label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-[#5A6B6E] group-focus-within:text-black transition-colors" />
                  <input 
                    type="password" 
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-12 pr-4 py-4 bg-[#EEF4F5] border-2 border-transparent focus:border-[#F26D0E]/20 focus:bg-white rounded-apple-sm focus:outline-none font-medium transition-all text-[#1F292B] placeholder:text-[#5A6B6E]/50"
                    placeholder="Min. 8 characters"
                  />
                </div>
              </div>
            </div>

            <div className="py-2">
              <label className="flex items-start cursor-pointer">
                <input type="checkbox" required className="mt-1 w-5 h-5 rounded-md border-gray-200 text-[#F26D0E] focus:ring-[#F26D0E]/10" />
                <span className="ml-3 text-[13px] font-medium text-[#5A6B6E] leading-relaxed">
                  I agree to the <span className="text-[#D35906] hover:underline cursor-pointer">Terms of Service</span> and <span className="text-[#D35906] hover:underline cursor-pointer">Data Protection Policy</span>.
                </span>
              </label>
            </div>

            <button 
              type="submit" 
              disabled={isLoading}
              className="w-full bg-[#F26D0E] hover:bg-[#F26D0E]/90 text-white font-semibold py-4 rounded-full transition-all shadow-apple active:scale-98 flex items-center justify-center text-[17px] group"
            >
              {isLoading ? <Loader2 className="animate-spin h-5 w-5" /> : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1.5 transition-transform" />
                </>
              )}
            </button>
          </form>
          
          <div className="mt-10 text-center pt-8 border-t border-[#D5E0E2]/30">
            <p className="text-[#5A6B6E] font-medium">
              Already in the Network? <Link to="/login" className="text-[#D35906] font-semibold ml-2 hover:underline">Sign in instead</Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
