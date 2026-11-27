import { Link, useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Menu, X, Truck, Languages, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../AuthContext';
import { useLanguage } from '../contexts/LanguageContext';
import { motion, AnimatePresence } from 'motion/react';
import Logo from './Logo';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { lang, setLang, t } = useLanguage();
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const navLinks = [
    { name: t('nav.services'), path: '/services' },
    { name: t('nav.pricing'), path: '/pricing' }
  ];

  return (
    <nav className="bg-[#0B3033] text-white sticky top-0 z-50 border-b border-white/10 shadow-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center h-16 gap-3">
          <div className="flex items-center min-w-0">
            <Link to="/" onClick={() => setIsOpen(false)} className="flex items-center space-x-2 group active:scale-95 transition-transform">
              <Logo size="md" variant="dark" className="max-w-[200px] sm:max-w-none" />
            </Link>
          </div>

          {/* Desktop Nav */}
          <div className="hidden md:flex items-center space-x-2">
            <div className="flex items-center space-x-1 px-4">
              {navLinks.map((link) => {
                const isActive = location.pathname === link.path;
                return (
                  <Link 
                    key={link.path}
                    to={link.path} 
                    className="relative px-4 py-2 group overflow-hidden rounded-full"
                  >
                    <motion.span 
                      className={`relative z-10 text-[12px] font-semibold transition-colors duration-300 ${
                        isActive ? 'text-[#F26D0E]' : 'text-white/90 group-hover:text-[#F26D0E]'
                      }`}
                    >
                      {link.name}
                    </motion.span>
                    {isActive && (
                      <motion.div 
                        layoutId="nav-pill"
                        className="absolute inset-0 bg-white/10 rounded-full"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    {isActive && (
                      <motion.div 
                        layoutId="nav-underline"
                        className="absolute bottom-1 left-4 right-4 h-0.5 bg-[#F26D0E] rounded-full"
                        transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                      />
                    )}
                    <motion.div 
                      className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors"
                      initial={false}
                    />
                  </Link>
                );
              })}
              
              {user && (user.role === 'admin' || user.role === 'manager' || user.role === 'branch_manager') && (
                <Link 
                  to="/admin/fleet" 
                  className="relative px-4 py-2 group rounded-full"
                >
                  <motion.div className={`relative z-10 flex items-center gap-1.5 text-[12px] font-semibold transition-colors duration-300 ${
                    location.pathname === '/admin/fleet' ? 'text-[#F26D0E]' : 'text-white/90 group-hover:text-[#F26D0E]'
                  }`}>
                    <Truck size={13} />
                    Fleet
                  </motion.div>
                  {location.pathname === '/admin/fleet' && (
                    <motion.div 
                      layoutId="nav-pill"
                      className="absolute inset-0 bg-white/10 rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  {location.pathname === '/admin/fleet' && (
                    <motion.div 
                      layoutId="nav-underline"
                      className="absolute bottom-1 left-4 right-4 h-0.5 bg-[#F26D0E] rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                  <motion.div 
                    className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors"
                    initial={false}
                  />
                </Link>
              )}
            </div>
            
            {user ? (
              <div className="flex items-center space-x-4 border-l border-white/15 pl-8 ml-2">
                <Link 
                  to={user.role === 'admin' ? '/admin' : '/dashboard'} 
                  className="text-[12px] font-semibold text-white hover:text-[#F26D0E] transition-colors flex items-center gap-2 group active:scale-95"
                >
                  <motion.div 
                    whileHover={{ scale: 1.1 }}
                    className="w-7 h-7 rounded-full bg-white/15 text-white flex items-center justify-center text-[11px] font-bold group-hover:bg-[#F26D0E] group-hover:text-white transition-all shadow-sm"
                  >
                    {user.name.charAt(0)}
                  </motion.div>
                  <span className="hidden lg:inline">{user.name.split(' ')[0]}</span>
                </Link>
                <button 
                  onClick={handleLogout}
                  className="p-2.5 text-white/70 hover:text-[#F26D0E] hover:bg-white/10 rounded-full transition-all active:scale-90"
                  aria-label="Sign out"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <Link 
                to="/login" 
                className="relative px-5 py-2 group rounded-full overflow-hidden"
              >
                <span className={`relative z-10 text-[12px] font-semibold transition-colors duration-300 ${
                  location.pathname === '/login' ? 'text-[#F26D0E]' : 'text-white/90 group-hover:text-[#F26D0E]'
                }`}>
                  {t('nav.signin')}
                </span>
                {location.pathname === '/login' && (
                  <motion.div 
                    layoutId="nav-pill"
                    className="absolute inset-0 bg-white/10 rounded-full"
                    transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  />
                )}
                {location.pathname === '/login' && (
                  <motion.div 
                    layoutId="nav-underline"
                    className="absolute bottom-1 left-4 right-4 h-0.5 bg-[#F26D0E] rounded-full"
                  />
                )}
                <motion.div 
                  className="absolute inset-0 bg-white/0 group-hover:bg-white/5 transition-colors"
                />
              </Link>
            )}
            
            <div className="relative group ml-2">
              <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-white/10 text-[10px] font-bold text-white hover:bg-white/20 transition-all uppercase tracking-widest active:scale-95">
                <Languages size={13} />
                {lang}
              </button>
              <div className="absolute top-full right-0 mt-2 w-36 bg-white rounded-apple-sm opacity-0 group-hover:opacity-100 pointer-events-none group-hover:pointer-events-auto transition-all transform origin-top-right scale-95 group-hover:scale-100 py-2 shadow-apple border border-[#D5E0E2]">
                {(['en', 'bemba', 'nyanja'] as const).map((l) => (
                  <button
                    key={l}
                    onClick={() => setLang(l)}
                    className={`w-full text-left px-4 py-2 text-[12px] font-medium transition-colors ${lang === l ? 'text-[#F26D0E] bg-[#EEF4F5]' : 'text-[#1F292B] hover:bg-[#EEF4F5]'}`}
                  >
                    {l === 'en' ? 'English' : l === 'bemba' ? 'Bemba' : 'Nyanja'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Mobile menu button */}
          <div className="md:hidden flex items-center shrink-0">
            <button
              type="button"
              onClick={() => setIsOpen(!isOpen)}
              aria-label={isOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={isOpen}
              className="text-white p-2.5 min-w-[44px] min-h-[44px] flex items-center justify-center hover:bg-white/10 rounded-full transition-all active:scale-95"
            >
              {isOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Nav */}
      <AnimatePresence>
        {isOpen && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="md:hidden fixed inset-x-0 bottom-0 top-16 bg-white z-40 overflow-y-auto overscroll-contain"
          >
            <div className="flex flex-col p-6 sm:p-8 pb-12 space-y-1">
              {navLinks.map((link, i) => (
                <motion.div
                  key={link.path}
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: i * 0.1 }}
                >
                  <Link 
                    to={link.path} 
                    onClick={() => setIsOpen(false)} 
                    className="flex justify-between items-center py-4 sm:py-5 min-h-[56px] border-b border-[#D5E0E2]/40 group"
                  >
                    <span className="text-2xl sm:text-[32px] font-semibold text-[#1F292B] group-hover:text-[#F26D0E] transition-colors">{link.name}</span>
                    <ChevronRight className="text-[#D5E0E2] group-hover:text-[#F26D0E] transition-all shrink-0" />
                  </Link>
                </motion.div>
              ))}

              {user && (user.role === 'admin' || user.role === 'manager' || user.role === 'branch_manager') && (
                <motion.div
                  initial={{ x: -20, opacity: 0 }}
                  animate={{ x: 0, opacity: 1 }}
                  transition={{ delay: 0.2 }}
                >
                  <Link 
                    to="/admin/fleet" 
                    onClick={() => setIsOpen(false)} 
                    className="flex justify-between items-center py-4 sm:py-5 min-h-[56px] border-b border-[#D5E0E2]/40 group"
                  >
                    <div className="flex items-center gap-3 sm:gap-4">
                      <Truck size={22} className="text-[#5A6B6E] group-hover:text-[#F26D0E] transition-colors shrink-0" />
                      <span className="text-2xl sm:text-[32px] font-semibold text-[#1F292B] group-hover:text-[#F26D0E] transition-colors">Fleet</span>
                    </div>
                    <ChevronRight className="text-[#D5E0E2] group-hover:text-[#F26D0E] transition-all shrink-0" />
                  </Link>
                </motion.div>
              )}

              <div className="pt-8 flex flex-col space-y-6 sm:space-y-8">
                <motion.div 
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  transition={{ delay: 0.3 }}
                  className="flex flex-wrap items-center justify-between gap-3"
                >
                  <span className="text-[12px] font-bold text-[#5A6B6E] uppercase tracking-widest">Language</span>
                  <div className="flex flex-wrap gap-2 sm:gap-3">
                    {(['en', 'bemba', 'nyanja'] as const).map((l) => (
                      <button 
                        key={l} 
                        onClick={() => setLang(l)}
                        className={`text-[13px] font-bold px-3.5 py-2 min-h-[40px] rounded-full transition-all ${
                          lang === l ? 'bg-[#F26D0E] text-white shadow-sm' : 'bg-[#EEF4F5] text-[#5A6B6E]'
                        }`}
                      >
                        {l.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </motion.div>

                {user ? (
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="flex flex-col space-y-3"
                  >
                    <Link 
                      to={user.role === 'admin' ? '/admin' : '/dashboard'} 
                      onClick={() => setIsOpen(false)}
                      className="w-full py-4 sm:py-5 rounded-[1.5rem] bg-[#0B3033] text-white font-bold text-center text-[17px] active:scale-95 shadow-xl transition-all"
                    >
                      {t('nav.dashboard')}
                    </Link>
                    <button 
                      onClick={() => { handleLogout(); setIsOpen(false); }} 
                      className="w-full py-4 min-h-[48px] text-[#ff3b30] font-bold text-[15px] hover:bg-[#ff3b30]/5 rounded-xl transition-all"
                    >
                      Sign Out
                    </button>
                  </motion.div>
                ) : (
                  <motion.div 
                    initial={{ y: 20, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    transition={{ delay: 0.4 }}
                    className="grid grid-cols-1 gap-3"
                  >
                    <Link to="/register" onClick={() => setIsOpen(false)} className="py-4 sm:py-5 rounded-[1.5rem] bg-[#F26D0E] hover:bg-[#D35906] font-bold text-[17px] text-white text-center shadow-apple active:scale-95 transition-all">{t('nav.join')}</Link>
                    <Link to="/login" onClick={() => setIsOpen(false)} className="py-4 min-h-[48px] font-bold text-[15px] text-[#1F292B] text-center active:scale-95 transition-all">{t('nav.signin')}</Link>
                  </motion.div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
