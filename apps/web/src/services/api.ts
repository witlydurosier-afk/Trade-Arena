const API_BASE = '/api/v1';

export const api = {
  getToken: () => localStorage.getItem('vantex_token'),
  setToken: (token: string) => localStorage.setItem('vantex_token', token),
  clearToken: () => localStorage.removeItem('vantex_token'),

  async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string>),
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const res = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ detail: res.statusText }));
      throw new Error(errorData.detail || 'An unexpected error occurred');
    }

    return res.json();
  },

  // Auth
  register: (payload: any) => api.request<any>('/auth/register', { method: 'POST', body: JSON.stringify(payload) }),
  login: (payload: any) => api.request<any>('/auth/login', { method: 'POST', body: JSON.stringify(payload) }),
  getMe: () => api.request<any>('/auth/me'),
  updateProfile: (payload: any) => api.request<any>('/auth/profile', { method: 'PUT', body: JSON.stringify(payload) }),

  // Tournaments
  getTournaments: () => api.request<any[]>('/tournaments'),
  getTournament: (id: string) => api.request<any>(`/tournaments/${id}`),
  joinTournament: (id: string) => api.request<any>(`/tournaments/${id}/join`, { method: 'POST' }),
  getMyContestAccount: (id: string) => api.request<any>(`/tournaments/${id}/my-account`),
  getLeaderboard: (id: string) => api.request<any[]>(`/tournaments/${id}/leaderboard`),

  // Trading
  getQuotes: () => api.request<Record<string, any>>('/trading/quotes'),
  getCandles: (symbol: string, timeframe: string = '1m', limit: number = 150) =>
    api.request<Array<{ time: number; open: number; high: number; low: number; close: number; volume: number }>>(
      `/trading/candles?symbol=${symbol}&timeframe=${timeframe}&limit=${limit}`
    ),
  simulateTick: (symbol: string) => api.request<any>(`/trading/simulate-tick?symbol=${symbol}`, { method: 'POST' }),
  createOrder: (payload: any) => api.request<any>('/trading/orders', { method: 'POST', body: JSON.stringify(payload) }),
  closePosition: (id: string) => api.request<any>(`/trading/positions/${id}/close`, { method: 'POST' }),
  getAccountSummary: (id: string) => api.request<any>(`/trading/accounts/${id}/summary`),
  getAccountHistory: (id: string) => api.request<any>(`/trading/accounts/${id}/history`),

  // MetaTrader Bridge API
  connectMetaTrader: (id: string, payload: { mt_server: string; mt_login: string; mt_password: string; mt_platform?: string }) =>
    api.request<any>(`/trading/accounts/${id}/connect-metatrader`, { method: 'POST', body: JSON.stringify(payload) }),
  generateMetaTraderCredentials: (id: string) =>
    api.request<any>(`/trading/accounts/${id}/generate-demo-credentials`, { method: 'POST' }),
  syncMetaTrader: (id: string) =>
    api.request<any>(`/trading/accounts/${id}/sync-metatrader`, { method: 'POST' }),
  disconnectMetaTrader: (id: string) =>
    api.request<any>(`/trading/accounts/${id}/disconnect-metatrader`, { method: 'POST' }),

  // Wallet
  getWalletBalances: () => api.request<any>('/wallet/balances'),
  purchaseCandles: (payload: any) => api.request<any>('/wallet/candles/purchase', { method: 'POST', body: JSON.stringify(payload) }),
  getLedger: () => api.request<any[]>('/wallet/ledger'),

  // Teams & Mercato
  getTeams: () => api.request<any[]>('/teams'),
  createTeam: (payload: any) => api.request<any>('/teams', { method: 'POST', body: JSON.stringify(payload) }),
  joinTeam: (id: string) => api.request<any>(`/teams/${id}/join`, { method: 'POST' }),
  leaveTeam: (id: string) => api.request<any>(`/teams/${id}/leave`, { method: 'POST' }),
  toggleRosterLock: (id: string) => api.request<any>(`/teams/${id}/roster-lock`, { method: 'POST' }),
  getMercatoPlayers: () => api.request<any[]>('/mercato/players'),
  createTransferOffer: (payload: any) => api.request<any>('/mercato/offers', { method: 'POST', body: JSON.stringify(payload) }),
  acceptTransferOffer: (id: string) => api.request<any>(`/mercato/offers/${id}/accept`, { method: 'POST' }),
  declineTransferOffer: (id: string) => api.request<any>(`/mercato/offers/${id}/decline`, { method: 'POST' }),
  getMyTransferOffers: () => api.request<any>('/mercato/my-offers'),

  // Permanent Rankings
  getGlobalTradersRanking: () => api.request<any[]>('/rankings/traders'),
  getGlobalTeamsRanking: () => api.request<any[]>('/rankings/teams'),
  getTransferMarketRecords: () => api.request<any>('/rankings/mercato'),

  // Social & Profiles
  getPublicProfile: (username: string) => api.request<any>(`/social/profile/${username}`),
  toggleFollowUser: (username: string) => api.request<any>(`/social/follow/${username}`, { method: 'POST' }),
  getSocialFeed: () => api.request<any[]>('/social/feed'),
  createSocialPost: (payload: { title: string; content: string }) => api.request<any>('/social/posts', { method: 'POST', body: JSON.stringify(payload) }),
  likeSocialPost: (id: string) => api.request<any>(`/social/posts/${id}/like`, { method: 'POST' }),

  // Administration & Back-Office
  getAdminStats: () => api.request<any>('/admin/stats'),
  getAdminUsers: () => api.request<any[]>('/admin/users'),
  updateUserStatus: (id: string, status: string) => api.request<any>(`/admin/users/${id}/status?new_status=${status}`, { method: 'POST' }),
  adjustUserBalance: (userId: string, payload: { candle_delta: number; tc_delta: number; reason: string }) => api.request<any>(`/admin/users/${userId}/adjust-balance`, { method: 'POST', body: JSON.stringify(payload) }),
  createAdminTournament: (payload: any) => api.request<any>('/admin/tournaments', { method: 'POST', body: JSON.stringify(payload) }),
  deleteAdminTournament: (id: string) => api.request<any>(`/admin/tournaments/${id}`, { method: 'DELETE' }),
  getTournamentParticipants: (id: string) => api.request<any[]>(`/admin/tournaments/${id}/participants`),
  toggleParticipantDisqualification: (tournamentId: string, accountId: string, reason?: string) => api.request<any>(`/admin/tournaments/${tournamentId}/participants/${accountId}/toggle-disqualify${reason ? `?reason=${encodeURIComponent(reason)}` : ''}`, { method: 'POST' }),
  updateTournamentStatus: (id: string, status: string) => api.request<any>(`/admin/tournaments/${id}/status?target_status=${status}`, { method: 'POST' }),
  concludeTournament: (id: string) => api.request<any>(`/admin/tournaments/${id}/conclude`, { method: 'POST' }),
  settleTournament: (id: string) => api.request<any>(`/admin/tournaments/${id}/settle`, { method: 'POST' }),
  getAuditBreachLogs: () => api.request<any[]>('/admin/audit-logs'),
};
