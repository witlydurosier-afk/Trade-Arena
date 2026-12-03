import React, { useState, useEffect } from 'react';
import { useStore } from '@/store/useStore';
import { api } from '@/services/api';
import { Flame, Coins, ShieldCheck, History, X, CheckCircle, CreditCard } from 'lucide-react';

export const WalletModal: React.FC = () => {
  const { isWalletModalOpen, setWalletModalOpen, wallet, fetchWallet, addToast } = useStore();
  const [tab, setTab] = useState<'buy' | 'ledger'>('buy');
  const [ledgerEntries, setLedgerEntries] = useState<any[]>([]);
  const [purchasing, setPurchasing] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (isWalletModalOpen && tab === 'ledger') {
      api.getLedger().then(setLedgerEntries).catch(console.error);
    }
  }, [isWalletModalOpen, tab]);

  if (!isWalletModalOpen) return null;

  const packs = [
    { id: 'STARTER', name: 'Pack Débutant', candles: 100, eur: 10, bonus: '' },
    { id: 'COMPETITOR', name: 'Pack Compétiteur', candles: 550, eur: 50, bonus: '+50 Offertes' },
    { id: 'PRO', name: 'Pack Pro Trader', candles: 1200, eur: 100, bonus: '+200 Offertes' },
    { id: 'LEGEND', name: 'Pack Légende', candles: 6500, eur: 500, bonus: '+1 500 Offertes' },
  ];

  const handlePurchase = async (pack: typeof packs[0]) => {
    setPurchasing(true);
    try {
      await api.purchaseCandles({
        pack_id: pack.id,
        amount_eur: pack.eur,
        candle_amount: pack.candles,
      });
      await fetchWallet();
      addToast({
        type: 'success',
        title: 'Paiement Validé',
        message: `+${pack.candles} Candles créditées sur votre compte avec succès.`
      });
      setSuccessMessage(`Félicitations ! Votre compte a été crédité de ${pack.candles} Candles.`);
      setTimeout(() => setSuccessMessage(''), 3000);
    } catch (err: any) {
      addToast({
        type: 'error',
        title: 'Échec de la Transaction',
        message: err.message || 'Erreur lors du paiement'
      });
    } finally {
      setPurchasing(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-slate-200 relative flex flex-col max-h-[90vh]">
        {/* Close Button */}
        <button
          onClick={() => setWalletModalOpen(false)}
          className="absolute top-4 sm:top-5 right-4 sm:right-5 text-slate-400 hover:text-slate-600 transition"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header & Balance Banner */}
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center flex-shrink-0">
            <Flame className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900">Portefeuille VANTEX</h3>
            <span className="text-xs text-slate-400">Journal financier audité & immuable</span>
          </div>
        </div>

        {/* Balances Display */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4 bg-slate-50 p-3 sm:p-4 rounded-xl border border-slate-200 mb-4 sm:mb-5">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-100 rounded-lg text-red-600">
              <Flame className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">Solde Candles</span>
              <span className="text-xl sm:text-2xl font-black text-red-600 font-mono">
                {wallet?.candle_balance?.toFixed(0) || 0}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 border-t sm:border-t-0 sm:border-l border-slate-200 pt-3 sm:pt-0 sm:pl-4">
            <div className="p-2.5 bg-slate-200 rounded-lg text-slate-700">
              <Coins className="w-5 h-5" />
            </div>
            <div>
              <span className="block text-[11px] font-bold uppercase text-slate-400">Transfer Coins (TC)</span>
              <span className="text-xl sm:text-2xl font-black text-slate-900 font-mono">
                {wallet?.transfer_coin_balance?.toFixed(0) || 0}
              </span>
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-slate-200 mb-4 overflow-x-auto">
          <button
            onClick={() => setTab('buy')}
            className={`pb-2.5 px-3 sm:px-4 font-bold text-xs uppercase tracking-wider transition border-b-2 whitespace-nowrap ${
              tab === 'buy' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Acheter des Candles
          </button>
          <button
            onClick={() => setTab('ledger')}
            className={`pb-2.5 px-3 sm:px-4 font-bold text-xs uppercase tracking-wider transition border-b-2 whitespace-nowrap ${
              tab === 'ledger' ? 'border-red-600 text-red-600' : 'border-transparent text-slate-400 hover:text-slate-700'
            }`}
          >
            Journal (Ledger)
          </button>
        </div>

        {/* Success Alert */}
        {successMessage && (
          <div className="mb-4 p-3 bg-emerald-50 text-emerald-800 rounded-lg border border-emerald-200 text-xs font-bold flex items-center gap-2">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            {successMessage}
          </div>
        )}

        {/* Tab 1: Buy Packs */}
        {tab === 'buy' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 overflow-y-auto pr-1">
            {packs.map((pack) => (
              <div
                key={pack.id}
                className="bg-white border border-slate-200 hover:border-red-500 rounded-xl p-4 transition-all shadow-sm flex flex-col justify-between"
              >
                <div>
                  <div className="flex justify-between items-start mb-1">
                    <span className="text-xs font-bold text-slate-900">{pack.name}</span>
                    {pack.bonus && (
                      <span className="text-[10px] font-extrabold text-red-600 bg-red-50 px-1.5 py-0.5 rounded">
                        {pack.bonus}
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-black text-slate-900 font-mono my-2">
                    {pack.candles.toLocaleString()} <span className="text-xs font-sans text-slate-500">Candles</span>
                  </div>
                </div>

                <button
                  onClick={() => handlePurchase(pack)}
                  disabled={purchasing}
                  className="w-full mt-2 py-2 bg-slate-900 hover:bg-red-600 text-white font-bold text-xs rounded-lg transition shadow-sm flex items-center justify-center gap-1.5"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  {pack.eur} € (Paiement Démo)
                </button>
              </div>
            ))}
          </div>
        )}

        {/* Tab 2: Ledger History */}
        {tab === 'ledger' && (
          <div className="overflow-y-auto max-h-[280px]">
            {ledgerEntries.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs">Aucune transaction enregistrée.</div>
            ) : (
              <table className="w-full text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200 sticky top-0">
                  <tr>
                    <th className="px-3 py-2">Date (UTC)</th>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2 text-right">Montant</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {ledgerEntries.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50">
                      <td className="px-3 py-2 text-slate-500">
                        {new Date(entry.created_at).toLocaleString('fr-FR')}
                      </td>
                      <td className="px-3 py-2 font-bold text-slate-800">{entry.entry_type}</td>
                      <td className="px-3 py-2 text-right font-extrabold text-slate-900">
                        {entry.amount} {entry.currency}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
