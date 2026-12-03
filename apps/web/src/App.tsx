import React, { useEffect, useState } from 'react';
import { useStore } from '@/store/useStore';
import { Navbar } from '@/components/Navbar';
import { TournamentCard } from '@/components/TournamentCard';
import { TradingTerminal } from '@/components/TradingTerminal';
import { Leaderboard } from '@/components/Leaderboard';
import { TeamsHub } from '@/components/TeamsHub';
import { MercatoCatalog } from '@/components/MercatoCatalog';
import { GlobalRankings } from '@/components/GlobalRankings';
import { SocialFeed } from '@/components/SocialFeed';
import { AdminDashboard } from '@/components/AdminDashboard';
import { AuthModal } from '@/components/AuthModal';
import { WalletModal } from '@/components/WalletModal';
import { ProfileModal } from '@/components/ProfileModal';
import { ToastContainer } from '@/components/ToastContainer';
import { Trophy, Flame, Shield, Users, Zap, TrendingUp, CheckCircle, ArrowRight } from 'lucide-react';

export const App: React.FC = () => {
  const {
    activeTab,
    tournaments,
    selectedTournament,
    fetchMe,
    fetchTournaments,
    fetchQuotes,
    setActiveTab,
    setAuthModalOpen,
    user
  } = useStore();

  const [categoryFilter, setCategoryFilter] = useState('ALL');

  useEffect(() => {
    fetchMe();
    fetchTournaments();
    fetchQuotes();
  }, []);

  const filteredTournaments = tournaments.filter((t) => {
    if (categoryFilter === 'ALL') return true;
    return t.category === categoryFilter;
  });

  return (
    <div className="min-h-screen flex flex-col bg-white text-slate-900 selection:bg-red-500 selection:text-white w-full overflow-x-hidden">
      {/* Top Fixed Header */}
      <Navbar />

      {/* Main Content Area */}
      <main className="flex-1">
        {/* TAB 1: TOURNAMENTS */}
        {activeTab === 'tournaments' && (
          <div>
            {/* Hero Section */}
            <section className="bg-gradient-to-b from-slate-50 via-white to-slate-50/50 border-b border-slate-200/80 py-12 sm:py-20 px-4">
              <div className="max-w-6xl mx-auto text-center">
                {/* Haiti Badge */}
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-red-50 border border-red-200 text-red-600 text-xs font-bold uppercase tracking-wider mb-6 shadow-sm">
                  <Flame className="w-4 h-4 text-red-600 animate-pulse" />
                  <span>🇭🇹 Première Plateforme Esports Trading d'Haïti</span>
                </div>

                <h1 className="text-4xl sm:text-6xl md:text-7xl font-black text-slate-900 tracking-tight leading-tight max-w-4xl mx-auto font-sans">
                  COMPETE. TRADE. <span className="text-red-600">WIN.</span>
                </h1>

                <p className="mt-5 text-base sm:text-xl text-slate-600 max-w-2xl mx-auto font-normal leading-relaxed">
                  La première arène internationale de compétition de trading lancée depuis Haïti.
                  Affrontez les meilleurs traders du monde sur comptes démo haute fidélité — cagnottes garanties, classements certifiés.
                </p>

                {/* Primary CTA Buttons */}
                <div className="mt-8 flex flex-wrap justify-center gap-4">
                  <button
                    onClick={() => {
                      if (!user) setAuthModalOpen(true);
                      else setActiveTab('trading');
                    }}
                    className="px-7 py-3.5 bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm uppercase tracking-wider rounded-xl shadow-md hover:shadow-lg transition flex items-center gap-2"
                  >
                    <span>Entrer dans l'Arène Live</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    onClick={() => setActiveTab('mercato')}
                    className="px-7 py-3.5 bg-slate-900 hover:bg-slate-800 text-white font-bold text-sm uppercase tracking-wider rounded-xl shadow-md transition flex items-center gap-2"
                  >
                    <Users className="w-4 h-4 text-slate-300" />
                    <span>Explorer le Mercato</span>
                  </button>
                </div>

                {/* Trust & Metric Highlights Bar */}
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mt-12 max-w-4xl mx-auto text-left">
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Cagnottes</div>
                    <div className="text-lg font-black text-slate-900 mt-0.5">100% Garanties</div>
                    <div className="text-[11px] text-slate-500">Distribution directe aux podiums</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Arène Trading</div>
                    <div className="text-lg font-black text-red-600 mt-0.5">Moteur TradingView</div>
                    <div className="text-[11px] text-slate-500">Bougies, indicateurs & tracés</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Arbitrage</div>
                    <div className="text-lg font-black text-emerald-600 mt-0.5">Trailing DD Actif</div>
                    <div className="text-[11px] text-slate-500">Règles équitables, 0 triche</div>
                  </div>
                  <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-sm hover:shadow-md transition">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 font-mono">Marché Esports</div>
                    <div className="text-lg font-black text-amber-600 mt-0.5">Mercato & Écuries</div>
                    <div className="text-[11px] text-slate-500">Recrutements & contrats TC</div>
                  </div>
                </div>
              </div>
            </section>

            {/* Tournaments Grid Section */}
            <section className="max-w-7xl mx-auto px-4 py-12">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <h2 className="text-2xl font-black text-slate-900">Compétitions Officielles</h2>
                  <p className="text-slate-500 text-sm">Sélectionnez votre tournoi et rejoignez l'arène en direct.</p>
                </div>

                {/* Filters */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
                  {['ALL', 'FOREX', 'CRYPTO', 'INDICES'].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                        categoryFilter === cat
                          ? 'bg-slate-900 text-white shadow-sm'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat === 'ALL' ? 'Tous les Marchés' : cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredTournaments.length === 0 ? (
                <div className="p-10 sm:p-14 text-center text-slate-500 bg-slate-50 rounded-2xl border border-slate-200">
                  <Trophy className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="font-extrabold text-slate-900 text-base mb-1">
                    Aucune Compétition Ouverte
                  </h3>
                  <p className="text-xs text-slate-400 max-w-md mx-auto mb-4">
                    Les compétitions officielles sont créées et régulées par la Direction VANTEX. Aucun tournoi préprogrammé en dur.
                  </p>
                  {user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.email === 'witlydurosier@gmail.com') && (
                    <button
                      onClick={() => setActiveTab('admin')}
                      className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition inline-flex items-center gap-1.5"
                    >
                      <Flame className="w-4 h-4" />
                      Créer le Prochain Tournoi Officiel (Super Admin)
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredTournaments.map((t) => (
                    <TournamentCard key={t.id} tournament={t} />
                  ))}
                </div>
              )}

              {/* Why VANTEX — Section Haiti */}
              <div className="mt-16 pt-12 border-t border-slate-200">
                <div className="text-center mb-10">
                  <span className="px-3 py-1 bg-red-600 text-white rounded-full text-xs font-black uppercase tracking-wider">🇭🇹 Pourquoi Choisir VANTEX ?</span>
                  <h2 className="text-2xl font-black text-slate-900 mt-4">La Plateforme Faite Pour Les Traders Haïtiens</h2>
                  <p className="text-slate-500 text-sm mt-2 max-w-xl mx-auto">
                    Pas de capital réel requis. Zéro risque financier. Compétition pure sur simulateur haute fidélité.
                  </p>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition text-left">
                    <div className="w-10 h-10 bg-red-50 rounded-xl flex items-center justify-center mb-4">
                      <Trophy className="w-5 h-5 text-red-600" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base mb-2">Compétitions Officielles</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">
                      Tournois régulés par la Direction VANTEX. Résultats certifiés, cagnottes distribuées directement — aucune manipulation possible.
                    </p>
                  </div>
                  <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition text-left">
                    <div className="w-10 h-10 bg-emerald-50 rounded-xl flex items-center justify-center mb-4">
                      <Zap className="w-5 h-5 text-emerald-600" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base mb-2">Données de Marché Réelles</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">
                      EUR/USD, BTC/USD, XAU/USD, US100 — flux de cotations en temps réel via le moteur VANTEX. Votre performance reflète votre vrai niveau.
                    </p>
                  </div>
                  <div className="p-6 bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md transition text-left">
                    <div className="w-10 h-10 bg-amber-50 rounded-xl flex items-center justify-center mb-4">
                      <TrendingUp className="w-5 h-5 text-amber-600" />
                    </div>
                    <h3 className="font-black text-slate-900 text-base mb-2">Classement Mondial VPR</h3>
                    <p className="text-slate-500 text-sm leading-relaxed">
                      Votre score VPR (VANTEX Player Rating) évolue à chaque compétition. Montez en division, devenez le #1 trader d'Haïti.
                    </p>
                  </div>
                </div>

                {/* CTA if not logged in */}
                {!user && (
                  <div className="mt-10 text-center">
                    <div className="inline-flex flex-col sm:flex-row items-center gap-4 p-6 bg-slate-50 border border-slate-200 rounded-2xl shadow-sm">
                      <div className="text-left">
                        <div className="font-black text-slate-900">Prêt à Dominer l'Arène ?</div>
                        <div className="text-sm text-slate-500">Inscription gratuite • 100 Candles offerts dès l'ouverture de compte</div>
                      </div>
                      <button
                        onClick={() => setAuthModalOpen(true)}
                        className="px-6 py-3 bg-red-600 hover:bg-red-700 text-white font-extrabold text-sm uppercase tracking-wider rounded-xl shadow-md transition flex items-center gap-2 whitespace-nowrap"
                      >
                        <CheckCircle className="w-4 h-4" />
                        Créer Mon Compte Gratuit
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Tournament Leaderboard Preview */}
              {selectedTournament && (
                <div className="mt-16">
                  <div className="mb-4">
                    <h3 className="text-xl font-black text-slate-900">
                      Classement en Direct — {selectedTournament.title}
                    </h3>
                    <p className="text-xs text-slate-500">Mise à jour en continu selon la balance et le PnL réalisé</p>
                  </div>
                  <Leaderboard tournamentId={selectedTournament.id} />
                </div>
              )}
            </section>
          </div>
        )}

        {/* TAB 2: TRADING ARENA */}
        {activeTab === 'trading' && (
          <div>
            <TradingTerminal />
          </div>
        )}

        {/* TAB 3: TEAMS */}
        {activeTab === 'teams' && (
          <div>
            <TeamsHub />
          </div>
        )}

        {/* TAB 4: MERCATO */}
        {activeTab === 'mercato' && (
          <div>
            <MercatoCatalog />
          </div>
        )}

        {/* TAB 5: RANKINGS */}
        {activeTab === 'rankings' && (
          <div>
            <GlobalRankings />
          </div>
        )}

        {/* TAB 6: COMMUNITY & SOCIAL */}
        {activeTab === 'community' && (
          <div>
            <SocialFeed />
          </div>
        )}

        {/* TAB 7: ADMIN (RESTRICTED TO MASTER ADMIN) */}
        {activeTab === 'admin' && (
          <div>
            {user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.email === 'witlydurosier@gmail.com') ? (
              <AdminDashboard />
            ) : (
              <div className="max-w-md mx-auto my-16 p-8 bg-white border border-slate-200 rounded-2xl text-center shadow-lg">
                <Shield className="w-12 h-12 text-red-600 mx-auto mb-3" />
                <h3 className="text-lg font-black text-slate-900 mb-1">Accès Réservé à l'Administration</h3>
                <p className="text-xs text-slate-500 mb-4">
                  Cette zone nécessite des privilèges Super Admin. Veuillez vous connecter avec le compte accrédité.
                </p>
                <button
                  onClick={() => setActiveTab('tournaments')}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg transition"
                >
                  Retour aux Compétitions
                </button>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-12 mt-auto">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 mb-8">
            <div className="md:col-span-2">
              <div className="flex items-center gap-2 mb-3">
                <div className="w-8 h-8 bg-red-600 rounded-lg flex items-center justify-center">
                  <span className="text-white font-black text-sm">V</span>
                </div>
                <span className="text-xl font-black text-slate-900 tracking-tight">VANTEX</span>
                <span className="text-lg">🇭🇹</span>
              </div>
              <p className="text-slate-500 text-sm leading-relaxed max-w-xs">
                La première plateforme esports de trading financier d'Haïti. Compétitions officielles, trading simulé haute fidélité, classements mondiaux certifiés.
              </p>
              <div className="flex flex-wrap items-center gap-2 mt-4">
                <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded text-[10px] font-bold">✓ Compte Démo Sécurisé</span>
                <span className="px-2.5 py-1 bg-blue-50 text-blue-700 border border-blue-200 rounded text-[10px] font-bold">✓ Données de Marché Réelles</span>
                <span className="px-2.5 py-1 bg-red-50 text-red-700 border border-red-200 rounded text-[10px] font-bold">🇭🇹 Fait pour Haïti</span>
              </div>
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-3">Plateforme</h4>
              <ul className="space-y-2">
                {['Tournois Officiels', 'Arène de Trading', 'Classements Mondiaux', 'Écuries & Équipes'].map(item => (
                  <li key={item}><span className="text-slate-500 text-sm hover:text-red-600 cursor-pointer transition">{item}</span></li>
                ))}
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-extrabold uppercase tracking-wider text-slate-900 mb-3">Ressources</h4>
              <ul className="space-y-2">
                {['Documentation API', 'Règles Officielles', 'Contact Support', 'Mentions Légales'].map(item => (
                  <li key={item}><span className="text-slate-500 text-sm hover:text-red-600 cursor-pointer transition">{item}</span></li>
                ))}
              </ul>
            </div>
          </div>
          <div className="border-t border-slate-200 pt-6 flex flex-col sm:flex-row justify-between items-center gap-2">
            <span className="text-xs text-slate-400">© 2026 VANTEX Esports Trading — Port-au-Prince, Haïti 🇭🇹. Tous droits réservés.</span>
            <span className="text-xs text-slate-400">Plateforme de simulation — Aucun capital réel engagé.</span>
          </div>
        </div>
      </footer>

      {/* Global Modals & Notifications */}
      <AuthModal />
      <WalletModal />
      <ProfileModal />
      <ToastContainer />
    </div>
  );
};
