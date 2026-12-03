from datetime import datetime
from typing import Optional
from pydantic import BaseModel

class WalletOut(BaseModel):
    id: str
    candle_balance: float
    transfer_coin_balance: float
    updated_at: datetime

    class Config:
        from_attributes = True

class CandlePurchaseRequest(BaseModel):
    pack_id: str  # STARTER (100), COMPETITOR (550), PRO (1200), LEGEND (6500)
    amount_eur: float
    candle_amount: float

class LedgerEntryOut(BaseModel):
    id: str
    transaction_group_id: str
    source_account: str
    destination_account: str
    amount: float
    currency: str
    entry_type: str
    created_at: datetime

    class Config:
        from_attributes = True
