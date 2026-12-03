import React, { useEffect, useState } from 'react';
import { MercatoPlayer } from '@/types';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { UserCheck, ShieldCheck, Flame, Award, DollarSign, Send, CheckCircle2, Inbox, ArrowUpRight, ArrowDownLeft, XCircle, Clock } from 'lucide-react';

export const MercatoCatalog: React.FC = () => {
  const { user, fetchMe, setAuthModalOpen, addToast } = useStore();
  const [activeSubTab, setActiveSubTab] = useState<'catalog' | 'my-offers'>('catalog');
  const [players, setPlayers] = useState<MercatoPlayer[]>([]);
  const [myOffers, setMyOffers] = useState<{ received: any[]; sent: any[] }>({ received: [], sent: [] });
  const [loading, setLoading] = useState(true);
  const [isAvailable, setIsAvailable] = useState(user?.profile?.is_available_for_transfer || false);
  const [askingPrice, setAskingPrice] = useState(user?.profile?.asking_price_tc || 1500);
  const [selectedTarget, setSelectedTarget] = useState<MercatoPlayer | null>(null);
  const [offerAmount, setOfferAmount] = useState(2000);
  const [offerMessage, setOfferMessage] = useState('');
  const [sendingOffer, setSendingOffer] = useState(false);
  const [offerSuccess, setOfferSuccess] = useState(false);

  useEffect(() => {
    fetchPlayers();
    if (user) {
      fetchMyOffers();
    }
  }, [user]);

  const fetchPlayers = async () => {
    try {
      const data = await api.getMercatoPlayers();
      setPlayers(data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyOffers = async () => {
    try {
      const data = await api.getMyTransferOffers();
      setMyOffers(data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleAvailability = async () => {
    if (!user) {
      setAuthModalOpen(true);
      return;
    }
    const newStatus = !isAvailable;
    setIsAvailable(newStatus);
    try {
      await api.updateProfile({
        is_available_for_transfer: newStatus,
        asking_price_tc: Number(askingPrice),
      });
      await fetchMe();
      await fetchPlayers();
      addToast({
        type: 'success',
        title: 'Statut Mercato Mis à Jour',
        message: newStatus ? 'Vous êtes désormais visible sur le marché des transferts.' : 'Votre profil a été retiré de la liste des agents disponibles.'
      });
    } catch (err: any) {
      setIsAvailable(!newStatus);
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de mettre à jour la disponibilité'
      });
    }
  };

  const handleSendOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTarget) return;

    setSendingOffer(true);
    try {
      await api.createTransferOffer({
        target_user_id: selectedTarget.user_id,
        gross_amount_tc: Number(offerAmount),
        message: offerMessage,
      });
      setOfferSuccess(true);
      addToast({
        type: 'success',
        title: 'Offre de Recrutement Émise',
        message: `${offerAmount} TC séquestrés jusqu'à la réponse de ${selectedTarget.username}.`
      });
      await fetchMyOffers();
      setTimeout(() => {
        setOfferSuccess(false);
        setSelectedTarget(null);
      }, 2000);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: "Échec de l'Offre",
        message: err.message || "Erreur lors de l'émission de l'offre"
      });
    } finally {
      setSendingOffer(false);
    }
  };

  const handleAcceptOffer = async (offerId: string) => {
    try {
      const res = await api.acceptTransferOffer(offerId);
      addToast({
        type: 'success',
        title: 'Transfert Conclu !',
        message: res.message
      });
      await fetchMe();
      await fetchMyOffers();
      await fetchPlayers();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: "Erreur d'Acceptation",
        message: err.message || "Impossible d'accepter ce transfert"
      });
    }
  };

  const handleDeclineOffer = async (offerId: string) => {
    try {
      const res = await api.declineTransferOffer(offerId);
      addToast({
        type: 'info',
        title: 'Offre Déclinée',
        message: res.message
      });
      await fetchMyOffers();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || "Impossible de décliner l'offre"
      });
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* Mercato Header & Status Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 sm:p-6 mb-6 sm:mb-8 shadow-sm flex flex-col gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="px-2.5 py-0.5 bg-red-600 text-white rounded text-xs font-black uppercase tracking-wider">
              MERCATO OFFICIEL
            </span>
            <span className="text-xs text-slate-400 font-medium">Saison 2026/2027</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900">Marché des Transferts de Traders</h2>
          <p className="text-slate-500 text-sm mt-1">
            Recrutez les meilleurs talents pour votre écurie ou valorisez vos performances.
            Commission fixe 15%, fonds sécurisés sous séquestre.
          </p>
        </div>

        {/* Player Mercato Toggle */}
        {user && (
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 flex flex-col gap-2 sm:self-start sm:min-w-[280px]">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-slate-800">Statut Disponibilité Mercato</span>
              <button
                onClick={handleToggleAvailability}
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${
                  isAvailable ? 'bg-emerald-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    isAvailable ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
            <div className="text-xs text-slate-500">
              {isAvailable ? (
                <span className="text-emerald-700 font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Visible par les capitaines d'écuries
                </span>
              ) : (
                'Activez pour recevoir des propositions de transfert'
              )}
            </div>
          </div>
        )}
      </div>

      {/* Sub Tabs: Catalog vs My Offers — scrollable on mobile */}
      <div className="flex border-b border-slate-200 mb-6 overflow-x-auto -mx-4 px-4 gap-0">
        <button
          onClick={() => setActiveSubTab('catalog')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeSubTab === 'catalog' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <UserCheck className="w-4 h-4" />
          Catalogue ({players.length})
        </button>

        {user && (
          <button
            onClick={() => setActiveSubTab('my-offers')}
            className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 relative ${
              activeSubTab === 'my-offers' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Inbox className="w-4 h-4" />
            Mes Propositions
            {myOffers.received.filter((o) => o.status === 'PENDING').length > 0 && (
              <span className="w-5 h-5 rounded-full bg-red-600 text-white text-[10px] flex items-center justify-center font-bold">
                {myOffers.received.filter((o) => o.status === 'PENDING').length}
              </span>
            )}
          </button>
        )}
      </div>

      {activeSubTab === 'catalog' ? (
        /* TAB 1: PLAYERS CATALOG GRID */
        <div className="mb-6">
          <h3 className="text-lg font-bold text-slate-900 mb-4">Traders Disponibles au Recrutement</h3>

          {loading ? (
            <div className="p-12 text-center text-slate-400 text-sm">Chargement du catalogue...</div>
          ) : players.length === 0 ? (
            <div className="p-12 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-sm">
              Aucun trader n'a activé son statut disponible pour l'instant. Activez le vôtre ci-dessus !
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {players.map((p) => (
                <div
                  key={p.user_id}
                  className="bg-white border border-slate-200 rounded-xl p-5 hover:border-red-500 transition-all shadow-sm hover:shadow-md flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-sm shadow">
                          {p.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-base">{p.username}</h4>
                          <span className="text-xs text-slate-400 font-medium">
                            {p.current_team ? `Écurie: ${p.current_team}` : 'Agent Libre'}
                          </span>
                        </div>
                      </div>

                      {/* VPR Rating Badge */}
                      <div className="text-right">
                        <span className="block text-[10px] text-slate-400 font-bold uppercase">Note VPR</span>
                        <span className="text-xl font-black text-red-600 font-mono">
                          {p.vpr_score.toFixed(0)}
                        </span>
                      </div>
                    </div>

                    {/* Bio */}
                    <p className="text-xs text-slate-600 mb-4 line-clamp-2 italic">
                      "{p.bio || 'Trader passionné sur les devises et matières premières.'}"
                    </p>

                    {/* Stats Grid */}
                    <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-center text-xs mb-4">
                      <div>
                        <span className="block text-slate-400 text-[10px] uppercase font-semibold">Win Rate</span>
                        <span className="font-extrabold text-slate-900 font-mono">{p.win_rate}%</span>
                      </div>
                      <div>
                        <span className="block text-slate-400 text-[10px] uppercase font-semibold">Profit Factor</span>
                        <span className="font-extrabold text-slate-900 font-mono">{p.profit_factor}</span>
                      </div>
                      <div>
                        <span className="block text-slate-400 text-[10px] uppercase font-semibold">Max DD</span>
                        <span className="font-extrabold text-slate-900 font-mono">{p.avg_drawdown}%</span>
                      </div>
                    </div>
                  </div>

                  {/* Footer & Transfer Action */}
                  <div className="border-t border-slate-100 pt-4 flex items-center justify-between">
                    <div>
                      <span className="block text-[10px] text-slate-400 font-semibold uppercase">Prix Indicatif</span>
                      <span className="text-base font-extrabold text-slate-900 font-mono">
                        {p.asking_price_tc?.toLocaleString()} TC
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        if (!user) {
                          setAuthModalOpen(true);
                        } else {
                          setSelectedTarget(p);
                          setOfferAmount(p.asking_price_tc || 2000);
                        }
                      }}
                      className="px-4 py-2 bg-slate-900 hover:bg-red-600 text-white font-bold text-xs rounded-lg transition shadow-sm"
                    >
                      Proposer Recrutement
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        /* TAB 2: MY TRANSFER PROPOSALS */
        <div className="space-y-8 mb-6">
          {/* Section: Offres Reçues */}
          <div>
            <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
              <ArrowDownLeft className="w-5 h-5 text-emerald-600" />
              Propositions Reçues ({myOffers.received.length})
            </h3>
            {myOffers.received.length === 0 ? (
              <div className="p-8 bg-white border border-slate-200 rounded-xl text-center text-slate-400 text-xs">
                Vous n'avez reçu aucune offre de transfert pour l'instant. Assurez-vous d'activer votre statut de disponibilité ci-dessus !
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myOffers.received.map((offer) => {
                  const isPending = offer.status === 'PENDING';
                  return (
                    <div
                      key={offer.id}
                      className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm flex flex-col justify-between"
                    >
                      <div>
                        <div className="flex justify-between items-start mb-2">
                          <div>
                            <span className="text-xs font-bold text-slate-400">Offre de l'écurie</span>
                            <h4 className="text-base font-extrabold text-slate-900">
                              {offer.buyer_team_name} <span className="text-red-600 font-mono text-xs">{offer.buyer_team_tag}</span>
                            </h4>
                          </div>
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                              offer.status === 'ACCEPTED'
                                ? 'bg-emerald-100 text-emerald-800'
                                : offer.status === 'REJECTED'
                                ? 'bg-slate-100 text-slate-600'
                                : 'bg-amber-100 text-amber-800 animate-pulse'
                            }`}
                          >
                            {offer.status}
                          </span>
                        </div>

                        {offer.message && (
                          <p className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded-lg border border-slate-100 mb-3 italic">
                            "{offer.message}"
                          </p>
                        )}

                        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-lg border border-slate-100 text-xs mb-4">
                          <div>
                            <span className="block text-[10px] text-slate-400 font-semibold uppercase">Offre Brute</span>
                            <span className="font-bold text-slate-900 font-mono">{offer.gross_amount_tc.toLocaleString()} TC</span>
                          </div>
                          <div>
                            <span className="block text-[10px] text-emerald-600 font-bold uppercase">Votre Gain Net (85%)</span>
                            <span className="font-black text-emerald-700 font-mono text-sm">{offer.net_player_amount_tc.toLocaleString()} TC</span>
                          </div>
                        </div>
                      </div>

                      {isPending && (
                        <div className="flex gap-2 border-t border-slate-100 pt-3">
                          <button
                            onClick={() => handleDeclineOffer(offer.id)}
                            className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                          >
                            Décliner
                          </button>
                          <button
                            onClick={() => handleAcceptOffer(offer.id)}
                            className="flex-1 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs rounded-lg shadow-sm transition"
                          >
                            Accepter le Contrat (+{offer.net_player_amount_tc} TC)
                          </button>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Section: Offres Émises (si Capitaine) */}
          {myOffers.sent.length > 0 && (
            <div>
              <h3 className="text-lg font-bold text-slate-900 mb-3 flex items-center gap-2">
                <ArrowUpRight className="w-5 h-5 text-red-600" />
                Offres Émises par Votre Écurie ({myOffers.sent.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {myOffers.sent.map((offer) => (
                  <div key={offer.id} className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm text-xs">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-bold text-slate-900">Trader : {offer.target_username}</span>
                      <span className="font-mono font-bold text-red-600">{offer.gross_amount_tc} TC</span>
                    </div>
                    <span className="text-[10px] text-slate-400 block mb-1">Statut : {offer.status}</span>
                    {offer.message && <p className="text-slate-500 italic bg-slate-50 p-2 rounded">"{offer.message}"</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Offer Modal */}
      {selectedTarget && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              Proposition de Transfert — {selectedTarget.username}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              Les Transfer Coins seront séquestrés de la trésorerie de votre écurie jusqu'à acceptation ou expiration sous 48h.
            </p>

            {offerSuccess ? (
              <div className="p-6 text-center text-emerald-600 font-bold flex flex-col items-center gap-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-500 animate-bounce" />
                Offre officielle émise avec succès !
              </div>
            ) : (
              <form onSubmit={handleSendOffer} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Montant Brut Offert (en Transfer Coins)</label>
                  <input
                    type="number"
                    min="100"
                    value={offerAmount}
                    onChange={(e) => setOfferAmount(Number(e.target.value))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm font-mono font-bold focus:outline-none focus:border-red-600"
                    required
                  />
                  <div className="flex justify-between text-[11px] text-slate-400 mt-1">
                    <span>Commission VANTEX (15%) : {(offerAmount * 0.15).toFixed(0)} TC</span>
                    <span className="font-bold text-slate-700">Net Joueur : {(offerAmount * 0.85).toFixed(0)} TC</span>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Message d'accompagnement du Capitaine</label>
                  <textarea
                    rows={3}
                    placeholder="Nous recherchons un trader régulier pour le championnat par équipes de ce week-end..."
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-xs focus:outline-none focus:border-red-600"
                  />
                </div>

                <div className="flex gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setSelectedTarget(null)}
                    className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-lg transition"
                  >
                    Annuler
                  </button>
                  <button
                    type="submit"
                    disabled={sendingOffer}
                    className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold text-xs rounded-lg shadow-sm transition flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {sendingOffer ? 'Émission...' : 'Confirmer l\'Offre'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
