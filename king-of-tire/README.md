# King Of Tire

Tire shop website with a cart and four ways to pay: FIB, QiCard, Asia Pay (asiapay.iq) and FastPay.
It runs on Cloudflare Workers with a D1 database for the orders. GitHub Pages cannot run it, because
taking payments needs a server that keeps the merchant keys secret.

## Change tires, prices and shop details

Edit `public/shop.js`. The server charges the prices in that file. Visitors can read it, so keep private notes out.
Prices given in foreign money were converted on 26 December 2026, to the nearest 1,000:
1 GBP = 1,941 IQD, 1 USD = 1,516, 1 CAD = 1,057, 1 AUD = 988, 1 AED = 413.

## Try it on your computer

    npm install
    cp .dev.vars.example .dev.vars
    npm run setup
    npm run dev

Open http://localhost:8787. Orders are at `/admin`; the password is `ADMIN_KEY` in `.dev.vars`.
With `DEMO=1`, providers without keys use a pretend payment page.
Run `npm test` for the payment tests.

## Put it online

1. `npx wrangler login`
2. `npx wrangler d1 create king-of-tire`, then put the `database_id` it prints into `wrangler.jsonc`
3. `npx wrangler d1 execute king-of-tire --remote --file=schema.sql`
4. `npm run deploy`
5. `npx wrangler secret put ADMIN_KEY` with a long random password (20 or more characters)
6. Add the keys below the same way. A provider without all its keys shows as "Not available yet".

| Provider | Secrets | Where to get them |
| --- | --- | --- |
| FIB | `FIB_CLIENT_ID`, `FIB_CLIENT_SECRET` | https://fib.iq/developers/web-payment |
| QiCard | `QICARD_USERNAME`, `QICARD_PASSWORD`, `QICARD_TERMINAL_ID` | https://developers-gate.qi.iq |
| Asia Pay | `ASIAPAY_APP_KEY`, `ASIAPAY_APP_SECRET`, `ASIAPAY_PRIVATE_KEY`, `ASIAPAY_APP_ID`, `ASIAPAY_MERCHANT_CODE` | b2bchannel@asiapay.iq |
| FastPay | `FASTPAY_STORE_ID`, `FASTPAY_STORE_PASSWORD` | https://merchant.fast-pay.iq |

Never set `DEMO` online.

## Switch from test to real money

`wrangler.jsonc` points at each provider's test server. Make a test payment with each first, then change the
address and swap in the live keys. Confirm each live address with the provider.

| Variable | Live address |
| --- | --- |
| `FIB_URL` | `https://fib.prod.fib.iq` |
| `QICARD_URL` | `https://3ds-api.qi.iq/api/v1` |
| `FASTPAY_URL` | `https://apigw-merchant.fast-pay.iq` |
| `ASIAPAY_URL` | AsiaPay sends it with your live keys |

Orders made on a test server are marked TEST in `/admin`.

## How an order becomes "paid"

The server asks the provider directly and checks that the full amount arrived in IQD. A notification or a
return link only triggers that check, so a forged one does nothing. If the amount is wrong or the payment was
refunded, the order says "Check with provider before handing over". Unpaid orders are re-checked every 5 minutes
for a day. Refunds are made in each provider's own merchant panel.
