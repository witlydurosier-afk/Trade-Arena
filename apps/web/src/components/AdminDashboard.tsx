import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Shield, Trophy, Users, Flame, AlertTriangle, CheckCircle, Plus, RefreshCw, XCircle, Trash2, Coins, Eye, UserX, UserCheck, X } from 'lucide-react';

export const AdminDashboard: React.FC = () => {
  const { user, addToast } = useStore();
  const [stats, setStats] = useState<any>(null);
  const [activeTab, setActiveTab] = useState<'tournaments' | 'audit' | 'users'>('tournaments');
  const [tournaments, setTournaments] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [usersList, setUsersList] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Tournament Form State
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState('INDICES');
  const [candleCost, setCandleCost] = useState(50);
  const [prizePool, setPrizePool] = useState(1000);
  const [virtualCapital, setVirtualCapital] = useState(50000);
  const [maxLeverage, setMaxLeverage] = useState(30);
  const [maxDrawdown, setMaxDrawdown] = useState(10);
  const [maxParticipants, setMaxParticipants] = useState(250);
  const [creating, setCreating] = useState(false);

  // Participants View Modal
  const [participantsModal, setParticipantsModal] = useState<{ tournamentId: string; tournamentTitle: string; list: any[] } | null>(null);
  const [loadingParticipants, setLoadingParticipants] = useState(false);

  // Adjust Balance Modal
  const [adjustModalUser, setAdjustModalUser] = useState<any | null>(null);
  const [candleDelta, setCandleDelta] = useState<number>(0);
  const [tcDelta, setTcDelta] = useState<number>(0);
  const [adjustReason, setAdjustReason] = useState<string>('Résolution administrative');
  const [savingBalance, setSavingBalance] = useState(false);

  useEffect(() => {
    loadAdminData();
  }, [activeTab]);

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const statsData = await api.getAdminStats();
      setStats(statsData);

      if (activeTab === 'tournaments') {
        const tData = await api.getTournaments();
        setTournaments(tData);
      } else if (activeTab === 'audit') {
        const aData = await api.getAuditBreachLogs();
        setAuditLogs(aData);
      } else if (activeTab === 'users') {
        const uData = await api.getAdminUsers();
        setUsersList(uData);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTournament = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const now = new Date();
      const end = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);
      await api.createAdminTournament({
        title,
        category,
        candle_entry_cost: Number(candleCost),
        guaranteed_prize_pool: Number(prizePool),
        initial_virtual_capital: Number(virtualCapital),
        max_leverage: Number(maxLeverage),
        max_drawdown_percent: Number(maxDrawdown),
        max_participants: Number(maxParticipants),
        start_date: now.toISOString(),
        end_date: end.toISOString(),
      });
      setShowCreateModal(false);
      setTitle('');
      await loadAdminData();
      addToast({ type: 'success', title: 'Tournoi Officiel Publié', message: `"${title}" est maintenant ouvert et administré.` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Erreur lors de la création du tournoi' });
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteTournament = async (tournamentId: string, tournamentTitle: string) => {
    if (!confirm(`Confirmez-vous la suppression du tournoi "${tournamentTitle}" ? Les candles des participants seront automatiquement remboursées.`)) return;
    try {
      const res = await api.deleteAdminTournament(tournamentId);
      addToast({ type: 'info', title: 'Tournoi Supprimé', message: res.message });
      await loadAdminData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Impossible de supprimer ce tournoi' });
    }
  };

  const handleViewParticipants = async (tournamentId: string, tournamentTitle: string) => {
    setLoadingParticipants(true);
    setParticipantsModal({ tournamentId, tournamentTitle, list: [] });
    try {
      const list = await api.getTournamentParticipants(tournamentId);
      setParticipantsModal({ tournamentId, tournamentTitle, list });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Impossible de charger les participants' });
      setParticipantsModal(null);
    } finally {
      setLoadingParticipants(false);
    }
  };

  const handleToggleDisqualification = async (tournamentId: string, accountId: string) => {
    try {
      const res = await api.toggleParticipantDisqualification(tournamentId, accountId);
      addToast({ type: 'info', title: 'Statut Arbitral Modifié', message: res.message });
      // Reload participants modal
      const list = await api.getTournamentParticipants(tournamentId);
      if (participantsModal) {
        setParticipantsModal({ ...participantsModal, list });
      }
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Action non autorisée' });
    }
  };

  const handleUpdateStatus = async (tournamentId: string, status: string) => {
    try {
      await api.updateTournamentStatus(tournamentId, status);
      await loadAdminData();
      addToast({ type: 'success', title: 'Statut mis à jour', message: `Nouveau statut : ${status}` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Erreur de mise à jour du statut' });
    }
  };

  const handleSettleTournament = async (tournamentId: string) => {
    if (!confirm('Voulez-vous procéder au règlement officiel et à la distribution du Prize Pool (50%/30%/20%) ?')) return;
    try {
      const res = await api.settleTournament(tournamentId);
      const podiumSummary = res.podium_distribution
        ?.map((p: any) => `#${p.rank} ${p.username}: ${p.prize_tc} TC (${p.share_pct})`)
        .join(' | ') || 'Aucun gagnant qualifié';
      addToast({ type: 'success', title: '🏆 Règlement Réussi !', message: `${res.message} — Podium : ${podiumSummary}` });
      await loadAdminData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur de Règlement', message: err.message || 'Erreur lors du règlement du tournoi' });
    }
  };

  const handleUpdateUserStatus = async (userId: string, newStatus: string) => {
    try {
      await api.updateUserStatus(userId, newStatus);
      await loadAdminData();
      addToast({ type: 'success', title: 'Utilisateur mis à jour', message: `Statut → ${newStatus}` });
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || 'Erreur de mise à jour utilisateur' });
    }
  };

  const handleAdjustBalanceSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adjustModalUser) return;
    setSavingBalance(true);
    try {
      const res = await api.adjustUserBalance(adjustModalUser.id, {
        candle_delta: Number(candleDelta),
        tc_delta: Number(tcDelta),
        reason: adjustReason
      });
      addToast({ type: 'success', title: 'Soldes Régularisés', message: res.message });
      setAdjustModalUser(null);
      setCandleDelta(0);
      setTcDelta(0);
      await loadAdminData();
    } catch (err: any) {
      addToast({ type: 'error', title: 'Erreur', message: err.message || "Impossible d'ajuster les soldes" });
    } finally {
      setSavingBalance(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* Header & Macro Stats Banner */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded text-xs font-black uppercase tracking-wider">
              SUPERVISION & CONTRÔLE SUPRÊME
            </span>
            <span className="text-xs text-emerald-600 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
              Session Super Admin Active (Durosier)
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">Console de Supervision VANTEX</h2>
          <p className="text-slate-500 text-xs sm:text-sm">
            Créez les tournois, surveillez les breaches anti-triche, résolvez les litiges et régulez l'économie des Candles.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center gap-1.5 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Créer un Tournoi Officiel
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
        <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 block mb-1">Inscrits</span>
          <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono truncate block">{stats?.users_count || 0}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 block mb-1">Tournois Actifs</span>
          <span className="text-xl sm:text-2xl font-black text-red-600 font-mono truncate block">{stats?.active_tournaments || 0}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 block mb-1">Candles En Jeu</span>
          <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono truncate block">{stats?.total_candles_in_circulation?.toLocaleString() || 0}</span>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-3 sm:p-4 shadow-sm">
          <span className="text-[10px] sm:text-[11px] font-bold uppercase text-slate-400 block mb-1">Alertes Risque</span>
          <span className="text-xl sm:text-2xl font-black text-amber-600 font-mono truncate block">{stats?.breach_logs_count || 0}</span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex border-b border-slate-200 mb-6 overflow-x-auto gap-0 -mx-4 px-4">
        <button
          onClick={() => setActiveTab('tournaments')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeTab === 'tournaments' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Tournois Créés ({tournaments.length})
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeTab === 'audit' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <AlertTriangle className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Audit & Breaches ({stats?.breach_logs_count || 0})
        </button>

        <button
          onClick={() => setActiveTab('users')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeTab === 'users' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          Gestion Utilisateurs & Soldes
        </button>
      </div>

      {loading ? (
        <div className="p-16 text-center text-slate-400 text-sm">Chargement des données administrateur...</div>
      ) : activeTab === 'tournaments' ? (
        /* TAB 1: TOURNAMENTS MANAGEMENT */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          {tournaments.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              Aucun tournoi n'existe actuellement. Utilisez le bouton "Créer un Tournoi Officiel" ci-dessus pour lancer votre première compétition !
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Titre</th>
                    <th className="px-4 py-3">Marché</th>
                    <th className="px-4 py-3">Frais</th>
                    <th className="px-4 py-3">Cagnotte</th>
                    <th className="px-4 py-3">Inscrits</th>
                    <th className="px-4 py-3">Statut</th>
                    <th className="px-4 py-3 text-right">Actions Arbitrage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {tournaments.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-sans font-bold text-slate-900">{t.title}</td>
                      <td className="px-4 py-3 text-slate-600">{t.category}</td>
                      <td className="px-4 py-3 font-bold text-red-600">{t.candle_entry_cost} C</td>
                      <td className="px-4 py-3 font-bold text-slate-900">{t.guaranteed_prize_pool} €</td>
                      <td className="px-4 py-3">
                        <button
                          onClick={() => handleViewParticipants(t.id, t.title)}
                          className="hover:underline font-bold text-slate-800"
                        >
                          {t.participant_count} / {t.max_participants} (Voir)
                        </button>
                      </td>
                      <td className="px-4 py-3 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          t.status === 'IN_PROGRESS'
                            ? 'bg-emerald-100 text-emerald-800'
                            : t.status === 'UNDER_AUDIT'
                            ? 'bg-amber-100 text-amber-800'
                            : t.status === 'SETTLED'
                            ? 'bg-slate-100 text-slate-600'
                            : 'bg-blue-50 text-blue-700'
                        }`}>
                          {t.status}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-right font-sans">
                        <div className="flex justify-end items-center gap-1.5">
                          <button
                            onClick={() => handleViewParticipants(t.id, t.title)}
                            title="Consulter les participants"
                            className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            Roster
                          </button>

                          {t.status !== 'IN_PROGRESS' && t.status !== 'SETTLED' && (
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'IN_PROGRESS')}
                              className="px-2 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded text-[10px] font-bold"
                            >
                              Lancer
                            </button>
                          )}
                          {t.status === 'IN_PROGRESS' && (
                            <button
                              onClick={() => handleUpdateStatus(t.id, 'UNDER_AUDIT')}
                              className="px-2 py-1 bg-amber-600 hover:bg-amber-700 text-white rounded text-[10px] font-bold"
                            >
                              Geler
                            </button>
                          )}
                          {t.status === 'UNDER_AUDIT' && (
                            <button
                              onClick={() => handleSettleTournament(t.id)}
                              className="px-2.5 py-1 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded text-[10px] font-bold shadow-sm flex items-center gap-1"
                            >
                              <Trophy className="w-3 h-3" />
                              Clôturer & Payer
                            </button>
                          )}

                          <button
                            onClick={() => handleDeleteTournament(t.id, t.title)}
                            title="Supprimer ce tournoi"
                            className="p-1 hover:bg-red-50 text-slate-400 hover:text-red-600 rounded transition"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : activeTab === 'audit' ? (
        /* TAB 2: AUDIT & BREACH LOGS */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="p-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
            <h3 className="font-extrabold text-slate-900 text-xs uppercase tracking-wider flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-500" />
              Journal des Infractions & Drawdowns Dépassés
            </h3>
            <span className="text-xs text-slate-400">Enregistrement cryptographique horodaté</span>
          </div>

          {auditLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-sm">
              Aucune infraction ou dépassement de Drawdown enregistré. L'arène est intègre !
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">Date (UTC)</th>
                    <th className="px-4 py-3">Trader Impliqué</th>
                    <th className="px-4 py-3">Type d'Infraction</th>
                    <th className="px-4 py-3">Sévérité</th>
                    <th className="px-4 py-3">Télémétrie d'Arbitrage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 text-slate-500">
                        {new Date(log.created_at).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-4 py-3 font-sans font-bold text-slate-900">{log.username}</td>
                      <td className="px-4 py-3 font-bold text-red-600">{log.breach_type}</td>
                      <td className="px-4 py-3 font-sans">
                        <span className="px-2 py-0.5 rounded text-[10px] font-extrabold bg-red-100 text-red-800">
                          {log.severity}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-600 max-w-xs truncate">
                        Drawdown: {log.telemetry?.drawdown_pct || '-'}% | HWM: ${log.telemetry?.hwm || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        /* TAB 3: USERS & BALANCES MANAGEMENT */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs font-mono">
              <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Trader</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Rôle</th>
                  <th className="px-4 py-3">Candles</th>
                  <th className="px-4 py-3">TC</th>
                  <th className="px-4 py-3">VPR</th>
                  <th className="px-4 py-3">Statut</th>
                  <th className="px-4 py-3 text-right">Outils Arbitre</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {usersList.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-sans font-bold text-slate-900">{u.username}</td>
                    <td className="px-4 py-3 text-slate-500">{u.email}</td>
                    <td className="px-4 py-3">{u.role}</td>
                    <td className="px-4 py-3 font-bold text-red-600">{u.candles} C</td>
                    <td className="px-4 py-3 font-bold text-slate-700">{u.tc || 0} TC</td>
                    <td className="px-4 py-3 font-bold text-slate-900">{u.vpr.toFixed(0)}</td>
                    <td className="px-4 py-3 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        u.status === 'ACTIVE'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-red-100 text-red-800'
                      }`}>
                        {u.status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right font-sans">
                      <div className="flex justify-end items-center gap-1.5">
                        <button
                          onClick={() => setAdjustModalUser(u)}
                          className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded text-[10px] font-bold flex items-center gap-1"
                        >
                          <Coins className="w-3 h-3 text-amber-600" />
                          Soldes
                        </button>

                        {u.status === 'ACTIVE' ? (
                          <button
                            onClick={() => handleUpdateUserStatus(u.id, 'BANNED')}
                            className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded text-[10px] font-bold"
                          >
                            Bannir
                          </button>
                        ) : (
                          <button
                            onClick={() => handleUpdateUserStatus(u.id, 'ACTIVE')}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[10px] font-bold"
                          >
                            Réactiver
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* View Tournament Participants Modal */}
      {participantsModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setParticipantsModal(null)}
              className="absolute top-4 sm:top-5 right-4 sm:right-5 text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <h3 className="text-lg font-black text-slate-900 mb-1">
              Participants du Tournoi — {participantsModal.tournamentTitle}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Contrôlez les balances en temps réel et appliquez des sanctions individuelles en cas de suspicion d'arbitrage illicite.
            </p>

            {loadingParticipants ? (
              <div className="p-12 text-center text-slate-400 text-xs">Chargement des participants...</div>
            ) : participantsModal.list.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs bg-slate-50 rounded-xl">
                Aucun participant n'a encore rejoint ce tournoi.
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden mb-4">
                <table className="w-full text-left text-xs font-mono">
                  <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                    <tr>
                      <th className="px-3 py-2">Trader</th>
                      <th className="px-3 py-2">Équité</th>
                      <th className="px-3 py-2">Drawdown</th>
                      <th className="px-3 py-2">Statut</th>
                      <th className="px-3 py-2 text-right">Arbitrage</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {participantsModal.list.map((acc) => (
                      <tr key={acc.account_id} className="hover:bg-slate-50">
                        <td className="px-3 py-2.5 font-sans font-bold text-slate-900">
                          {acc.username}
                          <span className="block text-[10px] text-slate-400 font-normal">{acc.email}</span>
                        </td>
                        <td className="px-3 py-2.5 font-bold text-slate-900">${acc.equity.toLocaleString()}</td>
                        <td className="px-3 py-2.5 font-bold text-red-600">{acc.current_drawdown.toFixed(2)}%</td>
                        <td className="px-3 py-2.5 font-sans">
                          {acc.is_disqualified ? (
                            <span className="text-[10px] bg-red-100 text-red-700 font-bold px-1.5 py-0.5 rounded">
                              Disqualifié
                            </span>
                          ) : (
                            <span className="text-[10px] bg-emerald-100 text-emerald-700 font-bold px-1.5 py-0.5 rounded">
                              En Course
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2.5 text-right font-sans">
                          <button
                            onClick={() => handleToggleDisqualification(participantsModal.tournamentId, acc.account_id)}
                            className={`px-2 py-1 rounded text-[10px] font-bold transition ${
                              acc.is_disqualified
                                ? 'bg-slate-900 text-white hover:bg-slate-800'
                                : 'bg-red-600 text-white hover:bg-red-700'
                            }`}
                          >
                            {acc.is_disqualified ? 'Réintégrer' : 'Disqualifier'}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setParticipantsModal(null)}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg transition"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Adjust User Balance Modal */}
      {adjustModalUser && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              Régularisation des Soldes — {adjustModalUser.username}
            </h3>
            <p className="text-xs text-slate-400 mb-4">
              Créditez ou débitez des Candles ou Transfer Coins avec traçabilité complète dans le Ledger immuable.
            </p>

            <form onSubmit={handleAdjustBalanceSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Variation Candles (+ ou -)
                </label>
                <input
                  type="number"
                  step="1"
                  value={candleDelta}
                  onChange={(e) => setCandleDelta(Number(e.target.value))}
                  placeholder="Ex: 100 pour ajouter, -50 pour déduire"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Variation Transfer Coins (TC) (+ ou -)
                </label>
                <input
                  type="number"
                  step="1"
                  value={tcDelta}
                  onChange={(e) => setTcDelta(Number(e.target.value))}
                  placeholder="Ex: 500 pour ajouter du budget recrutement"
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Motif de l'ajustement</label>
                <input
                  type="text"
                  value={adjustReason}
                  onChange={(e) => setAdjustReason(e.target.value)}
                  placeholder="Ex: Dédommagement bug session, cadeau événementiel..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setAdjustModalUser(null)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={savingBalance}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition disabled:opacity-50"
                >
                  {savingBalance ? 'Validation...' : 'Appliquer l\'Ajustement'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Create Tournament Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900 mb-1">Créer un Nouveau Tournoi Officiel</h3>
            <p className="text-xs text-slate-500 mb-4">
              Configurez les paramètres financiers et les règles de risque éliminatoires.
            </p>

            <form onSubmit={handleCreateTournament} className="space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Titre de la Compétition</label>
                <input
                  type="text"
                  placeholder="Ex: Nasdaq Midnight Fight"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Marché / Catégorie</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-600"
                  >
                    <option value="INDICES">INDICES (US100, SPX)</option>
                    <option value="FOREX">FOREX (EUR/USD, GBP/USD)</option>
                    <option value="CRYPTO">CRYPTO (BTC, ETH)</option>
                    <option value="ALL_MARKETS">TOUS MARCHÉS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Frais d'Accès (Candles)</label>
                  <input
                    type="number"
                    value={candleCost}
                    onChange={(e) => setCandleCost(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cagnotte Garantie (€)</label>
                  <input
                    type="number"
                    value={prizePool}
                    onChange={(e) => setPrizePool(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Capital Virtuel ($)</label>
                  <input
                    type="number"
                    value={virtualCapital}
                    onChange={(e) => setVirtualCapital(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Max Drawdown (%)</label>
                  <input
                    type="number"
                    value={maxDrawdown}
                    onChange={(e) => setMaxDrawdown(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold text-red-600 focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Quota Max Participants</label>
                  <input
                    type="number"
                    value={maxParticipants}
                    onChange={(e) => setMaxParticipants(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600"
                    required
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition"
                >
                  {creating ? 'Création...' : 'Publier le Tournoi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
