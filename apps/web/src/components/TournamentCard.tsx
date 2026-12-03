import React from 'react';
import { Tournament } from '@/types';
import { useStore } from '@/store/useStore';
import { api } from '@/services/api';
import { Trophy, Users, ShieldAlert, Zap, Flame, ArrowRight, Shield } from 'lucide-react';

interface Props {
  tournament: Tournament;
}

export const TournamentCard: React.FC<Props> = ({ tournament }) => {
  const { user, setSelectedTournament, setActiveContestAccount, setActiveTab, setAuthModalOpen, fetchWallet, addToast } = useStore();
  const [loading, setLoading] = React.useState(false);

  const isAdmin = Boolean(
    user && (user.role === 'ADMIN' || user.role === 'SUPER_ADMIN' || user.email === 'witlydurosier@gmail.com')
  );

  const handleAction = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    if (isAdmin) {
      setActiveTab('admin');
      return;
    }

    setLoading(true);
    try {
      // 1. Join tournament (or fetch existing account)
      const account = await api.joinTournament(tournament.id);
      setSelectedTournament(tournament);
      setActiveContestAccount(account);
      await fetchWallet();
      addToast({
        type: 'success',
        title: 'Inscription Confirmée',
        message: `Votre compte de compétition est prêt avec $${tournament.initial_virtual_capital.toLocaleString()} de capital virtuel.`
      });
      setActiveTab('trading');
    } catch (err: any) {
      addToast({
        type: 'error',
        title: "Échec de l'Inscription",
        message: err.message || "Erreur lors de l'inscription au tournoi"
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 hover:border-red-500 transition-all duration-200 shadow-sm hover:shadow-md overflow-hidden flex flex-col justify-between">
      {/* Top Banner & Category */}
      <div className="p-5">
        <div className="flex justify-between items-start mb-3">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider bg-slate-100 text-slate-800 border border-slate-200">
            {tournament.category}
          </span>
          <span className="flex items-center gap-1 text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-100">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
            {tournament.status === 'IN_PROGRESS' ? 'En Direct' : tournament.status === 'REGISTRATION_OPEN' ? 'Inscriptions Ouvertes' : tournament.status}
          </span>
        </div>

        {/* Title */}
        <h3 className="text-lg font-bold text-slate-900 group-hover:text-red-600 transition mb-2">
          {tournament.title}
        </h3>

        {/* Guaranteed Prize Pool */}
        <div className="bg-slate-50 rounded-lg p-3 my-3 border border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            <span className="text-xs font-medium text-slate-500 uppercase tracking-wider">Cagnotte Garantie</span>
          </div>
          <span className="text-xl font-extrabold text-slate-900">
            {tournament.guaranteed_prize_pool.toLocaleString('fr-FR')} €
          </span>
        </div>

        {/* Tournament Parameters Grid */}
        <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 my-4">
          <div className="bg-white p-2 rounded border border-slate-100">
            <span className="block text-slate-400 font-medium">Capital Démo</span>
            <span className="font-bold text-slate-900">{tournament.initial_virtual_capital.toLocaleString('fr-FR')} $</span>
          </div>
          <div className="bg-white p-2 rounded border border-slate-100">
            <span className="block text-slate-400 font-medium">Max Drawdown</span>
            <span className="font-bold text-red-600">{tournament.max_drawdown_percent}% (HWM)</span>
          </div>
          <div className="bg-white p-2 rounded border border-slate-100">
            <span className="block text-slate-400 font-medium">Levier Max</span>
            <span className="font-bold text-slate-900">1:{tournament.max_leverage}</span>
          </div>
          <div className="bg-white p-2 rounded border border-slate-100">
            <span className="block text-slate-400 font-medium">Participants</span>
            <span className="font-bold text-slate-900">{tournament.participant_count} / {tournament.max_participants}</span>
          </div>
        </div>
      </div>

      {/* Action Footer */}
      <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
        <div>
          <span className="block text-[10px] text-slate-400 font-semibold uppercase tracking-wider">
            {isAdmin ? 'Statut Direction' : "Frais d'accès"}
          </span>
          {isAdmin ? (
            <span className="text-xs font-bold text-slate-700 font-mono">Arbitre Officiel</span>
          ) : tournament.candle_entry_cost === 0 ? (
            <span className="text-sm font-extrabold text-emerald-600 uppercase">Gratuit</span>
          ) : (
            <div className="flex items-center gap-1">
              <Flame className="w-4 h-4 text-red-600" />
              <span className="text-sm font-extrabold text-slate-900">{tournament.candle_entry_cost} Candles</span>
            </div>
          )}
        </div>

        {isAdmin ? (
          <button
            onClick={() => setActiveTab('admin')}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs rounded-lg shadow-sm transition"
          >
            <Shield className="w-3.5 h-3.5 text-red-500" />
            Gérer (Admin)
          </button>
        ) : (
          <button
            onClick={handleAction}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-2 bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-sm rounded-lg shadow-sm transition disabled:opacity-50"
          >
            {loading ? 'Connexion...' : 'Rejoindre'}
            <ArrowRight className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};
