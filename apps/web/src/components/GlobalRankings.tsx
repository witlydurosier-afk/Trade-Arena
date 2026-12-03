import React, { useEffect, useState } from 'react';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Trophy, Medal, Award, Flame, Users, Shield, ArrowUpRight, DollarSign } from 'lucide-react';

export const GlobalRankings: React.FC = () => {
  const { setSelectedProfileUsername } = useStore();
  const [activeSubTab, setActiveSubTab] = useState<'traders' | 'teams' | 'mercato'>('traders');
  const [traders, setTraders] = useState<any[]>([]);
  const [teams, setTeams] = useState<any[]>([]);
  const [mercatoData, setMercatoData] = useState<{ top_valuations: any[]; historical_records: any[] }>({
    top_valuations: [],
    historical_records: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, [activeSubTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeSubTab === 'traders') {
        const data = await api.getGlobalTradersRanking();
        setTraders(data);
      } else if (activeSubTab === 'teams') {
        const data = await api.getGlobalTeamsRanking();
        setTeams(data);
      } else {
        const data = await api.getTransferMarketRecords();
        setMercatoData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-3 sm:px-4 py-4 sm:py-8">
      {/* Header */}
      <div className="mb-4 sm:mb-6">
        <div className="flex items-center gap-2 mb-1">
          <span className="px-2.5 py-0.5 bg-red-600 text-white rounded text-xs font-black uppercase tracking-wider">
            CLASSEMENTS OFFICIELS
          </span>
          <span className="text-xs text-slate-400 font-medium">Saison Permanente</span>
        </div>
        <h2 className="text-xl sm:text-2xl font-black text-slate-900">Leaderboards Mondiaux VANTEX</h2>
        <p className="text-slate-500 text-xs sm:text-sm">
          Classements certifiés des meilleurs traders, écuries et records du marché des transferts.
        </p>
      </div>

      {/* 3 Permanent Rankings Tabs — scrollable on mobile */}
      <div className="flex border-b border-slate-200 mb-6 overflow-x-auto -mx-4 px-4 gap-0">
        <button
          onClick={() => setActiveSubTab('traders')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeSubTab === 'traders'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Trophy className="w-4 h-4" />
          Global Traders (VPR)
        </button>

        <button
          onClick={() => setActiveSubTab('teams')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeSubTab === 'teams'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Users className="w-4 h-4" />
          Global Teams
        </button>

        <button
          onClick={() => setActiveSubTab('mercato')}
          className={`pb-3 px-3 sm:px-4 font-bold text-xs sm:text-sm transition border-b-2 flex items-center gap-1.5 whitespace-nowrap flex-shrink-0 ${
            activeSubTab === 'mercato'
              ? 'border-red-600 text-red-600'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <DollarSign className="w-4 h-4" />
          Records du Mercato
        </button>
      </div>

      {loading ? (
        <div className="p-16 text-center text-slate-400 text-sm">Chargement du classement...</div>
      ) : activeSubTab === 'traders' ? (
        /* TAB 1: GLOBAL TRADERS */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs font-mono">
              <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Rang</th>
                  <th className="px-4 py-3">Trader</th>
                  <th className="px-4 py-3">Score VPR</th>
                  <th className="px-4 py-3">Ligue / Division</th>
                  <th className="px-4 py-3">Win Rate</th>
                  <th className="px-4 py-3">Profit Factor</th>
                  <th className="px-4 py-3">Max DD</th>
                  <th className="px-4 py-3">Podiums (🥇/🥈/🥉)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {traders.map((t) => (
                  <tr
                    key={t.user_id}
                    className="hover:bg-slate-50 transition cursor-pointer"
                    onClick={() => setSelectedProfileUsername(t.username)}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5 font-extrabold text-slate-900">
                        {t.rank === 1 && <Trophy className="w-4 h-4 text-amber-500" />}
                        {t.rank === 2 && <Medal className="w-4 h-4 text-slate-400" />}
                        {t.rank === 3 && <Award className="w-4 h-4 text-amber-700" />}
                        #{t.rank}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-sans font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-slate-900 text-white font-bold flex items-center justify-center text-xs">
                          {t.username.slice(0, 2).toUpperCase()}
                        </div>
                        <div>
                          <span>{t.username}</span>
                          {t.team_tag && (
                            <span className="ml-1 text-[10px] font-mono text-red-600 font-extrabold">
                              {t.team_tag}
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-black text-red-600 text-sm">
                      {t.vpr_score.toFixed(1)}
                    </td>
                    <td className="px-4 py-3 font-sans">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                        t.division === 'Apex Arena'
                          ? 'bg-red-100 text-red-800 border border-red-200'
                          : t.division === 'Master League'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-slate-100 text-slate-700 border border-slate-200'
                      }`}>
                        {t.division}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-extrabold text-slate-800">{t.win_rate}%</td>
                    <td className="px-4 py-3 text-slate-700">{t.profit_factor}</td>
                    <td className="px-4 py-3 text-slate-500">{t.avg_drawdown}%</td>
                    <td className="px-4 py-3 text-slate-800">
                      {t.podiums.gold} / {t.podiums.silver} / {t.podiums.bronze}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : activeSubTab === 'teams' ? (
        /* TAB 2: GLOBAL TEAMS */
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs font-mono">
              <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Rang</th>
                  <th className="px-4 py-3">Écurie</th>
                  <th className="px-4 py-3">Points Championnat</th>
                  <th className="px-4 py-3">Membres Officiels</th>
                  <th className="px-4 py-3">Caisse de Recrutement</th>
                  <th className="px-4 py-3">Roster Lock</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teams.map((team) => (
                  <tr key={team.team_id} className="hover:bg-slate-50 transition">
                    <td className="px-4 py-3 font-extrabold text-slate-900">
                      <div className="flex items-center gap-1.5">
                        {team.rank === 1 && <Trophy className="w-4 h-4 text-amber-500" />}
                        #{team.rank}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-sans font-bold text-slate-900">
                      <div className="flex items-center gap-2">
                        <span className="w-8 h-8 rounded-lg bg-slate-900 text-red-500 font-extrabold flex items-center justify-center text-xs">
                          {team.tag.replace(/\[|\]/g, '')}
                        </span>
                        <div>
                          <span className="font-extrabold text-sm">{team.name}</span>
                          <span className="block text-[10px] text-slate-400 font-mono">{team.tag}</span>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-black text-slate-900 text-sm">
                      {team.championship_points} pts
                    </td>
                    <td className="px-4 py-3 font-sans text-slate-700">
                      {team.member_count} Traders
                    </td>
                    <td className="px-4 py-3 font-bold text-emerald-600">
                      {team.treasury_tc.toLocaleString()} TC
                    </td>
                    <td className="px-4 py-3 font-sans">
                      {team.is_roster_locked ? (
                        <span className="text-[10px] font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                          Verrouillé
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                          Ouvert
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* TAB 3: TRANSFER MARKET RECORDS */
        <div className="space-y-8">
          {/* Top Records Table */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-extrabold text-slate-900 text-sm uppercase tracking-wider flex items-center gap-2">
                <Flame className="w-4 h-4 text-red-600" />
                Plus Gros Transferts de l'Histoire (Hall of Fame)
              </h3>
              <span className="text-xs text-slate-400">Transactions sous séquestre certifiées</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] text-left text-xs font-mono">
                <thead className="bg-slate-100 text-slate-600 uppercase border-b border-slate-200">
                  <tr>
                    <th className="px-4 py-3">#</th>
                    <th className="px-4 py-3">Trader Transféré</th>
                    <th className="px-4 py-3">Origine</th>
                    <th className="px-4 py-3">Destination</th>
                    <th className="px-4 py-3">Montant Brut</th>
                    <th className="px-4 py-3">Comm. VANTEX (15%)</th>
                    <th className="px-4 py-3">Net Joueur</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {mercatoData.historical_records.map((r) => (
                    <tr key={r.rank} className="hover:bg-slate-50 transition">
                      <td className="px-4 py-3 font-bold text-slate-900">#{r.rank}</td>
                      <td className="px-4 py-3 font-sans font-bold text-slate-900">{r.player}</td>
                      <td className="px-4 py-3 font-sans text-slate-500">{r.from_team}</td>
                      <td className="px-4 py-3 font-sans font-bold text-red-600">{r.to_team}</td>
                      <td className="px-4 py-3 font-black text-slate-900">{r.amount_tc.toLocaleString()} TC</td>
                      <td className="px-4 py-3 text-slate-500">{r.platform_fee_tc.toLocaleString()} TC</td>
                      <td className="px-4 py-3 font-bold text-emerald-600">{r.net_player_tc.toLocaleString()} TC</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

