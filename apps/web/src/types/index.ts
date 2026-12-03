export interface User {
  id: string;
  username: string;
  email: string;
  role: string;
  kyc_tier: string;
  is_2fa_enabled: boolean;
  profile?: Profile;
}

export interface Profile {
  id: string;
  bio?: string;
  avatar_url?: string;
  country_code?: string;
  vpr_score: number;
  win_rate: number;
  profit_factor: number;
  avg_drawdown: number;
  total_competitions_played: number;
  podium_gold: number;
  podium_silver: number;
  podium_bronze: number;
  is_available_for_transfer: boolean;
  asking_price_tc?: number;
}

export interface Wallet {
  id: string;
  candle_balance: number;
  transfer_coin_balance: number;
  updated_at: string;
}

export interface Tournament {
  id: string;
  title: string;
  slug: string;
  category: string;
  tournament_type: string;
  status: string;
  candle_entry_cost: number;
  guaranteed_prize_pool: number;
  initial_virtual_capital: number;
  max_leverage: number;
  max_drawdown_percent: number;
  max_participants: number;
  start_date: string;
  end_date: string;
  created_at: string;
  participant_count: number;
}

export interface ContestAccount {
  id: string;
  tournament_id: string;
  user_id: string;
  balance: number;
  equity: number;
  high_water_mark: number;
  current_drawdown: number;
  margin_used: number;
  is_disqualified: boolean;
  disqualification_reason?: string;
  rank_final?: number;
  mt_login?: string;
  mt_password?: string;
  mt_server?: string;
  mt_platform?: string;
  is_mt_connected?: boolean;
  last_mt_sync_at?: string;
}

export interface Position {
  id: string;
  contest_account_id: string;
  symbol: string;
  direction: 'BUY' | 'SELL';
  volume_lot: number;
  entry_price: number;
  current_price: number;
  exit_price?: number;
  stop_loss?: number;
  take_profit?: number;
  unrealized_pnl: number;
  realized_pnl: number;
  status: 'OPEN' | 'CLOSED' | 'LIQUIDATED';
  opened_at: string;
  closed_at?: string;
}

export interface AccountSummary {
  account_id: string;
  balance: number;
  equity: number;
  margin_used: number;
  free_margin: number;
  margin_level_percent: number;
  high_water_mark: number;
  current_drawdown: number;
  max_drawdown_limit: number;
  is_disqualified: boolean;
  mt_login?: string;
  mt_password?: string;
  mt_server?: string;
  mt_platform?: string;
  is_mt_connected?: boolean;
  last_mt_sync_at?: string;
  open_positions: Position[];
}

export interface LeaderboardItem {
  rank: number;
  user_id: string;
  username: string;
  avatar_url?: string;
  team_tag?: string;
  equity: number;
  balance: number;
  pnl_percent: number;
  current_drawdown: number;
  is_disqualified: boolean;
}

export interface TeamMember {
  id: string;
  user_id: string;
  username: string;
  avatar_url?: string;
  role_in_team: string;
  vpr_score?: number;
  joined_at: string;
}

export interface Team {
  id: string;
  name: string;
  tag: string;
  logo_url?: string;
  description?: string;
  captain_user_id: string;
  is_roster_locked: boolean;
  recruitment_balance_tc: number;
  created_at: string;
  member_count: number;
  members?: TeamMember[];
}

export interface MercatoPlayer {
  user_id: string;
  username: string;
  avatar_url?: string;
  bio?: string;
  vpr_score: number;
  win_rate: number;
  profit_factor: number;
  avg_drawdown: number;
  total_competitions_played: number;
  podium_gold: number;
  asking_price_tc: number;
  current_team?: string;
  current_team_tag?: string;
}

export interface Quote {
  bid: number;
  ask: number;
  spread: number;
}
