import React, { useState, useEffect, useRef } from 'react';
import { useStore } from '@/store/useStore';
import {
  Flame,
  Trophy,
  Users,
  UserCheck,
  BarChart2,
  MessageSquare,
  Shield,
  LogOut,
  LogIn,
  UserPlus,
  Menu,
  X,
  ChevronDown,
  Wallet,
  Zap,
  ShieldCheck,
  User as UserIcon,
  Plus
} from 'lucide-react';

const TICKER_SYMBOLS = [
  { symbol: 'EURUSD', label: 'EUR/USD', defaultBid: 1.0850, defaultChange: '+0.14%' },
  { symbol: 'BTCUSD', label: 'BTC/USD', defaultBid: 68450.0, defaultChange: '+2.18%' },
  { symbol: 'US100', label: 'US100', defaultBid: 19800.0, defaultChange: '+0.62%' },
  { symbol: 'XAUUSD', label: 'GOLD', defaultBid: 2735.0, defaultChange: '+0.45%' },
  { symbol: 'ETHUSD', label: 'ETH/USD', defaultBid: 3480.0, defaultChange: '+1.85%' },
  { symbol: 'GBPUSD', label: 'GBP/USD', defaultBid: 1.2920, defaultChange: '-0.08%' },
];

export const Navbar: React.FC = () => {
  const {
    user,
    wallet,
    quotes,
    activeTab,
    setActiveTab,
    setAuthModalOpen,
    setWalletModalOpen,
    setSelectedProfileUsername,
    logout
  } = useStore();

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isAdmin = Boolean(
    user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.email === 'witlydurosier@gmail.com')
  );

  // Close profile dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setProfileDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleNavClick = (tab: any) => {
    setActiveTab(tab);
    setMobileMenuOpen(false);
    setProfileDropdownOpen(false);
  };

  return (
    <header className="sticky top-0 z-50 w-full select-none bg-white/95 backdrop-blur-md border-b border-slate-200/90 shadow-sm transition">
      {/* ── Top Micro-Ticker Tape (Clean Light Fintech) ── */}
      <div className="w-full bg-slate-50/90 border-b border-slate-200/70 px-3 sm:px-6 py-1.5 flex items-center justify-between text-[11px] font-mono text-slate-600 overflow-hidden">
        {/* Left: Live status badge */}
        <div className="flex items-center gap-2 flex-shrink-0 mr-4">
          <span className="flex h-2 w-2 relative">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
          </span>
          <span className="font-extrabold text-emerald-600 text-[10px] tracking-wider uppercase">
            Cotations Live
          </span>
          <span className="hidden lg:inline text-slate-300">|</span>
          <span className="hidden lg:inline text-[10px] text-slate-400 font-sans">
            Saison 1 Esports 🇭🇹 • Arène Ouverte
          </span>
        </div>

        {/* Center: Live Quotes Ribbon */}
        <div className="flex items-center gap-4 sm:gap-6 overflow-x-auto no-scrollbar py-0.5 flex-1 justify-start sm:justify-center">
          {TICKER_SYMBOLS.map((item) => {
            const currentQuote = quotes[item.symbol];
            const bidPrice = currentQuote ? currentQuote.bid : item.defaultBid;
            const isForex = item.symbol.includes('USD') && !item.symbol.includes('BTC') && !item.symbol.includes('ETH');
            const precision = isForex ? 5 : 2;
            const isPositive = !item.defaultChange.startsWith('-');

            return (
              <div
                key={item.symbol}
                onClick={() => handleNavClick('trading')}
                className="flex items-center gap-1.5 cursor-pointer hover:text-slate-900 transition flex-shrink-0"
                title={`Cliquer pour analyser ${item.label} sur le graphique`}
              >
                <span className="font-bold text-slate-700">{item.label}</span>
                <span className="text-slate-900 font-extrabold">{bidPrice.toFixed(precision)}</span>
                <span
                  className={`text-[10px] font-extrabold px-1 rounded ${
                    isPositive ? 'text-emerald-700 bg-emerald-50' : 'text-red-700 bg-red-50'
                  }`}
                >
                  {item.defaultChange}
                </span>
              </div>
            );
          })}
        </div>

        {/* Right: Anti-Cheat / Integrity Indicator */}
        <div className="hidden md:flex items-center gap-1.5 flex-shrink-0 text-[10px] text-slate-500 ml-4 font-sans font-medium">
          <ShieldCheck className="w-3.5 h-3.5 text-red-600" />
          <span>Arbitrage 100% Automatisé</span>
        </div>
      </div>

      {/* ── Main Navigation Bar ── */}
      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16 sm:h-[68px]">
          {/* Logo & Platform Name */}
          <div
            className="flex items-center gap-3 cursor-pointer group"
            onClick={() => handleNavClick('tournaments')}
          >
            {/* Red Squircle Logo */}
            <div className="relative">
              <div className="w-10 h-10 rounded-xl bg-red-600 flex items-center justify-center shadow-md shadow-red-200 border border-red-500 group-hover:bg-red-700 transition">
                <Flame className="w-5 h-5 text-white animate-pulse" />
              </div>
              <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-emerald-500 border-2 border-white rounded-full" />
            </div>

            {/* Platform Title */}
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 font-sans">
                  VAN<span className="text-red-600">TEX</span>
                </span>
                <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-red-50 text-red-600 border border-red-200 tracking-widest font-mono">
                  PRO
                </span>
              </div>
              <span className="block text-[9px] font-bold uppercase tracking-widest text-slate-400 font-mono -mt-0.5">
                Esports Trading League
              </span>
            </div>
          </div>

          {/* Center Navigation Links (Clean Floating Light Pills) */}
          <nav className="hidden lg:flex items-center space-x-1 bg-slate-100/80 border border-slate-200/80 p-1 rounded-xl shadow-xs">
            <button
              onClick={() => handleNavClick('tournaments')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'tournaments'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Trophy className="w-3.5 h-3.5" />
              <span>Tournois</span>
            </button>

            <button
              onClick={() => handleNavClick('trading')}
              className={`relative flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'trading'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Flame className="w-3.5 h-3.5 text-red-600" />
              <span>Arène Live</span>
              <span className="relative flex h-1.5 w-1.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                <span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-red-600" />
              </span>
            </button>

            <button
              onClick={() => handleNavClick('teams')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'teams'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Écuries</span>
            </button>

            <button
              onClick={() => handleNavClick('mercato')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'mercato'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <UserCheck className="w-3.5 h-3.5" />
              <span>Mercato</span>
            </button>

            <button
              onClick={() => handleNavClick('rankings')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'rankings'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <BarChart2 className="w-3.5 h-3.5" />
              <span>Classements</span>
            </button>

            <button
              onClick={() => handleNavClick('community')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider transition ${
                activeTab === 'community'
                  ? 'bg-white text-red-600 shadow-sm border border-slate-200/80'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
              }`}
            >
              <MessageSquare className="w-3.5 h-3.5" />
              <span>Social</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => handleNavClick('admin')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-extrabold uppercase tracking-wider transition ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white shadow-sm'
                    : 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                }`}
              >
                <Shield className="w-3.5 h-3.5 text-red-600" />
                <span>Console Arbitre</span>
              </button>
            )}
          </nav>

          {/* Right Area: Wallet Balances & User Profile (Desktop & Mobile) */}
          <div className="flex items-center gap-2 sm:gap-3">
            {user ? (
              <>
                {/* Candle & Transfer Coin Wallet Pill */}
                <div className="flex items-center bg-slate-50 border border-slate-200 rounded-xl p-1 shadow-xs font-mono">
                  {/* Candle Balance */}
                  <button
                    onClick={() => setWalletModalOpen(true)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 transition"
                    title="Solde de Candles - Cliquer pour recharger"
                  >
                    <Flame className="w-3.5 h-3.5 text-red-600 animate-pulse" />
                    <span className="text-xs font-extrabold">
                      {wallet?.candle_balance?.toLocaleString('en-US') || 0}
                    </span>
                    <span className="text-[10px] text-red-500 font-bold hidden sm:inline">C</span>
                    <Plus className="w-3 h-3 text-red-600 hidden sm:inline" />
                  </button>

                  {/* Transfer Coins Balance */}
                  <button
                    onClick={() => setWalletModalOpen(true)}
                    className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 text-slate-700 hover:text-slate-900 transition"
                    title="Solde de Transfer Coins (Mercato)"
                  >
                    <Zap className="w-3.5 h-3.5 text-amber-500" />
                    <span className="text-xs font-bold">
                      {wallet?.transfer_coin_balance?.toLocaleString('en-US') || 0}
                    </span>
                    <span className="text-[10px] text-slate-400">TC</span>
                  </button>
                </div>

                {/* Profile Avatar & Dropdown */}
                <div className="relative" ref={dropdownRef}>
                  <button
                    onClick={() => setProfileDropdownOpen(!profileDropdownOpen)}
                    className="flex items-center gap-2 p-1 sm:px-2.5 sm:py-1.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 hover:border-slate-300 transition"
                  >
                    <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center font-extrabold text-xs shadow-xs">
                      {user.username.slice(0, 2).toUpperCase()}
                    </div>
                    <div className="hidden md:block text-left">
                      <div className="text-xs font-bold text-slate-900 flex items-center gap-1">
                        <span>{user.username}</span>
                        {isAdmin && (
                          <span className="text-[9px] bg-red-100 text-red-700 px-1 py-0.2 rounded font-mono font-bold">
                            ADMIN
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-red-600 font-mono font-bold">
                        VPR {user.profile?.vpr_score?.toFixed(0) || 1000}
                      </div>
                    </div>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden md:block" />
                  </button>

                  {/* Dropdown Menu (Clean Luxury White) */}
                  {profileDropdownOpen && (
                    <div className="absolute right-0 top-full mt-2 w-64 bg-white border border-slate-200 rounded-xl shadow-xl p-2 z-50 animate-fadeIn text-xs text-slate-700 divide-y divide-slate-100">
                      {/* User Info Header */}
                      <div className="px-3 py-2.5">
                        <div className="font-extrabold text-slate-900 text-sm flex items-center justify-between">
                          <span>{user.username}</span>
                          <span className="text-[10px] font-mono text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                            En Ligne
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 truncate mt-0.5">{user.email}</div>
                        <div className="mt-2 flex items-center justify-between text-[11px] font-mono bg-slate-50 p-1.5 rounded border border-slate-200">
                          <span className="text-slate-500">Score VPR:</span>
                          <span className="text-red-600 font-extrabold">
                            {user.profile?.vpr_score?.toFixed(0) || 1000} pts
                          </span>
                        </div>
                      </div>

                      {/* Navigation Actions */}
                      <div className="py-1.5 space-y-0.5">
                        <button
                          onClick={() => {
                            setSelectedProfileUsername(user.username);
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-medium"
                        >
                          <UserIcon className="w-4 h-4 text-slate-400" />
                          <span>Mon Profil & Palmarès</span>
                        </button>

                        <button
                          onClick={() => {
                            setWalletModalOpen(true);
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-medium"
                        >
                          <Wallet className="w-4 h-4 text-emerald-600" />
                          <span>Portefeuille & Recharges</span>
                        </button>

                        <button
                          onClick={() => {
                            handleNavClick('trading');
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg hover:bg-slate-50 text-slate-700 hover:text-slate-900 transition font-medium"
                        >
                          <Flame className="w-4 h-4 text-red-600" />
                          <span>Mon Arène de Compétition</span>
                        </button>

                        {isAdmin && (
                          <button
                            onClick={() => {
                              handleNavClick('admin');
                            }}
                            className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg bg-red-50 text-red-700 hover:bg-red-100 transition font-bold"
                          >
                            <Shield className="w-4 h-4 text-red-600" />
                            <span>Console Super Admin</span>
                          </button>
                        )}
                      </div>

                      {/* Logout */}
                      <div className="pt-1.5">
                        <button
                          onClick={() => {
                            logout();
                            setProfileDropdownOpen(false);
                          }}
                          className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-red-600 hover:bg-red-50 transition font-bold"
                        >
                          <LogOut className="w-4 h-4" />
                          <span>Se Déconnecter</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* Guest Actions */
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3 py-2 text-xs font-bold text-slate-700 hover:text-slate-900 transition flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4 text-slate-500" />
                  <span>Connexion</span>
                </button>

                <button
                  onClick={() => setAuthModalOpen(true)}
                  className="px-3.5 py-2 bg-red-600 hover:bg-red-700 text-white text-xs font-extrabold uppercase tracking-wider rounded-xl shadow-sm transition flex items-center gap-1.5"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Inscription</span>
                </button>
              </div>
            )}

            {/* Mobile Hamburger Toggle */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="lg:hidden p-2 rounded-xl bg-slate-50 text-slate-700 hover:text-slate-900 border border-slate-200 transition"
              aria-label="Ouvrir le menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* ── Mobile Slide-down Navigation Drawer ── */}
      {mobileMenuOpen && (
        <div className="lg:hidden bg-white border-t border-slate-200 px-4 pt-3 pb-6 space-y-2 text-xs font-sans animate-fadeIn shadow-lg">
          {/* Quick wallet balances for mobile */}
          {user && (
            <div className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 mb-3 font-mono">
              <div className="flex items-center gap-2">
                <Flame className="w-4 h-4 text-red-600 animate-pulse" />
                <span className="font-extrabold text-slate-900 text-sm">
                  {wallet?.candle_balance?.toLocaleString('en-US') || 0} Candles
                </span>
              </div>
              <button
                onClick={() => {
                  setWalletModalOpen(true);
                  setMobileMenuOpen(false);
                }}
                className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold rounded-lg transition"
              >
                + Recharger
              </button>
            </div>
          )}

          <div className="space-y-1">
            <button
              onClick={() => handleNavClick('tournaments')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'tournaments'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Trophy className="w-4 h-4" />
              <span>Tournois & Compétitions</span>
            </button>

            <button
              onClick={() => handleNavClick('trading')}
              className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'trading'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <div className="flex items-center gap-3">
                <Flame className="w-4 h-4 text-red-600" />
                <span>Arène de Trading</span>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-red-100 text-red-700 text-[10px] font-mono font-bold">
                LIVE
              </span>
            </button>

            <button
              onClick={() => handleNavClick('teams')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'teams'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <Users className="w-4 h-4" />
              <span>Écuries Esports</span>
            </button>

            <button
              onClick={() => handleNavClick('mercato')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'mercato'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <UserCheck className="w-4 h-4" />
              <span>Marché des Transferts (Mercato)</span>
            </button>

            <button
              onClick={() => handleNavClick('rankings')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'rankings'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <BarChart2 className="w-4 h-4" />
              <span>Classements Mondiaux VPR</span>
            </button>

            <button
              onClick={() => handleNavClick('community')}
              className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-extrabold uppercase tracking-wider transition ${
                activeTab === 'community'
                  ? 'bg-red-50 text-red-600 font-black'
                  : 'text-slate-700 hover:bg-slate-50'
              }`}
            >
              <MessageSquare className="w-4 h-4" />
              <span>Flux Social & Débats</span>
            </button>

            {isAdmin && (
              <button
                onClick={() => handleNavClick('admin')}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition ${
                  activeTab === 'admin'
                    ? 'bg-slate-900 text-white'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                <Shield className="w-4 h-4 text-red-600" />
                <span>Console Super Administrateur</span>
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
