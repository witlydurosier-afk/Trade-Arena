import json
from typing import List, Dict, Set
from fastapi import WebSocket

class ConnectionManager:
    def __init__(self):
        # symbol -> list of WebSockets
        self.market_subscriptions: Dict[str, Set[WebSocket]] = {}
        # contest_account_id -> list of WebSockets
        self.account_subscriptions: Dict[str, Set[WebSocket]] = {}
        # tournament_id -> list of WebSockets
        self.leaderboard_subscriptions: Dict[str, Set[WebSocket]] = {}

    async def connect_market(self, websocket: WebSocket, symbol: str):
        await websocket.accept()
        symbol = symbol.upper()
        if symbol not in self.market_subscriptions:
            self.market_subscriptions[symbol] = set()
        self.market_subscriptions[symbol].add(websocket)

    def disconnect_market(self, websocket: WebSocket, symbol: str):
        symbol = symbol.upper()
        if symbol in self.market_subscriptions and websocket in self.market_subscriptions[symbol]:
            self.market_subscriptions[symbol].remove(websocket)

    async def broadcast_market_tick(self, symbol: str, data: dict):
        symbol = symbol.upper()
        if symbol in self.market_subscriptions:
            payload = json.dumps(data)
            dead_sockets = []
            for ws in self.market_subscriptions[symbol]:
                try:
                    await ws.send_text(payload)
                except Exception:
                    dead_sockets.append(ws)
            for ws in dead_sockets:
                self.market_subscriptions[symbol].remove(ws)

manager = ConnectionManager()
