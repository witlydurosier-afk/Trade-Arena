import React, { useEffect, useState } from 'react';
import { LeaderboardItem } from '@/types';
import { api } from '@/services/api';
import { useStore } from '@/store/useStore';
import { Trophy, Medal, Award, Flame } from 'lucide-react';

interface Props {
  tournamentId: string;
}

export const Leaderboard: React.FC<Props> = ({ tournamentId }) => {
  const { user } = useStore();
  const [items, setItems] = useState<LeaderboardItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    const fetchLeaderboard = async () => {
      try {
        const data = await api.getLeaderboard(tournamentId);
        if (mounted) {
          setItems(data);
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
      }
    };

    fetchLeaderboard();
    const interval = setInterval(fetchLeaderboard, 3000);
    return () => {
      mounted = false;
      clearInterval(interval);
    };
  }, [tournamentId]);

  return (
    <div className="bg-white border border-slate-200 rounded-xl overflow-hidden shadow-sm">
      <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Trophy className="w-5 h-5 text-amber-500" />
          <h3 className="font-bold text-slate-900 text-sm uppercase tracking-wider">
            Classement Officiel en Direct
          </h3>
        </div>
        <span className="text-xs text-slate-500 font-medium">Top Traders & Podiums</span>
      </div>

      {loading ? (
        <div className="p-8 text-center text-slate-400 text-sm">Chargement du classement...</div>
      ) : items.length === 0 ? (
        <div className="p-8 text-center text-slate-400 text-sm">Aucun participant classé pour le moment.</div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[620px] text-left text-xs">
            <thead className="bg-slate-100/75 text-slate-600 uppercase font-mono border-b border-slate-200">
              <tr>
                <th className="px-4 py-2.5">Rang</th>
                <th className="px-4 py-2.5">Trader</th>
                <th className="px-4 py-2.5">Équité ($)</th>
                <th className="px-4 py-2.5">Performance ROI</th>
                <th className="px-4 py-2.5">Drawdown Subi</th>
                <th className="px-4 py-2.5 text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono">
              {items.map((item) => {
                const isMe = user?.id === item.user_id;
                return (
                  <tr
                    key={item.user_id}
                    className={`transition ${isMe ? 'bg-red-50/70 font-bold border-l-4 border-red-600' : 'hover:bg-slate-50'}`}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1.5">
                        {item.rank === 1 && <Trophy className="w-4 h-4 text-amber-500" />}
                        {item.rank === 2 && <Medal className="w-4 h-4 text-slate-400" />}
                        {item.rank === 3 && <Award className="w-4 h-4 text-amber-700" />}
                        <span className="font-extrabold text-slate-900">#{item.rank}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-sans font-semibold text-slate-900">
                      <div className="flex items-center gap-2">
                        <div className="w-6 h-6 rounded-full bg-slate-900 text-white flex items-center justify-center text-[10px] font-bold">
                          {item.username.slice(0, 2).toUpperCase()}
                        </div>
                        <span>{item.username}</span>
                        {isMe && <span className="text-[10px] bg-red-600 text-white px-1.5 py-0.2 rounded font-bold">Vous</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 font-bold text-slate-900">
                      ${item.equity.toLocaleString('en-US', { minimumFractionDigits: 2 })}
                    </td>
                    <td className={`px-4 py-3 font-extrabold ${item.pnl_percent >= 0 ? 'text-emerald-600' : 'text-red-600'}`}>
                      {item.pnl_percent >= 0 ? '+' : ''}{item.pnl_percent.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-slate-500">
                      {item.current_drawdown.toFixed(2)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      {item.is_disqualified ? (
                        <span className="text-[10px] font-bold bg-red-100 text-red-700 px-2 py-0.5 rounded">
                          Disqualifié
                        </span>
                      ) : (
                        <span className="text-[10px] font-bold bg-emerald-100 text-emerald-700 px-2 py-0.5 rounded">
                          Qualifié
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};
