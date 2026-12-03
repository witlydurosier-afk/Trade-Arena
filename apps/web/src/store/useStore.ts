import { create } from 'zustand';
import { User, Wallet, Tournament, ContestAccount, AccountSummary, Quote } from '@/types';
import { api } from '@/services/api';

export type NavigationTab = 'tournaments' | 'trading' | 'teams' | 'mercato' | 'rankings' | 'community' | 'admin';

export interface Toast {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  message?: string;
}

interface VantexState {
  user: User | null;
  wallet: Wallet | null;
  tournaments: Tournament[];
  selectedTournament: Tournament | null;
  activeContestAccount: ContestAccount | null;
  accountSummary: AccountSummary | null;
  quotes: Record<string, Quote>;
  activeTab: NavigationTab;
  isAuthModalOpen: boolean;
  isWalletModalOpen: boolean;
  selectedProfileUsername: string | null;
  toasts: Toast[];

  // Actions
  setUser: (user: User | null) => void;
  setWallet: (wallet: Wallet | null) => void;
  setTournaments: (tournaments: Tournament[]) => void;
  setSelectedTournament: (t: Tournament | null) => void;
  setActiveContestAccount: (acc: ContestAccount | null) => void;
  setAccountSummary: (summary: AccountSummary | null) => void;
  setQuotes: (quotes: Record<string, Quote>) => void;
  updateQuote: (symbol: string, quote: Quote) => void;
  setActiveTab: (tab: NavigationTab) => void;
  setAuthModalOpen: (open: boolean) => void;
  setWalletModalOpen: (open: boolean) => void;
  setSelectedProfileUsername: (username: string | null) => void;
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;

  // Async flows
  fetchMe: () => Promise<void>;
  fetchWallet: () => Promise<void>;
  fetchTournaments: () => Promise<void>;
  fetchQuotes: () => Promise<void>;
  refreshTradingAccount: (accountId: string) => Promise<void>;
  logout: () => void;
}

export const useStore = create<VantexState>((set, get) => ({
  user: null,
  wallet: null,
  tournaments: [],
  selectedTournament: null,
  activeContestAccount: null,
  accountSummary: null,
  quotes: {},
  activeTab: 'tournaments',
  isAuthModalOpen: false,
  isWalletModalOpen: false,
  selectedProfileUsername: null,
  toasts: [],

  setUser: (user) => set({ user }),
  setWallet: (wallet) => set({ wallet }),
  setTournaments: (tournaments) => set({ tournaments }),
  setSelectedTournament: (selectedTournament) => set({ selectedTournament }),
  setActiveContestAccount: (activeContestAccount) => set({ activeContestAccount }),
  setAccountSummary: (accountSummary) => set({ accountSummary }),
  setQuotes: (quotes) => set({ quotes }),
  updateQuote: (symbol, quote) =>
    set((state) => ({ quotes: { ...state.quotes, [symbol.toUpperCase()]: quote } })),
  setActiveTab: (activeTab) => set({ activeTab }),
  setAuthModalOpen: (isAuthModalOpen) => set({ isAuthModalOpen }),
  setWalletModalOpen: (isWalletModalOpen) => set({ isWalletModalOpen }),
  setSelectedProfileUsername: (selectedProfileUsername) => set({ selectedProfileUsername }),

  addToast: (toast) => {
    const id = Math.random().toString(36).substring(2, 9);
    set((state) => ({ toasts: [...state.toasts, { ...toast, id }] }));
    setTimeout(() => {
      get().removeToast(id);
    }, 4000);
  },
  removeToast: (id) =>
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),

  fetchMe: async () => {
    try {
      const user = await api.getMe();
      set({ user });
      await get().fetchWallet();
    } catch {
      set({ user: null });
    }
  },

  fetchWallet: async () => {
    try {
      const wallet = await api.getWalletBalances();
      set({ wallet });
    } catch (err) {
      console.error('Wallet fetch error', err);
    }
  },

  fetchTournaments: async () => {
    try {
      const tournaments = await api.getTournaments();
      set({ tournaments });
      if (!get().selectedTournament && tournaments.length > 0) {
        set({ selectedTournament: tournaments[0] });
      }
    } catch (err) {
      console.error('Tournaments fetch error', err);
    }
  },

  fetchQuotes: async () => {
    try {
      const quotes = await api.getQuotes();
      set({ quotes });
    } catch (err) {
      console.error('Quotes fetch error', err);
    }
  },

  refreshTradingAccount: async (accountId: string) => {
    try {
      const summary = await api.getAccountSummary(accountId);
      set({ accountSummary: summary });
    } catch (err) {
      console.error('Trading account refresh error', err);
    }
  },

  logout: () => {
    api.clearToken();
    set({ user: null, wallet: null, activeContestAccount: null, accountSummary: null });
  },
}));
