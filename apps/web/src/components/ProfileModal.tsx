import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { X, Trophy, Medal, Award, Flame, UserCheck, UserPlus, Shield, CheckCircle2, Edit3, Save } from 'lucide-react';

export const ProfileModal: React.FC = () => {
  const { selectedProfileUsername, setSelectedProfileUsername, user, setAuthModalOpen, fetchMe, addToast } = useStore();
  const [profile, setProfile] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [following, setFollowing] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);

  // Edit mode states
  const [isEditing, setIsEditing] = useState(false);
  const [editBio, setEditBio] = useState('');
  const [editCountry, setEditCountry] = useState('HT');
  const [editAskingPrice, setEditAskingPrice] = useState(1000);
  const [editAvailable, setEditAvailable] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  const isOwnProfile = user && profile && user.username === profile.username;

  useEffect(() => {
    if (selectedProfileUsername) {
      setIsEditing(false);
      loadProfile(selectedProfileUsername);
    }
  }, [selectedProfileUsername]);

  const loadProfile = async (username: string) => {
    setLoading(true);
    try {
      const data = await api.getPublicProfile(username);
      setProfile(data);
      setEditBio(data.bio || '');
      setEditCountry(data.country_code || 'HT');
      setEditAskingPrice(data.asking_price_tc || 1000);
      setEditAvailable(data.is_available_for_transfer || false);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleFollowToggle = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    if (!profile) return;

    setActionLoading(true);
    try {
      const res = await api.toggleFollowUser(profile.username);
      setFollowing(res.status === 'followed');
      if (res.status === 'followed') {
        setProfile((prev: any) => ({ ...prev, followers_count: prev.followers_count + 1 }));
        addToast({
          type: 'success',
          title: 'Abonnement Ajouté',
          message: `Vous suivez désormais ${profile.username}.`
        });
      } else {
        setProfile((prev: any) => ({ ...prev, followers_count: Math.max(0, prev.followers_count - 1) }));
        addToast({
          type: 'info',
          title: 'Désabonné',
          message: `Vous ne suivez plus ${profile.username}.`
        });
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Erreur lors du suivi'
      });
    } finally {
      setActionLoading(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      await api.updateProfile({
        bio: editBio,
        country_code: editCountry,
        asking_price_tc: Number(editAskingPrice),
        is_available_for_transfer: editAvailable
      });
      addToast({
        type: 'success',
        title: 'Profil Modifié',
        message: 'Vos informations et votre valeur sur le mercato ont été mises à jour.'
      });
      await fetchMe();
      if (selectedProfileUsername) {
        await loadProfile(selectedProfileUsername);
      }
      setIsEditing(false);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de mettre à jour votre profil'
      });
    } finally {
      setSavingProfile(false);
    }
  };

  if (!selectedProfileUsername) return null;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 relative max-h-[90vh] overflow-y-auto">
        <button
          onClick={() => setSelectedProfileUsername(null)}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 text-slate-400 hover:text-slate-600 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {loading ? (
          <div className="p-16 text-center text-slate-400 text-sm">Chargement du profil certifié...</div>
        ) : !profile ? (
          <div className="p-16 text-center text-slate-400 text-sm">Profil introuvable.</div>
        ) : (
          <div>
            {/* Header / Avatar / Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5 mb-5">
              <div className="flex items-center gap-4">
                <div className="w-14 sm:w-16 h-14 sm:h-16 rounded-2xl bg-slate-900 text-white font-black text-xl sm:text-2xl flex items-center justify-center shadow-md flex-shrink-0">
                  {profile.username.slice(0, 2).toUpperCase()}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg sm:text-xl font-black text-slate-900">{profile.username}</h3>
                    {profile.team && (
                      <span className="text-xs font-mono font-extrabold text-red-600 bg-red-50 px-2 py-0.5 rounded border border-red-200">
                        {profile.team.tag}
                      </span>
                    )}
                    <span className="text-[10px] font-bold uppercase bg-slate-100 text-slate-600 px-2 py-0.5 rounded">
                      {profile.country_code || 'FR'}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Membre certifié VANTEX • {profile.followers_count} Abonnés • {profile.following_count} Abonnements
                  </p>
                </div>
              </div>

              {isOwnProfile ? (
                <button
                  onClick={() => setIsEditing(!isEditing)}
                  className="px-3.5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg font-bold text-xs shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto"
                >
                  <Edit3 className="w-3.5 h-3.5 text-red-600" />
                  {isEditing ? 'Fermer l\'Édition' : 'Modifier mon profil'}
                </button>
              ) : (
                <button
                  onClick={handleFollowToggle}
                  disabled={actionLoading}
                  className={`px-4 py-2 rounded-lg font-bold text-xs shadow-sm transition flex items-center gap-1.5 self-start sm:self-auto ${
                    following
                      ? 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                      : 'bg-red-600 hover:bg-red-700 text-white'
                  }`}
                >
                  {following ? <UserCheck className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
                  {following ? 'Abonné' : 'Suivre'}
                </button>
              )}
            </div>

            {/* Inline Profile Editing Form */}
            {isEditing && (
              <form onSubmit={handleSaveProfile} className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-5 space-y-3">
                <h4 className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Edit3 className="w-4 h-4 text-red-600" />
                  Personnaliser vos Informations
                </h4>

                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Bio / Style de Trading</label>
                  <textarea
                    rows={2}
                    value={editBio}
                    onChange={(e) => setEditBio(e.target.value)}
                    placeholder="Ex: Scalper agressif sur le Nasdaq et l'EUR/USD, spécialisé Price Action..."
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-600 bg-white"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nationalité</label>
                    <select
                      value={editCountry}
                      onChange={(e) => setEditCountry(e.target.value)}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-bold focus:outline-none focus:border-red-600 bg-white"
                    >
                      <option value="HT">🇭🇹 Haïti</option>
                      <option value="FR">🇫🇷 France</option>
                      <option value="US">🇺🇸 États-Unis</option>
                      <option value="CA">🇨🇦 Canada</option>
                      <option value="BE">🇧🇪 Belgique</option>
                      <option value="CH">🇨🇭 Suisse</option>
                      <option value="GB">🇬🇧 Royaume-Uni</option>
                      <option value="DE">🇩🇪 Allemagne</option>
                      <option value="MQ">🇲🇶 Martinique</option>
                      <option value="GP">🇬🇵 Guadeloupe</option>
                      <option value="DJ">🇩🇯 Djibouti</option>
                      <option value="SN">🇸🇳 Sénégal</option>
                      <option value="CI">🇨🇮 Côte d'Ivoire</option>
                      <option value="CM">🇨🇲 Cameroun</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Prix Indicatif Mercato (TC)</label>
                    <input
                      type="number"
                      step="100"
                      min="500"
                      value={editAskingPrice}
                      onChange={(e) => setEditAskingPrice(Number(e.target.value))}
                      className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs font-mono font-bold focus:outline-none focus:border-red-600 bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Disponibilité Transfert</label>
                    <button
                      type="button"
                      onClick={() => setEditAvailable(!editAvailable)}
                      className={`w-full py-1.5 px-3 rounded-lg text-xs font-bold transition border ${
                        editAvailable
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-300'
                          : 'bg-white text-slate-600 border-slate-300'
                      }`}
                    >
                      {editAvailable ? '✓ Disponible au Mercato' : 'Non disponible'}
                    </button>
                  </div>
                </div>

                <div className="flex justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="px-3 py-1.5 bg-white border border-slate-200 text-slate-600 hover:bg-slate-100 rounded-lg text-xs font-bold transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={savingProfile}
                    className="px-4 py-1.5 bg-red-600 hover:bg-red-700 text-white rounded-lg text-xs font-bold shadow-sm transition flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {savingProfile ? 'Enregistrement...' : 'Enregistrer le Profil'}
                  </button>
                </div>
              </form>
            )}

            {/* VPR Banner */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mb-5 flex items-center justify-between">
              <div>
                <span className="block text-[10px] font-bold uppercase text-slate-400 tracking-wider">
                  VANTEX Player Rating (VPR)
                </span>
                <span className="text-2xl font-black text-red-600 font-mono">
                  {profile.vpr_score.toFixed(1)} <span className="text-xs text-slate-400 font-sans">/ 1000 pts</span>
                </span>
              </div>

              <div className="flex items-center gap-2 sm:gap-3">
                <div className="text-center bg-white px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400">🥇 Or</span>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-500 font-mono">{profile.podiums.gold}</span>
                </div>
                <div className="text-center bg-white px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400">🥈 Argent</span>
                  <span className="text-xs sm:text-sm font-extrabold text-slate-400 font-mono">{profile.podiums.silver}</span>
                </div>
                <div className="text-center bg-white px-2.5 sm:px-3 py-1.5 rounded-lg border border-slate-100 shadow-sm">
                  <span className="block text-[10px] font-bold text-slate-400">🥉 Bronze</span>
                  <span className="text-xs sm:text-sm font-extrabold text-amber-700 font-mono">{profile.podiums.bronze}</span>
                </div>
              </div>
            </div>

            {/* Bio */}
            {profile.bio && !isEditing && (
              <p className="text-xs text-slate-600 italic mb-5 bg-white p-3 rounded-lg border border-slate-100">
                "{profile.bio}"
              </p>
            )}

            {/* Trading Metrics Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6 font-mono text-center">
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="block text-[10px] text-slate-400 font-sans uppercase font-bold">Win Rate</span>
                <span className="text-sm font-black text-slate-900">{profile.win_rate}%</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="block text-[10px] text-slate-400 font-sans uppercase font-bold">Profit Factor</span>
                <span className="text-sm font-black text-slate-900">{profile.profit_factor}</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="block text-[10px] text-slate-400 font-sans uppercase font-bold">Moyenne Drawdown</span>
                <span className="text-sm font-black text-slate-900">{profile.avg_drawdown}%</span>
              </div>
              <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-100">
                <span className="block text-[10px] text-slate-400 font-sans uppercase font-bold">Tournois Joués</span>
                <span className="text-sm font-black text-slate-900">{profile.total_competitions_played}</span>
              </div>
            </div>

            {/* History of Competitions */}
            <div>
              <h4 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-2">
                Historique des Compétitions Récentes
              </h4>
              {(!profile.history || profile.history.length === 0) ? (
                <div className="p-4 bg-slate-50 rounded-lg text-center text-xs text-slate-400">
                  Aucun historique de compétition enregistré.
                </div>
              ) : (
                <div className="border border-slate-200 rounded-lg overflow-hidden">
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[380px] text-left text-xs font-mono">
                      <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                        <tr>
                          <th className="px-3 py-2">Tournoi</th>
                          <th className="px-3 py-2">Marché</th>
                          <th className="px-3 py-2">ROI</th>
                          <th className="px-3 py-2 text-right">Statut</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {profile.history.map((h: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            <td className="px-3 py-2 font-sans font-bold text-slate-900">{h.tournament_title}</td>
                            <td className="px-3 py-2 text-slate-500">{h.category}</td>
                            <td className={`px-3 py-2 font-bold ${h.roi_percent >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                              {h.roi_percent >= 0 ? '+' : ''}{h.roi_percent}%
                            </td>
                            <td className="px-3 py-2 text-right">
                              {h.is_disqualified ? (
                                <span className="text-[10px] font-bold text-red-700 bg-red-100 px-1.5 py-0.5 rounded">Disqualifié</span>
                              ) : (
                                <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-1.5 py-0.5 rounded">Terminé</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
