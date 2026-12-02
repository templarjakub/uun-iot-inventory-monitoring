# BIOT – Frontend (Tým 4)

React + Vite frontend pro `uun-iot-inventory-monitoring`. Obsahuje dvě aplikace podle `BIOT_DL_Frontend_Updated_Specs`:

- **Přehled zásob** (`stockApp`) – `/stockOverview`, pro profily `Readers` a `Authorities`
- **Správa skladu a IoT** (`adminApp`) – `/configuration` a formuláře, jen pro `Authorities`

## Spuštění

```bash
# 1) backend (v kořeni repa)
npm install
npm run dev            # http://localhost:3000

# 2) frontend
cd frontend
npm install
npm run dev            # http://localhost:5173
```

Dev server přeposílá `/api/*` na backend (viz `vite.config.js`), takže není potřeba řešit CORS ani URL. Profil (Správce / Skladník) se přepíná vpravo nahoře a posílá se v hlavičce `x-uu-profile`.

## Struktura

```text
src/
├── api/
│   ├── client.js          # fetch wrapper, x-uu-profile, parsování uuAppErrorMap → ApiError
│   ├── commands.js        # jedna funkce na každý backend command
│   └── useCommand.js      # hooky useLoad (GET) a useSubmit (POST)
├── context/ProfileContext.jsx
├── components/
│   ├── Layout.jsx, RequireAuthority.jsx, StatusBadge.jsx, ui.jsx
│   ├── stock/             # StockOverview, ProductStockTable, WeighingPointStockTable, MinimumStockSummary
│   └── forms/             # ProductForm, GatewayRegisterForm
├── routes/                # jedna komponenta na route
└── utils/format.js        # formátování (chybějící hodnota nikdy jako 0)
```

## Stav

Všech 10 routes je implementovaných a napojených na backend (commandy 1–12, včetně
`configuration/load` a `measurement/getLatest` z `Command_List_Additions.md`).

## Testování táry a kalibrace

Tára i kalibrace potřebují **čerstvé měření** (mladší než `STALE_THRESHOLD_MINUTES`, výchozí 60 min).
Seed měření backendu po hodině zastará. Nové měření pošli:

- přes Swagger `http://localhost:3000/docs` → `measurement/ingest` s hlavičkou `x-uu-profile: Gateways`, nebo
- spuštěním IoT simulátoru `iot/run_demo.py` (viz `iot/README.md`).

V aplikaci pak klikni na „↻ Obnovit měření“.
