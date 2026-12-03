import React, { useEffect, useState } from 'react';
import { Team } from '@/types';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Users, Shield, Plus, Lock, Unlock, UserPlus, LogOut, CheckCircle, Trophy, X } from 'lucide-react';

export const TeamsHub: React.FC = () => {
  const { user, setAuthModalOpen, setSelectedProfileUsername, fetchMe, addToast } = useStore();
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [selectedTeamRoster, setSelectedTeamRoster] = useState<Team | null>(null);
  const [actionLoading, setActionLoading] = useState(false);

  // Form states
  const [name, setName] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    fetchTeams();
  }, []);

  const fetchTeams = async () => {
    try {
      const data = await api.getTeams();
      setTeams(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTeam = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      setAuthModalOpen(true);
      return;
    }

    setCreating(true);
    try {
      await api.createTeam({ name, tag, description });
      setShowCreateModal(false);
      setName('');
      setTag('');
      setDescription('');
      addToast({
        type: 'success',
        title: 'Écurie Fondée avec Succès',
        message: `Félicitations Capitaine ! L'écurie [${tag}] ${name} est officiellement enregistrée sur VANTEX.`
      });
      await fetchTeams();
      await fetchMe();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur de Création',
        message: err.message || "Impossible de fonder l'écurie"
      });
    } finally {
      setCreating(false);
    }
  };

  const handleJoinTeam = async (teamId: string, teamName: string) => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    setActionLoading(true);
    try {
      const res = await api.joinTeam(teamId);
      addToast({
        type: 'success',
        title: 'Écurie Rejointe',
        message: res.message || `Bienvenue au sein de l'équipe ${teamName} !`
      });
      await fetchTeams();
      await fetchMe();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de rejoindre cette écurie'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleLeaveTeam = async (teamId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir quitter votre écurie ?')) return;
    setActionLoading(true);
    try {
      const res = await api.leaveTeam(teamId);
      addToast({
        type: 'info',
        title: 'Écurie Quittée',
        message: res.message || 'Vous êtes désormais agent libre.'
      });
      await fetchTeams();
      await fetchMe();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || "Impossible de quitter l'équipe"
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleToggleLock = async (teamId: string) => {
    setActionLoading(true);
    try {
      const res = await api.toggleRosterLock(teamId);
      addToast({
        type: 'success',
        title: 'Statut Roster Mis à Jour',
        message: res.message
      });
      await fetchTeams();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Action non autorisée'
      });
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <div>
          <span className="px-2.5 py-0.5 bg-slate-900 text-white rounded text-xs font-bold uppercase tracking-wider">
            ÉCOSYSTÈME ESPORTS
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">Écuries & Rosters Professionnels</h2>
          <p className="text-slate-500 text-xs sm:text-sm">
            Rejoignez une équipe ou fondez votre propre écurie pour concourir aux championnats collectifs.
          </p>
        </div>

        <button
          onClick={() => {
            if (!user) setAuthModalOpen(true);
            else setShowCreateModal(true);
          }}
          className="px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs sm:text-sm rounded-lg shadow-sm transition flex items-center gap-2 self-start md:self-auto"
        >
          <Plus className="w-4 h-4" />
          Fonder une Écurie
        </button>
      </div>

      {loading ? (
        <div className="p-12 text-center text-slate-400 text-sm">Chargement des écuries...</div>
      ) : teams.length === 0 ? (
        <div className="p-12 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-sm">
          Aucune équipe enregistrée pour le moment. Fondez la première !
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {teams.map((t) => {
            const isMember = user && t.members?.some((m) => m.user_id === user.id);
            const isCaptain = user && (t.captain_user_id === user.id || t.members?.some((m) => m.user_id === user.id && m.role_in_team === 'CAPTAIN'));
            const userHasAnyTeam = user && teams.some((team) => team.members?.some((m) => m.user_id === user.id));

            return (
              <div
                key={t.id}
                className={`bg-white border rounded-xl p-5 transition shadow-sm flex flex-col justify-between ${
                  isMember ? 'border-red-500 ring-1 ring-red-500' : 'border-slate-200 hover:border-slate-400'
                }`}
              >
                <div>
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-slate-900 text-red-500 font-extrabold flex items-center justify-center text-base border border-slate-700 shadow-sm flex-shrink-0">
                        {t.tag.replace(/\[|\]/g, '')}
                      </div>
                      <div>
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-extrabold text-slate-900 text-base">{t.name}</h4>
                          {isMember && (
                            <span className="text-[10px] bg-red-600 text-white font-bold px-1.5 py-0.2 rounded">
                              Votre Team
                            </span>
                          )}
                        </div>
                        <span className="text-xs font-mono font-bold text-red-600">{t.tag}</span>
                      </div>
                    </div>

                    {/* Roster Lock Badge */}
                    {t.is_roster_locked ? (
                      <span className="flex items-center gap-1 text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 px-2 py-0.5 rounded flex-shrink-0">
                        <Lock className="w-3 h-3" /> Verrouillé
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 px-2 py-0.5 rounded flex-shrink-0">
                        <Unlock className="w-3 h-3" /> Ouvert
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-600 mb-4 line-clamp-2">
                    {t.description || 'Écurie compétitive participant aux championnats VANTEX.'}
                  </p>

                  {/* Team metrics */}
                  <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs mb-4">
                    <div>
                      <span className="block text-[10px] text-slate-400 font-semibold uppercase">Membres Actifs</span>
                      <span className="font-bold text-slate-900">{t.member_count} Traders</span>
                    </div>
                    <div>
                      <span className="block text-[10px] text-slate-400 font-semibold uppercase">Caisse Recrutement</span>
                      <span className="font-bold text-slate-900 font-mono">{t.recruitment_balance_tc.toLocaleString()} TC</span>
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="border-t border-slate-100 pt-3 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedTeamRoster(t)}
                    className="text-xs text-slate-600 hover:text-slate-900 font-bold transition flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5 text-slate-400" />
                    Voir Roster ({t.member_count})
                  </button>

                  <div className="flex items-center gap-1.5">
                    {isCaptain && (
                      <button
                        onClick={() => handleToggleLock(t.id)}
                        disabled={actionLoading}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                      >
                        {t.is_roster_locked ? 'Déverrouiller' : 'Verrouiller'}
                      </button>
                    )}

                    {isMember && !isCaptain && (
                      <button
                        onClick={() => handleLeaveTeam(t.id)}
                        disabled={actionLoading}
                        className="px-2.5 py-1.5 bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-600 font-bold text-xs rounded-lg transition flex items-center gap-1"
                      >
                        <LogOut className="w-3.5 h-3.5" />
                        Quitter
                      </button>
                    )}

                    {!isMember && !userHasAnyTeam && !t.is_roster_locked && (
                      <button
                        onClick={() => handleJoinTeam(t.id, t.name)}
                        disabled={actionLoading}
                        className="px-3 py-1.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg transition shadow-sm flex items-center gap-1"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        Rejoindre
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Team Roster Detail Modal */}
      {selectedTeamRoster && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto relative">
            <button
              onClick={() => setSelectedTeamRoster(null)}
              className="absolute top-4 sm:top-5 right-4 sm:right-5 text-slate-400 hover:text-slate-600 transition"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 rounded-xl bg-slate-900 text-red-500 font-black flex items-center justify-center text-lg shadow-sm">
                {selectedTeamRoster.tag.replace(/\[|\]/g, '')}
              </div>
              <div>
                <h3 className="text-lg font-black text-slate-900">{selectedTeamRoster.name}</h3>
                <span className="text-xs font-mono font-bold text-red-600">{selectedTeamRoster.tag}</span>
              </div>
            </div>

            <p className="text-xs text-slate-600 mb-5 bg-slate-50 p-3 rounded-lg border border-slate-100">
              {selectedTeamRoster.description || 'Écurie officielle de trading esports VANTEX.'}
            </p>

            <h4 className="text-xs font-black uppercase text-slate-900 tracking-wider mb-3 flex items-center gap-1.5">
              <Users className="w-4 h-4 text-red-600" />
              Effectif Officiel ({selectedTeamRoster.members?.length || 0} Membres)
            </h4>

            {(!selectedTeamRoster.members || selectedTeamRoster.members.length === 0) ? (
              <div className="p-6 text-center text-slate-400 text-xs bg-slate-50 rounded-lg">
                Aucun membre enregistré actuellement dans cette écurie.
              </div>
            ) : (
              <div className="space-y-2 mb-4">
                {selectedTeamRoster.members.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50 hover:bg-slate-100 transition cursor-pointer"
                    onClick={() => {
                      setSelectedTeamRoster(null);
                      setSelectedProfileUsername(m.username);
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                        {m.username.slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <span className="font-bold text-xs text-slate-900 hover:text-red-600 transition block">
                          {m.username}
                        </span>
                        <span className="text-[10px] text-slate-400 uppercase font-semibold">
                          {m.role_in_team === 'CAPTAIN' ? '👑 Capitaine' : 'Trader Titulaire'}
                        </span>
                      </div>
                    </div>

                    <div className="text-right">
                      <span className="text-[10px] text-slate-400 block font-semibold">VPR</span>
                      <span className="text-xs font-mono font-black text-red-600">
                        {m.vpr_score?.toFixed(0) || 150} pts
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="pt-2 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedTeamRoster(null)}
                className="px-4 py-2 bg-slate-900 text-white font-bold text-xs rounded-lg transition hover:bg-slate-800"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create Team Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900 mb-1">Fonder une Nouvelle Écurie</h3>
            <p className="text-xs text-slate-500 mb-4">
              En tant que capitaine fondateur, vous gérerez le roster officiel et le budget de recrutement.
            </p>

            <form onSubmit={handleCreateTeam} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nom de l'Écurie</label>
                <input
                  type="text"
                  placeholder="Ex: Apex Predators"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tag Officiel (3-5 lettres)</label>
                <input
                  type="text"
                  placeholder="Ex: APEX"
                  maxLength={5}
                  value={tag}
                  onChange={(e) => setTag(e.target.value.toUpperCase())}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono font-bold focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Description & Philosophie</label>
                <textarea
                  rows={3}
                  placeholder="Objectifs de l'équipe, style de trading recherché..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-600"
                />
              </div>

              <div className="flex gap-2 pt-2">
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
                  {creating ? 'Création...' : 'Valider la Fondation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
