# Tailor Wala

A small tailor-shop web app: stitching price list, alteration rates, and an
order book where each order slip records the customer, measurements
(chest/waist/length/sleeve), delivery date, advance paid and balance due.
Orders move Booked → Cutting → Stitching → Ready → Delivered and are saved
in the browser's `localStorage` — there is no backend and nothing is sent
anywhere.

Prices in `app.js` are sample starting prices; edit the `SERVICES` and
`ALTERATIONS` lists to a real shop's rates.

## Run it

No build step and no dependencies — open `index.html`, or serve the folder:

```bash
npx serve .
```

## Deploy

Static site, root directory = repository root, no build command, output =
root. Works as-is on Vercel/Netlify/GitHub Pages.

## Files

- `index.html` — page structure (price ledger, order slip, order book)
- `styles.css` — shop-board / measuring-tape styling
- `app.js` — prices, order logic, localStorage persistence

## Author

**Raju Sharma** — B.Tech CSE '27, Delhi, India

- LinkedIn: [linkedin.com/in/rajukumarlinkd](https://www.linkedin.com/in/rajukumarlinkd)
- Portfolio: [devraju.netlify.app](https://devraju.netlify.app)
- GitHub: [@rajusharmadata](https://github.com/rajusharmadata)
