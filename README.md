# VANTEX — Trading Competition & Social Trading Arena

> **Slogan :** Compete. Trade. Win.  
> **Design :** Fond Blanc Pur (`#FFFFFF`), Typographie Noire (`#0F172A`), Rouge d'accentuation VANTEX (`#DC2626`).

---

## 1. Présentation du Projet
VANTEX est une plateforme internationale unifiant trois piliers majeurs :
1. **Trading Competition :** Compétitions individuelles et championnats par équipes sur comptes virtuels éphémères haute fidélité.
2. **Social Trading Community :** Profils publics certifiés, algorithme de valorisation **VPR (VANTEX Player Rating)**, suivi d'activité et palmarès.
3. **Esports Team Ecosystem & Mercato :** Écuries de trading, roster lock, et marché des transferts monétisé avec système de séquestre (Escrow) et commission plateforme de 15%.

---

## 2. Structure du Monorepo

```
vantex/
├── apps/
│   ├── api/                  # Backend FastAPI (REST, WebSockets, Moteur In-House, Ledger)
│   └── web/                  # Frontend React 18, TypeScript, Tailwind CSS, TradingView
├── deploy/
│   └── docker-compose.yml    # Stack conteneurisée (PostgreSQL 16, Redis 7, API, Web)
└── .gitignore
```

---

## 3. Lancement Local (Quickstart)

### Backend (FastAPI)
```bash
cd apps/api
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

### Frontend (React + Vite)
```bash
cd apps/web
npm install
npm run dev
```

---

## 4. Documentation & Spécifications Formelles
L'intégralité du corpus d'ingénierie logicielle (Phases 1 à 7) est disponible dans le répertoire d'artéfacts de conception.
