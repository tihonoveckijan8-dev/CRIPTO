# CRIPTO — Crypto Exchange Simulator

A responsive browser game about running a fictional crypto exchange and token company.

## Project structure

- `index.html` — page structure, navigation shell, trade dialog.
- `style.css` — responsive dark/neon interface.
- `app.js` — game state, simulated market, trading, token creation, passive income, investors, taxes, exchanges, and local saves.

The three application files are intentionally kept separate. The root also contains `manifest.webmanifest` and `favicon.svg` for install metadata and the app icon.

## Play locally

Open `index.html` in a modern browser. No build step, backend, account, wallet, API key, or external dependency is required.

## Publish with GitHub Pages

In repository Settings → Pages, select **Deploy from a branch**, choose `main` and `/ (root)`, then save. GitHub will show the published URL after deployment.

## Game features

- Starting balance: **2,000 $** of fictional game currency.
- Five available market coins: BTC, ETH, TON, USDT, SOL.
- Simulated price movement, price chart, buy/sell modal, trading fee, and order-book display.
- Create a custom token for **500 $**; receive 1,000 founder tokens from its supply.
- Passive yield on owned founder tokens, including offline accrual (capped at seven days).
- Upgrade levels increase the passive yield rate.
- Investor offers, company reputation, simulated competitors and dynamic leaderboard.
- NPC traders place automatic buy/sell orders that influence simulated prices and volume.
- Marketing campaigns with different budgets and timed demand boosts.
- Bank loans with 2% daily in-game interest, partial repayment, and bankruptcy risk.
- Random market crises and economic news events.
- In-game tax rate and a 300 $ government agreement that reduces the rate from 5% to 2%.
- Additional simulated exchange listings with one-time fees.
- Local save, transaction history, and JSON save export/import.

## Important

CRIPTO is an entertainment simulator only. It does not connect to real exchanges or blockchains, execute real trades, custody assets, or process payments. All prices, investors, contracts, taxes, and balances are fictional and stored in the browser's local storage.