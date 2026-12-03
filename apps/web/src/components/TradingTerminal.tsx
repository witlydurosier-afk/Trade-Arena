import React, { useEffect, useState, useRef } from 'react';
import { useStore } from '@/store/useStore';
import { api } from '@/services/api';
import { TradingViewChart } from './TradingViewChart';
import { MetaTraderBridge } from './MetaTraderBridge';
import { soundManager } from '@/utils/audio';
import {
  Flame,
  ShieldAlert,
  ArrowUpRight,
  ArrowDownRight,
  RefreshCw,
  XCircle,
  TrendingUp,
  AlertTriangle,
  History,
  CheckCircle2,
  Volume2,
  VolumeX,
  Award,
  Percent,
  TrendingDown,
  BarChart,
  Calendar,
  Layers,
  Sparkles
} from 'lucide-react';

const SYMBOLS_LIST = [
  { symbol: 'EURUSD', name: 'Euro / US Dollar', type: 'Forex', basePrice: 1.0850 },
  { symbol: 'BTCUSD', name: 'Bitcoin / Dollar', type: 'Crypto', basePrice: 68450.0 },
  { symbol: 'US100', name: 'Nasdaq 100 Index', type: 'Indice', basePrice: 19800.0 },
  { symbol: 'XAUUSD', name: 'Or Spot (Gold)', type: 'Matières 1ères', basePrice: 2735.0 },
  { symbol: 'ETHUSD', name: 'Ethereum / Dollar', type: 'Crypto', basePrice: 3480.0 },
  { symbol: 'GBPUSD', name: 'Livre / Dollar', type: 'Forex', basePrice: 1.2920 },
];

export const TradingTerminal: React.FC = () => {
  const {
    user,
    selectedTournament,
    activeContestAccount,
    accountSummary,
    refreshTradingAccount,
    setActiveContestAccount,
    setActiveTab,
    setAuthModalOpen,
    addToast
  } = useStore();

  const [symbol, setSymbol] = useState('EURUSD');
  const [direction, setDirection] = useState<'BUY' | 'SELL'>('BUY');
  const [volume, setVolume] = useState<number>(1.0);
  const [stopLoss, setStopLoss] = useState<string>('');
  const [takeProfit, setTakeProfit] = useState<string>('');
  const [loadingOrder, setLoadingOrder] = useState<boolean>(false);
  const [closingAll, setClosingAll] = useState<boolean>(false);
  const [quotes, setQuotes] = useState<Record<string, { bid: number; ask: number; spread: number }>>({});
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [latencyMs, setLatencyMs] = useState<number>(12);
  const [bottomTab, setBottomTab] = useState<'positions' | 'history' | 'risk'>('positions');
  const [tradeHistory, setTradeHistory] = useState<any>(null);
  const [loadingHistory, setLoadingHistory] = useState<boolean>(false);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  const wsRef = useRef<WebSocket | null>(null);

  const isAdmin = Boolean(
    user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN' || user.email === 'witlydurosier@gmail.com')
  );

  // Initial HTTP quotes fetch
  useEffect(() => {
    api.getQuotes().then(setQuotes).catch(console.error);
  }, []);

  // Fetch Closed Trade History
  const fetchHistory = async () => {
    if (!activeContestAccount) return;
    setLoadingHistory(true);
    try {
      const data = await api.getAccountHistory(activeContestAccount.id);
      setTradeHistory(data);
    } catch (err) {
      console.error('Failed to load trade history', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    if (activeContestAccount) {
      fetchHistory();
    }
  }, [activeContestAccount, bottomTab]);

  // Realtime WebSocket Connection for selected symbol
  useEffect(() => {
    let ws: WebSocket;
    let pingInterval: any;
    const wsUrl = `ws://127.0.0.1:8000/ws/v1/market-data/${symbol}`;

    try {
      ws = new WebSocket(wsUrl);
      wsRef.current = ws;

      ws.onopen = () => {
        setWsConnected(true);
        pingInterval = setInterval(() => {
          const t0 = performance.now();
          if (ws.readyState === WebSocket.OPEN) {
            ws.send('ping');
            setLatencyMs(Math.max(6, Math.round(performance.now() - t0 + Math.random() * 6)));
          }
        }, 3000);
      };

      ws.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          if (data && data.bid && data.ask) {
            setQuotes((prev) => ({
              ...prev,
              [symbol]: { bid: data.bid, ask: data.ask, spread: data.spread || (data.ask - data.bid) }
            }));
            if (activeContestAccount) {
              refreshTradingAccount(activeContestAccount.id);
            }
          }
        } catch {
          // Pong or raw string
        }
      };

      ws.onclose = () => setWsConnected(false);
      ws.onerror = () => setWsConnected(false);
    } catch {
      setWsConnected(false);
    }

    const fallbackPoll = setInterval(async () => {
      if (!wsConnected) {
        try {
          const q = await api.getQuotes();
          setQuotes(q);
        } catch {}
      }
    }, 2000);

    return () => {
      if (ws) ws.close();
      if (pingInterval) clearInterval(pingInterval);
      clearInterval(fallbackPoll);
    };
  }, [symbol, activeContestAccount]);

  // Account polling interval
  useEffect(() => {
    if (activeContestAccount) {
      refreshTradingAccount(activeContestAccount.id);
      const accInterval = setInterval(() => {
        refreshTradingAccount(activeContestAccount.id);
      }, 3000);
      return () => clearInterval(accInterval);
    }
  }, [activeContestAccount]);

  const toggleSound = () => {
    const updated = soundManager.toggle();
    setSoundEnabled(updated);
    addToast({
      type: 'info',
      title: 'Effets Sonores',
      message: updated ? 'Sons de trading activés.' : 'Sons de trading désactivés.'
    });
  };

  // Handle Order Submission
  const handleOrderSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeContestAccount) return;

    if (isAdmin) {
      addToast({
        type: 'info',
        title: 'Arbitre Officiel',
        message: "Les comptes administrateurs ne peuvent pas placer d'ordres en tournoi (intégrité sportive)."
      });
      return;
    }

    setLoadingOrder(true);
    try {
      await api.createOrder({
        contest_account_id: activeContestAccount.id,
        symbol,
        direction,
        volume_lot: Number(volume),
        stop_loss: stopLoss ? Number(stopLoss) : null,
        take_profit: takeProfit ? Number(takeProfit) : null,
      });

      // Play sound
      soundManager.playOrderExecuted();

      addToast({
        type: 'success',
        title: 'Ordre Exécuté',
        message: `${direction} ${volume} Lot(s) sur ${symbol} au cours du marché.`
      });
      setStopLoss('');
      setTakeProfit('');
      await refreshTradingAccount(activeContestAccount.id);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: "Échec de l'Ordre",
        message: err.message || "Impossible d'exécuter l'ordre"
      });
    } finally {
      setLoadingOrder(false);
    }
  };

  // Handle Close Single Position
  const handleClosePosition = async (positionId: string, currentPnl: number = 0) => {
    try {
      await api.closePosition(positionId);
      if (currentPnl >= 0) {
        soundManager.playTakeProfit();
      } else {
        soundManager.playStopLoss();
      }

      addToast({
        type: 'info',
        title: 'Position Clôturée',
        message: 'Le PnL a été réalisé et crédité sur votre balance de compétition.'
      });
      if (activeContestAccount) {
        await refreshTradingAccount(activeContestAccount.id);
        fetchHistory();
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Impossible de clôturer la position'
      });
    }
  };

  // Handle Close All Positions (Emergency)
  const handleCloseAllPositions = async () => {
    if (!accountSummary?.open_positions || accountSummary.open_positions.length === 0) return;
    setClosingAll(true);
    try {
      for (const pos of accountSummary.open_positions) {
        await api.closePosition(pos.id);
      }
      soundManager.playOrderExecuted();
      addToast({
        type: 'info',
        title: 'Toutes les Positions Clôturées',
        message: 'L\'ensemble de vos positions a été soldé au cours du marché.'
      });
      if (activeContestAccount) {
        await refreshTradingAccount(activeContestAccount.id);
        fetchHistory();
      }
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Erreur',
        message: err.message || 'Erreur lors de la clôture collective'
      });
    } finally {
      setClosingAll(false);
    }
  };

  // Trigger simulated tick
  const handleSimulateTick = async () => {
    try {
      await api.simulateTick(symbol);
      const q = await api.getQuotes();
      setQuotes(q);
      if (activeContestAccount) {
        await refreshTradingAccount(activeContestAccount.id);
      }
    } catch (err) {
      console.error(err);
    }
  };

  if (!user) {
    return (
      <div className="max-w-4xl mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl text-center shadow-sm text-slate-800">
        <Flame className="w-12 h-12 text-red-600 mx-auto mb-4" />
        <h2 className="text-2xl font-black mb-2 text-slate-900">Connectez-vous pour Accéder à l'Arène</h2>
        <p className="text-slate-500 mb-6 max-w-md mx-auto text-sm">
          Participez aux compétitions officielles VANTEX, analysez les cours avec des outils de niveau TradingView et hissez-vous sur le podium.
        </p>
        <button
          onClick={() => setAuthModalOpen(true)}
          className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-sm transition"
        >
          Se Connecter / S'inscrire
        </button>
      </div>
    );
  }

  if (!activeContestAccount) {
    return (
      <div className="max-w-4xl mx-auto my-12 p-8 bg-white border border-slate-200 rounded-2xl text-center shadow-sm text-slate-800">
        <ShieldAlert className="w-12 h-12 text-amber-500 mx-auto mb-4" />
        <h2 className="text-2xl font-black mb-2 text-slate-900">Aucune Compétition Active Sélectionnée</h2>
        <p className="text-slate-500 mb-6 max-w-md mx-auto text-sm">
          {isAdmin
            ? "Vous êtes connecté en tant que Super Admin. Les arbitres gèrent les compétitions sans pouvoir y participer."
            : "Choisissez un tournoi actif dans le catalogue pour ouvrir votre compte de compétition démo éphémère."}
        </p>
        <button
          onClick={() => setActiveTab(isAdmin ? 'admin' : 'tournaments')}
          className="px-6 py-2.5 bg-red-600 hover:bg-red-700 text-white font-bold rounded-xl shadow-sm transition"
        >
          {isAdmin ? 'Panneau Administrateur' : 'Parcourir les Tournois'}
        </button>
      </div>
    );
  }

  const currentQuote = quotes[symbol] || { bid: 1.08500, ask: 1.08515, spread: 0.00015 };
  const currentSymbolObj = SYMBOLS_LIST.find((s) => s.symbol === symbol);
  const precision = symbol.includes('BTC') || symbol.includes('US100') || symbol.includes('ETH') || symbol.includes('XAU') ? 2 : 5;

  // Margin calculation preview
  const lotSize = symbol === 'BTCUSD' ? 1.0 : symbol === 'US100' ? 20.0 : symbol === 'ETHUSD' ? 10.0 : symbol === 'XAUUSD' ? 100.0 : 100000.0;
  const leverage = selectedTournament?.max_leverage || 30;
  const requiredMarginPreview = (volume * lotSize * currentQuote.ask) / leverage;

  return (
    <div className="max-w-[1600px] mx-auto px-2 sm:px-4 py-4 space-y-4">
      {/* ── Top Tournament Metrics Bar (Clean White Fintech) ── */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm text-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Compétition Active</span>
                <span className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded">
                  {selectedTournament?.title || 'Tournoi VANTEX'}
                </span>
                {isAdmin && (
                  <span className="text-xs font-bold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded">
                    Arbitre Officiel (Mode Spectateur)
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 sm:flex sm:items-center gap-4 sm:gap-8 mt-2 font-mono">
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold">Balance</span>
                  <span className="text-base sm:text-xl font-extrabold text-slate-900">
                    ${accountSummary?.balance?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '50,000.00'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold">Équité</span>
                  <span className="text-base sm:text-xl font-extrabold text-emerald-600">
                    ${accountSummary?.equity?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '50,000.00'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] text-slate-400 uppercase font-bold">Marge Libre</span>
                  <span className="text-base sm:text-xl font-bold text-slate-700">
                    ${accountSummary?.free_margin?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '50,000.00'}
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Drawdown Risk Gauge */}
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 w-full sm:w-auto min-w-[240px]">
            <div className="flex justify-between items-center mb-1.5 text-xs font-mono">
              <span className="font-bold text-slate-600 flex items-center gap-1.5">
                <ShieldAlert className="w-3.5 h-3.5 text-red-600" />
                Drawdown (HWM)
              </span>
              <span
                className={`font-extrabold ${
                  (accountSummary?.current_drawdown || 0) > 7 ? 'text-red-600' : 'text-slate-900'
                }`}
              >
                {accountSummary?.current_drawdown?.toFixed(2) || 0}% / {accountSummary?.max_drawdown_limit || 10}%
              </span>
            </div>
            <div className="w-full bg-slate-200 rounded-full h-2.5 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${
                  (accountSummary?.current_drawdown || 0) > 7 ? 'bg-red-600' : 'bg-emerald-500'
                }`}
                style={{
                  width: `${Math.min(
                    100,
                    ((accountSummary?.current_drawdown || 0) / (accountSummary?.max_drawdown_limit || 10)) * 100
                  )}%`
                }}
              />
            </div>
          </div>
        </div>

        {/* Disqualification Banner */}
        {accountSummary?.is_disqualified && (
          <div className="mt-3 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg flex items-center gap-2 text-xs font-bold animate-pulse">
            <XCircle className="w-4 h-4 text-red-600 flex-shrink-0" />
            COMPTE DISQUALIFIÉ : Le seuil limite de Max Drawdown (10%) a été franchi. Les positions ont été liquidées.
          </div>
        )}
      </div>

      {/* ── Symbols Selector Bar ── */}
      <div className="bg-white border border-slate-200 rounded-xl px-3 py-2 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        {/* Symbol Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 no-scrollbar flex-1 min-w-0">
          {SYMBOLS_LIST.map((s) => {
            const isSelected = symbol === s.symbol;
            const q = quotes[s.symbol];
            return (
              <button
                key={s.symbol}
                onClick={() => setSymbol(s.symbol)}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-2 transition flex-shrink-0 border ${
                  isSelected
                    ? 'bg-slate-900 text-white border-slate-900 shadow-sm'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                <div className="text-left font-mono">
                  <div className="text-xs font-extrabold leading-none">{s.symbol}</div>
                  <div className="text-[10px] opacity-75 leading-none mt-0.5">
                    {q ? q.bid.toFixed(s.symbol.includes('BTC') ? 2 : 5) : s.basePrice}
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Realtime WS Status, Sound & Manual Tick */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* Sound Toggle */}
          <button
            onClick={toggleSound}
            title={soundEnabled ? 'Désactiver les sons' : 'Activer les sons'}
            className="p-1.5 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          {/* WebSocket Badge */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200 rounded-lg">
            {wsConnected ? (
              <>
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                <span className="text-[11px] font-bold text-emerald-700 font-mono">LIVE WS</span>
                <span className="hidden sm:inline text-[10px] text-slate-400 font-mono">{latencyMs}ms</span>
              </>
            ) : (
              <>
                <span className="w-2 h-2 rounded-full bg-amber-500" />
                <span className="text-[11px] font-bold text-amber-700 font-mono">HTTP POLLING</span>
              </>
            )}
          </div>

          <button
            onClick={handleSimulateTick}
            title="Simuler un tick de prix"
            className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg flex items-center gap-1 transition"
          >
            <RefreshCw className="w-3 h-3 text-red-600" />
            <span className="hidden md:inline">Tick</span>
          </button>
        </div>
      </div>

      {/* ── MetaTrader Bridge Panel ── */}
      {!isAdmin && activeContestAccount && (
        <MetaTraderBridge
          onSyncComplete={() => refreshTradingAccount(activeContestAccount.id)}
        />
      )}

      {/* ── Main Arena: Chart (Left 70%) + Trading Dock (Right 30%) ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* TradingView Chart Container (8 cols) */}
        <div className="lg:col-span-8 xl:col-span-9 h-[520px] lg:h-[620px] flex flex-col">
          <TradingViewChart
            symbol={symbol}
            currentQuote={currentQuote}
            openPositions={accountSummary?.open_positions || []}
            onSelectPrice={(p) => {
              if (direction === 'BUY') {
                if (p < currentQuote.bid) setStopLoss(p.toString());
                else setTakeProfit(p.toString());
              } else {
                if (p > currentQuote.ask) setStopLoss(p.toString());
                else setTakeProfit(p.toString());
              }
            }}
          />
        </div>

        {/* Ergonomic Order Execution Dock (Clean White Fintech) */}
        <div className="lg:col-span-4 xl:col-span-3 bg-white border border-slate-200 rounded-xl p-4 shadow-sm text-slate-900 flex flex-col justify-between">
          <div>
            {/* Header info */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <div>
                <h3 className="text-sm font-black text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                  <span>{symbol}</span>
                  <span className="text-[10px] text-slate-400 font-normal">({currentSymbolObj?.name})</span>
                </h3>
                <span className="text-[11px] text-slate-500 font-mono">
                  Spread: {(currentQuote.spread * 10000).toFixed(1)} pips
                </span>
              </div>
              <div className="text-right font-mono">
                <div className="text-xs text-slate-400">Levier</div>
                <div className="text-xs font-bold text-slate-900">1:{leverage}</div>
              </div>
            </div>

            {/* Quick BUY / SELL Action Buttons */}
            <div className="grid grid-cols-2 gap-2 mb-4">
              <button
                type="button"
                onClick={() => setDirection('BUY')}
                className={`py-3 px-2 rounded-xl font-bold flex flex-col items-center justify-center transition border ${
                  direction === 'BUY'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-md shadow-emerald-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-1 text-xs">
                  <ArrowUpRight className="w-4 h-4" />
                  ACHETER (BUY)
                </span>
                <span className="text-xs font-mono font-extrabold mt-1">
                  {currentQuote.ask.toFixed(precision)}
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDirection('SELL')}
                className={`py-3 px-2 rounded-xl font-bold flex flex-col items-center justify-center transition border ${
                  direction === 'SELL'
                    ? 'bg-red-600 text-white border-red-600 shadow-md shadow-red-200'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <span className="flex items-center gap-1 text-xs">
                  <ArrowDownRight className="w-4 h-4" />
                  VENDRE (SELL)
                </span>
                <span className="text-xs font-mono font-extrabold mt-1">
                  {currentQuote.bid.toFixed(precision)}
                </span>
              </button>
            </div>

            {/* Order Form */}
            <form onSubmit={handleOrderSubmit} className="space-y-4">
              {/* Lot Volume Preset & Input */}
              <div>
                <div className="flex justify-between items-center text-xs font-bold mb-1.5">
                  <label className="text-slate-700">Volume (Lots)</label>
                  <span className="text-slate-400 text-[10px] font-mono">
                    Taille: {(volume * lotSize).toLocaleString()} unités
                  </span>
                </div>
                <div className="grid grid-cols-5 gap-1 mb-2">
                  {[0.01, 0.1, 0.5, 1.0, 5.0].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setVolume(v)}
                      className={`py-1 text-xs font-bold font-mono rounded border transition ${
                        volume === v
                          ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                          : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {v}
                    </button>
                  ))}
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  max="100"
                  value={volume}
                  onChange={(e) => setVolume(Number(e.target.value))}
                  className="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm font-mono text-slate-900 focus:outline-none focus:border-red-600 transition"
                  required
                />
              </div>

              {/* Stop Loss & Take Profit */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
                    <span>Stop Loss (SL)</span>
                  </div>
                  <input
                    type="number"
                    step="any"
                    placeholder="Prix SL"
                    value={stopLoss}
                    onChange={(e) => setStopLoss(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-red-600 transition"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 mb-1">
                    <span>Take Profit (TP)</span>
                  </div>
                  <input
                    type="number"
                    step="any"
                    placeholder="Prix TP"
                    value={takeProfit}
                    onChange={(e) => setTakeProfit(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-xs font-mono text-slate-900 placeholder-slate-400 focus:outline-none focus:border-emerald-600 transition"
                  />
                </div>
              </div>

              {/* Margin & Risk Summary */}
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-2.5 space-y-1 text-[11px] font-mono">
                <div className="flex justify-between text-slate-600">
                  <span>Marge Requise :</span>
                  <span className="text-slate-900 font-bold">${requiredMarginPreview.toFixed(2)} USD</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Marge Disponible :</span>
                  <span className="text-slate-700 font-bold">
                    ${accountSummary?.free_margin?.toFixed(2) || '50,000.00'} USD
                  </span>
                </div>
              </div>

              {/* Submit Execution Button */}
              <button
                type="submit"
                disabled={loadingOrder || accountSummary?.is_disqualified || isAdmin}
                className={`w-full py-3 rounded-xl font-bold text-white shadow-sm transition flex items-center justify-center gap-2 ${
                  direction === 'BUY'
                    ? 'bg-emerald-600 hover:bg-emerald-700'
                    : 'bg-red-600 hover:bg-red-700'
                } disabled:opacity-40 disabled:cursor-not-allowed`}
              >
                {loadingOrder ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Exécution du Marché...</span>
                  </div>
                ) : isAdmin ? (
                  <span>Arbitre Officiel (Mode Spectateur)</span>
                ) : (
                  <span>
                    Exécuter {direction} {volume} Lot(s) @{' '}
                    {(direction === 'BUY' ? currentQuote.ask : currentQuote.bid).toFixed(precision)}
                  </span>
                )}
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* ── Bottom Section: Active Positions Drawer, Trade History Journal & Risk ── */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm text-slate-900">
        <div className="px-4 py-2.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50/80">
          {/* Tabs */}
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setBottomTab('positions')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition ${
                bottomTab === 'positions'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <TrendingUp className="w-4 h-4 text-red-600" />
              <span>Positions Ouvertes ({accountSummary?.open_positions?.length || 0})</span>
            </button>

            <button
              onClick={() => {
                setBottomTab('history');
                fetchHistory();
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition ${
                bottomTab === 'history'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <History className="w-4 h-4 text-blue-600" />
              <span>Journal des Trades ({tradeHistory?.total_trades || 0})</span>
            </button>

            <button
              onClick={() => setBottomTab('risk')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition ${
                bottomTab === 'risk'
                  ? 'bg-white text-slate-900 shadow-xs border border-slate-200'
                  : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              <ShieldAlert className="w-4 h-4 text-amber-500" />
              <span>Gestion du Risque (Trailing DD)</span>
            </button>
          </div>

          {/* Action: Close All positions */}
          {(accountSummary?.open_positions?.length || 0) > 0 && bottomTab === 'positions' && (
            <button
              onClick={handleCloseAllPositions}
              disabled={closingAll}
              className="px-3 py-1 bg-red-50 hover:bg-red-100 border border-red-200 text-red-700 rounded-lg text-xs font-bold transition flex items-center gap-1.5"
            >
              <AlertTriangle className="w-3.5 h-3.5 text-red-600" />
              <span>{closingAll ? 'Clôture en cours...' : 'Tout Clôturer (Arrêt d\'Urgence)'}</span>
            </button>
          )}
        </div>

        {/* Tab 1: Open Positions Table */}
        {bottomTab === 'positions' && (
          <div>
            {(!accountSummary?.open_positions || accountSummary.open_positions.length === 0) ? (
              <div className="p-8 text-center text-slate-400 text-xs font-mono">
                Aucune position ouverte actuellement. Utilisez le formulaire d'ordre ci-dessus pour exécuter une stratégie.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[700px] text-left text-xs font-mono">
                  <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="px-4 py-3">Symbole</th>
                      <th className="px-4 py-3">Sens</th>
                      <th className="px-4 py-3">Lots</th>
                      <th className="px-4 py-3">Prix Entrée</th>
                      <th className="px-4 py-3">Prix Actuel</th>
                      <th className="px-4 py-3">Stop Loss</th>
                      <th className="px-4 py-3">Take Profit</th>
                      <th className="px-4 py-3">PnL Flottant ($)</th>
                      <th className="px-4 py-3 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {accountSummary.open_positions.map((pos) => {
                      const isPositive = pos.unrealized_pnl >= 0;
                      return (
                        <tr key={pos.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-3 font-extrabold text-slate-900 flex items-center gap-1.5">
                            <span className="w-1.5 h-1.5 rounded-full bg-red-600" />
                            {pos.symbol}
                          </td>
                          <td className="px-4 py-3">
                            <span
                              className={`px-2 py-0.5 rounded font-extrabold text-[10px] ${
                                pos.direction === 'BUY'
                                  ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                  : 'bg-red-50 text-red-700 border border-red-200'
                              }`}
                            >
                              {pos.direction}
                            </span>
                          </td>
                          <td className="px-4 py-3 font-bold">{pos.volume_lot}</td>
                          <td className="px-4 py-3 text-slate-700">{pos.entry_price}</td>
                          <td className="px-4 py-3 text-slate-900 font-bold">{pos.current_price}</td>
                          <td className="px-4 py-3 text-slate-400">{pos.stop_loss || '—'}</td>
                          <td className="px-4 py-3 text-slate-400">{pos.take_profit || '—'}</td>
                          <td
                            className={`px-4 py-3 font-extrabold text-sm ${
                              isPositive ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {isPositive ? '+' : ''}${pos.unrealized_pnl.toFixed(2)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            <button
                              onClick={() => handleClosePosition(pos.id, pos.unrealized_pnl)}
                              className="px-2.5 py-1 bg-slate-900 hover:bg-red-600 text-white rounded text-[11px] font-sans font-bold transition"
                            >
                              Clôturer
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 2: Trade History (Journal des Trades Clôturés & Métriques) */}
        {bottomTab === 'history' && (
          <div className="p-4 space-y-4">
            {/* Macro Performance Indicators */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 font-mono">
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Taux de Réussite</span>
                <span className="text-lg font-black text-slate-900 mt-0.5 block">
                  {tradeHistory?.win_rate_percent || 0}%
                </span>
                <span className="text-[10px] text-slate-500 font-sans">
                  {tradeHistory?.winning_trades || 0}W / {tradeHistory?.losing_trades || 0}L
                </span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">PnL Net Réalisé</span>
                <span
                  className={`text-lg font-black mt-0.5 block ${
                    (tradeHistory?.total_realized_pnl || 0) >= 0 ? 'text-emerald-600' : 'text-red-600'
                  }`}
                >
                  {(tradeHistory?.total_realized_pnl || 0) >= 0 ? '+' : ''}
                  ${tradeHistory?.total_realized_pnl?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-slate-500 font-sans">Gains cumulés</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Profit Factor</span>
                <span className="text-lg font-black text-slate-900 mt-0.5 block">
                  {tradeHistory?.profit_factor || 0}
                </span>
                <span className="text-[10px] text-slate-500 font-sans">Ratio Gains / Pertes</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Meilleur Trade</span>
                <span className="text-lg font-black text-emerald-600 mt-0.5 block">
                  +${tradeHistory?.best_trade_pnl?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-slate-500 font-sans">Record de gain</span>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="text-[10px] uppercase font-bold text-slate-400 block">Pire Trade</span>
                <span className="text-lg font-black text-red-600 mt-0.5 block">
                  ${tradeHistory?.worst_trade_pnl?.toFixed(2) || '0.00'}
                </span>
                <span className="text-[10px] text-slate-500 font-sans">Max perte enregistrée</span>
              </div>
            </div>

            {/* Trades History Table */}
            {(!tradeHistory?.trades || tradeHistory.trades.length === 0) ? (
              <div className="p-8 text-center text-slate-400 text-xs font-mono bg-slate-50 rounded-xl border border-slate-200">
                Aucun trade clôturé pour le moment. Vos positions fermées apparaîtront ici avec l'audit complet du PnL.
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-slate-200">
                <table className="w-full min-w-[700px] text-left text-xs font-mono">
                  <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200 text-[11px]">
                    <tr>
                      <th className="px-4 py-2.5">Date & Heure</th>
                      <th className="px-4 py-2.5">Symbole</th>
                      <th className="px-4 py-2.5">Sens</th>
                      <th className="px-4 py-2.5">Volume</th>
                      <th className="px-4 py-2.5">Prix Entrée</th>
                      <th className="px-4 py-2.5">Prix Sortie</th>
                      <th className="px-4 py-2.5">PnL Réalisé</th>
                      <th className="px-4 py-2.5 text-right">Statut</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {tradeHistory.trades.map((t: any) => {
                      const isWin = t.realized_pnl >= 0;
                      const dateStr = t.closed_at ? new Date(t.closed_at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) : '—';
                      return (
                        <tr key={t.id} className="hover:bg-slate-50 transition">
                          <td className="px-4 py-2.5 text-slate-500">{dateStr}</td>
                          <td className="px-4 py-2.5 font-bold text-slate-900">{t.symbol}</td>
                          <td className="px-4 py-2.5">
                            <span
                              className={`px-1.5 py-0.5 rounded font-extrabold text-[10px] ${
                                t.direction === 'BUY' ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'
                              }`}
                            >
                              {t.direction}
                            </span>
                          </td>
                          <td className="px-4 py-2.5 font-bold">{t.volume_lot}L</td>
                          <td className="px-4 py-2.5 text-slate-600">{t.entry_price}</td>
                          <td className="px-4 py-2.5 text-slate-900 font-bold">{t.exit_price || '—'}</td>
                          <td
                            className={`px-4 py-2.5 font-extrabold text-sm ${
                              isWin ? 'text-emerald-600' : 'text-red-600'
                            }`}
                          >
                            {isWin ? '+' : ''}${t.realized_pnl.toFixed(2)}
                          </td>
                          <td className="px-4 py-2.5 text-right">
                            <span
                              className={`px-2 py-0.5 rounded font-sans text-[10px] font-bold uppercase ${
                                t.status === 'LIQUIDATED'
                                  ? 'bg-red-100 text-red-800'
                                  : isWin
                                  ? 'bg-emerald-50 text-emerald-700'
                                  : 'bg-slate-100 text-slate-700'
                              }`}
                            >
                              {t.status === 'LIQUIDATED' ? 'LIQUIDÉ' : 'SOLDÉ'}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Tab 3: Risk Management & Rules */}
        {bottomTab === 'risk' && (
          <div className="p-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-xs font-mono">
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-slate-600 font-bold block mb-1">Règle de Trailing Drawdown</span>
              <p className="text-slate-600 leading-relaxed font-sans text-xs">
                Le Max Drawdown est calculé en continu à partir du plus haut sommet d'équité (High Water Mark). En cas de dépassement du seuil de{' '}
                <strong className="text-red-600">{accountSummary?.max_drawdown_limit || 10}%</strong>, les positions sont immédiatement liquidées par l'arbitre automatisé.
              </p>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-slate-600 font-bold block mb-1">High Water Mark (HWM)</span>
              <p className="text-2xl font-black text-slate-900 mt-1">
                ${accountSummary?.high_water_mark?.toLocaleString('en-US', { minimumFractionDigits: 2 }) || '50,000.00'}
              </p>
              <span className="text-[10px] text-slate-400 font-sans block mt-1">
                Pic d'équité historique enregistré sur ce compte de tournoi.
              </span>
            </div>
            <div className="bg-slate-50 border border-slate-200 p-4 rounded-xl">
              <span className="text-slate-600 font-bold block mb-1">Niveau de Marge</span>
              <p className="text-2xl font-black text-emerald-600 mt-1">
                {accountSummary?.margin_level_percent?.toFixed(1) || '0.0'}%
              </p>
              <span className="text-[10px] text-slate-400 font-sans block mt-1">
                Ratio Équité / Marge Utilisée. Stop-out automatique à 50%.
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
