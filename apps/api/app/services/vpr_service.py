import math
from app.models.user import Profile

class VPRService:
    @staticmethod
    def calculate_vpr(
        win_rate_pct: float,
        profit_factor: float,
        avg_drawdown_pct: float,
        total_trades: int,
        podium_gold: int,
        podium_silver: int,
        podium_bronze: int
    ) -> float:
        """
        Calculates the official VANTEX Player Rating (0 - 1000 points)
        based on the multi-dimensional formula specified in Phase 3.
        """
        # 1. Win Rate Score (0.0 to 1.0, 70% WR = 1.0)
        s_wr = min(1.0, max(0.0, (win_rate_pct / 100.0) / 0.70))

        # 2. Profit Factor Score (Sigmoid centered at 1.5)
        # s_pf = 1 / (1 + exp(-1.5 * (PF - 1.5)))
        try:
            s_pf = 1.0 / (1.0 + math.exp(-1.5 * (profit_factor - 1.5)))
        except OverflowError:
            s_pf = 1.0 if profit_factor > 1.5 else 0.0

        # 3. Risk Preservation Score (1.0 if DD <= 2%, 0.0 if DD >= 10%)
        # s_rp = max(0.0, 1 - (AvgDD / 10%))
        s_rp = max(0.0, min(1.0, 1.0 - (avg_drawdown_pct / 10.0)))

        # 4. Experience Score (Logarithmic scaling based on trades)
        # s_exp = min(1.0, log10(TotalTrades + 1) / 3.0) -> 1000 trades = 1.0
        s_exp = min(1.0, math.log10(max(1, total_trades + 1)) / 3.0)

        # 5. Podium Glory Score (Weighted medals, 30 pts = 1.0)
        weighted_podiums = (5 * podium_gold) + (3 * podium_silver) + (1 * podium_bronze)
        s_pod = min(1.0, weighted_podiums / 30.0)

        # Final Aggregate
        vpr = 1000.0 * (
            0.25 * s_wr +
            0.25 * s_pf +
            0.25 * s_rp +
            0.15 * s_exp +
            0.10 * s_pod
        )
        return round(max(0.0, min(1000.0, vpr)), 2)

    @classmethod
    def update_profile_vpr(cls, profile: Profile):
        profile.vpr_score = cls.calculate_vpr(
            win_rate_pct=profile.win_rate,
            profit_factor=profile.profit_factor,
            avg_drawdown_pct=profile.avg_drawdown,
            total_trades=profile.total_competitions_played * 15,  # estimated avg trades
            podium_gold=profile.podium_gold,
            podium_silver=profile.podium_silver,
            podium_bronze=profile.podium_bronze
        )
