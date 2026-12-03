import React, { useState } from 'react';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import {
  Smartphone,
  Laptop,
  CheckCircle2,
  Copy,
  ExternalLink,
  RefreshCw,
  Unlink,
  Key,
  Server,
  ShieldCheck,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  Eye,
  EyeOff,
  Sparkles,
  Layers
} from 'lucide-react';

interface MetaTraderBridgeProps {
  onSyncComplete?: () => void;
}

export const MetaTraderBridge: React.FC<MetaTraderBridgeProps> = ({ onSyncComplete }) => {
  const { activeContestAccount, refreshTradingAccount, addToast } = useStore();

  const [connectModalOpen, setConnectModalOpen] = useState(false);
  const [guideModalOpen, setGuideModalOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Form for custom account binding
  const [customServer, setCustomServer] = useState('MetaQuotes-Demo');
  const [customLogin, setCustomLogin] = useState('');
  const [customPassword, setCustomPassword] = useState('');
  const [customPlatform, setCustomPlatform] = useState<'MT5' | 'MT4'>('MT5');

  if (!activeContestAccount) return null;

  const isConnected = Boolean(activeContestAccount.is_mt_connected);
  const mtLogin = activeContestAccount.mt_login;
  const mtPassword = activeContestAccount.mt_password;
  const mtServer = activeContestAccount.mt_server || 'MetaQuotes-Demo';
  const mtPlatform = activeContestAccount.mt_platform || 'MT5';

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    addToast({
      type: 'info',
      title: 'Copié dans le presse-papier',
      message: `${label} copié avec succès.`
    });
  };

  // 1. Auto-provision official tournament demo account
  const handleAutoProvision = async () => {
    setLoading(true);
    try {
      const res = await api.generateMetaTraderCredentials(activeContestAccount.id);
      addToast({
        type: 'success',
        title: 'Compte Démo MT5 Créé !',
        message: `Identifiants officiels générés : Login #${res.mt_login} sur ${res.mt_server}.`
      });
      await refreshTradingAccount(activeContestAccount.id);
      if (onSyncComplete) onSyncComplete();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur de génération',
        message: err.message || 'Impossible de générer le compte démo'
      });
    } finally {
      setLoading(false);
    }
  };

  // 2. Connect user's own existing account
  const handleConnectCustom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!customLogin || !customPassword) return;

    setLoading(true);
    try {
      const res = await api.connectMetaTrader(activeContestAccount.id, {
        mt_server: customServer,
        mt_login: customLogin,
        mt_password: customPassword,
        mt_platform: customPlatform
      });
      addToast({
        type: 'success',
        title: 'Passerelle MetaTrader Reliée',
        message: res.message || 'Compte relié avec succès.'
      });
      setConnectModalOpen(false);
      await refreshTradingAccount(activeContestAccount.id);
      if (onSyncComplete) onSyncComplete();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Échec de connexion',
        message: err.message || 'Impossible de relier ce compte MT5'
      });
    } finally {
      setLoading(false);
    }
  };

  // 3. Manual sync
  const handleManualSync = async () => {
    setSyncing(true);
    try {
      await api.syncMetaTrader(activeContestAccount.id);
      addToast({
        type: 'info',
        title: 'Synchronisation Réussie',
        message: 'Les positions et l\'équité ont été actualisées depuis MetaTrader.'
      });
      await refreshTradingAccount(activeContestAccount.id);
      if (onSyncComplete) onSyncComplete();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur de synchronisation',
        message: err.message || 'Erreur lors du contact avec le serveur MT5'
      });
    } finally {
      setSyncing(false);
    }
  };

  // 4. Disconnect
  const handleDisconnect = async () => {
    if (!confirm('Voulez-vous vraiment détacher ce compte MetaTrader du tournoi ?')) return;
    try {
      await api.disconnectMetaTrader(activeContestAccount.id);
      addToast({
        type: 'info',
        title: 'Passerelle Déconnectée',
        message: 'Le compte a été dissocié du tournoi.'
      });
      await refreshTradingAccount(activeContestAccount.id);
      if (onSyncComplete) onSyncComplete();
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de déconnecter'
      });
    }
  };

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm transition">
      {/* ── State A: Connected to MetaTrader ── */}
      {isConnected ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 font-extrabold text-xs">
                {mtPlatform}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-xs font-black text-slate-900 uppercase tracking-wider">
                    Passerelle {mtPlatform} Connectée
                  </span>
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 font-mono">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    EN DIRECT
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 font-sans">
                  Tradez librement depuis votre mobile ou PC. Tout ordre exécuté sur MetaTrader met à jour votre classement VANTEX.
                </p>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="flex items-center gap-2">
              <button
                onClick={handleManualSync}
                disabled={syncing}
                title="Forcer la synchronisation immédiate"
                className="px-3 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-bold text-slate-700 transition flex items-center gap-1.5 shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 text-slate-600 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Synchronisation...' : 'Synchroniser'}</span>
              </button>

              <button
                onClick={() => setGuideModalOpen(true)}
                title="Comment configurer son téléphone"
                className="px-2.5 py-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-xs font-semibold text-slate-600 transition flex items-center gap-1"
              >
                <HelpCircle className="w-3.5 h-3.5 text-slate-500" />
                <span className="hidden sm:inline">Guide Mobile</span>
              </button>

              <button
                onClick={handleDisconnect}
                title="Détacher ce compte"
                className="p-1.5 text-slate-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition"
              >
                <Unlink className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Credentials Display Grid with 1-Click Copy */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 font-mono text-xs">
            {/* Server */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="block text-[10px] text-slate-400 font-bold uppercase font-sans">Serveur Broker</span>
                <span className="font-extrabold text-slate-900">{mtServer}</span>
              </div>
              <button
                onClick={() => copyToClipboard(mtServer, 'Serveur')}
                className="p-1 text-slate-400 hover:text-slate-800 transition"
                title="Copier le serveur"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Login */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="block text-[10px] text-slate-400 font-bold uppercase font-sans">Numéro de Compte (Login)</span>
                <span className="font-extrabold text-slate-900">{mtLogin || '—'}</span>
              </div>
              {mtLogin && (
                <button
                  onClick={() => copyToClipboard(mtLogin, 'Login')}
                  className="p-1 text-slate-400 hover:text-slate-800 transition"
                  title="Copier l'identifiant"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Password */}
            <div className="flex items-center justify-between p-2.5 bg-slate-50 border border-slate-200 rounded-lg">
              <div>
                <span className="block text-[10px] text-slate-400 font-bold uppercase font-sans">Mot de Passe</span>
                <span className="font-extrabold text-slate-900">
                  {showPassword ? mtPassword || '••••••••' : '••••••••••••'}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => setShowPassword(!showPassword)}
                  className="p-1 text-slate-400 hover:text-slate-800 transition"
                  title={showPassword ? 'Masquer' : 'Afficher'}
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
                {mtPassword && (
                  <button
                    onClick={() => copyToClipboard(mtPassword, 'Mot de passe')}
                    className="p-1 text-slate-400 hover:text-slate-800 transition"
                    title="Copier le mot de passe"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      ) : (
        /* ── State B: Not Connected — Onboarding Card ── */
        <div className="flex flex-col lg:flex-row items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center font-black text-xs shadow-sm flex-shrink-0 mt-0.5">
              MT5
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h4 className="text-sm font-black text-slate-900">
                  Liaison MetaTrader 5 (MT5 / MT4)
                </h4>
                <span className="text-[10px] font-bold uppercase px-2 py-0.5 bg-red-50 text-red-600 rounded-full border border-red-200 font-mono">
                  Optionnel & Recommandé
                </span>
              </div>
              <p className="text-xs text-slate-500 font-normal mt-0.5 max-w-xl">
                Préférez-vous trader sur votre téléphone ou logiciel MetaTrader ? Connectez votre compte démo : vos gains, pertes et Trailing Drawdown sont automatiquement reliés au tournoi VANTEX.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
            <button
              onClick={handleAutoProvision}
              disabled={loading}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-extrabold transition flex items-center justify-center gap-1.5 shadow-sm shadow-red-200"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{loading ? 'Création en cours...' : 'Générer mon Compte Démo MT5'}</span>
            </button>

            <button
              onClick={() => setConnectModalOpen(true)}
              disabled={loading}
              className="flex-1 sm:flex-none px-4 py-2.5 bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-xl text-xs font-bold transition flex items-center justify-center gap-1.5 shadow-xs"
            >
              <span>Relier un Compte Démo Existant</span>
            </button>
          </div>
        </div>
      )}

      {/* ── Modal 1: Connect Existing MT Account ── */}
      {connectModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-md w-full shadow-2xl relative text-slate-900">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-lg bg-red-600 text-white flex items-center justify-center font-bold text-xs">
                  MT
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900">Relier votre Compte Démo</h3>
                  <span className="text-[11px] text-slate-400">MetaTrader 4 ou MetaTrader 5</span>
                </div>
              </div>
              <button
                onClick={() => setConnectModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleConnectCustom} className="space-y-4 text-xs font-sans">
              {/* Platform selector */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Plateforme</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setCustomPlatform('MT5')}
                    className={`py-2 rounded-lg font-bold border transition ${
                      customPlatform === 'MT5'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    MetaTrader 5 (Recommandé)
                  </button>
                  <button
                    type="button"
                    onClick={() => setCustomPlatform('MT4')}
                    className={`py-2 rounded-lg font-bold border transition ${
                      customPlatform === 'MT4'
                        ? 'bg-slate-900 text-white border-slate-900'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100'
                    }`}
                  >
                    MetaTrader 4
                  </button>
                </div>
              </div>

              {/* Server selector */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Serveur Démo du Broker</label>
                <div className="flex gap-1.5 mb-1.5 flex-wrap">
                  {['MetaQuotes-Demo', 'ICMarketsSC-Demo', 'FTMO-Demo', 'Exness-MT5Trial'].map((srv) => (
                    <button
                      key={srv}
                      type="button"
                      onClick={() => setCustomServer(srv)}
                      className={`px-2 py-1 rounded text-[10px] font-mono font-bold border ${
                        customServer === srv
                          ? 'bg-red-50 text-red-600 border-red-200'
                          : 'bg-slate-50 text-slate-600 border-slate-200'
                      }`}
                    >
                      {srv}
                    </button>
                  ))}
                </div>
                <input
                  type="text"
                  placeholder="Ou saisissez le nom exact du serveur"
                  value={customServer}
                  onChange={(e) => setCustomServer(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              {/* Login */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">Numéro de Compte (Login)</label>
                <input
                  type="text"
                  placeholder="ex: 82910452"
                  value={customLogin}
                  onChange={(e) => setCustomLogin(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-red-600"
                  required
                />
              </div>

              {/* Password */}
              <div>
                <label className="block text-slate-700 font-bold mb-1">
                  Mot de passe (Trader ou Investisseur Lecture Seule)
                </label>
                <input
                  type="password"
                  placeholder="Mot de passe du compte démo"
                  value={customPassword}
                  onChange={(e) => setCustomPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg font-mono text-slate-900 focus:outline-none focus:border-red-600"
                  required
                />
                <span className="block text-[10px] text-slate-400 mt-1">
                  Astuce : Vous pouvez utiliser le mot de passe investisseur si vous préférez une lecture seule.
                </span>
              </div>

              {/* Actions */}
              <div className="flex gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setConnectModalOpen(false)}
                  className="flex-1 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl font-bold text-slate-700 transition"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 py-2.5 bg-red-600 hover:bg-red-700 text-white rounded-xl font-extrabold transition shadow-sm"
                >
                  {loading ? 'Vérification...' : 'Connecter'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Modal 2: Quick Mobile Guide ── */}
      {guideModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 max-w-lg w-full shadow-2xl relative text-slate-900">
            <div className="flex justify-between items-center border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-sm font-black text-slate-900 flex items-center gap-2">
                <Smartphone className="w-4 h-4 text-red-600" />
                Comment se connecter sur MetaTrader Mobile ?
              </h3>
              <button
                onClick={() => setGuideModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs text-slate-600 leading-relaxed font-sans">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <strong className="block text-slate-900 font-bold mb-1">Étape 1 : Ouvrez l'application MetaTrader 5</strong>
                <p>Téléchargez gratuitement MT5 sur l'App Store (iOS) ou Google Play Store (Android) si vous ne l'avez pas déjà.</p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <strong className="block text-slate-900 font-bold mb-1">Étape 2 : Allez dans Réglages $\to$ Nouveau Compte</strong>
                <p>
                  Dans la barre de recherche des brokers, tapez le nom du serveur : <strong className="text-red-600 font-mono">{mtServer}</strong>.
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <strong className="block text-slate-900 font-bold mb-1">Étape 3 : Entrez vos identifiants</strong>
                <p>
                  Collez le <strong>Login ({mtLogin})</strong> et votre <strong>Mot de passe</strong>. Cliquez sur Connexion. Vous pouvez désormais trader !
                </p>
              </div>
            </div>

            <button
              onClick={() => setGuideModalOpen(false)}
              className="w-full mt-4 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-xl font-bold text-xs transition"
            >
              Compris !
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

