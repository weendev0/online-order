# Online Order

Two phone apps for New Year orders, free to run:

- **Customer app:** pick items into a gift tray, edit, check the summary, confirm.
- **Email:** each customer gets a summary of their order.
- **Seller app:** see orders and totals, find an order by email or phone number, move each order to its next step, edit, send a receipt again, download Excel.

Both are Angular 21 Progressive Web Apps on GitHub Pages. Orders are saved in your own Google Sheet through Google Apps Script.

## Set it up (once, on a computer)

### 1. Google Sheet

1. Create a new Google Sheet and name it, for example, "New Year Orders".
2. Open **Extensions > Apps Script**. Replace the code there with everything in `server/Code.gs`, then save.
3. Choose the function `setup` and press **Run**. Allow access when Google asks. Google warns that the app is unverified, because it is your own script.
4. Copy the seller password shown in the log. To see or change it later: **Project Settings > Script properties > SELLER_PASSWORD**.
5. Press **Deploy > New deployment > Web app**. Set **Execute as: Me** and **Who has access: Anyone**. Copy the address that ends with `/exec`.

"Anyone" lets customers send orders. They cannot open the sheet, and reading orders needs the seller password.
Do not share the sheet itself: it holds names, phone numbers and addresses.

### 2. Connect the apps

Paste the address into `projects/ui/src/backend-url.ts`. While it is empty, both apps run as a demo.

### 3. GitHub Pages

1. Create a public repository named `online-order` and push this folder to `main`.
   With another name, change `/online-order/` in the `build:pages` script in `package.json`.
2. Open **Settings > Pages** and set **Source** to **GitHub Actions**.
3. Run the deploy workflow again if the first run failed because Pages was still off.

| App | Address |
| --- | --- |
| Customer | `https://<your GitHub name>.github.io/online-order/` |
| Seller | `https://<your GitHub name>.github.io/online-order/seller/` |

On an iPhone, open the address in Safari, then tap **Share > Add to Home Screen**.

## Day to day

- **Change an item or price:** edit the **Items** sheet. Delete a row to stop selling that item. Past orders keep their old price.
- **Change the promo:** edit the **Promotion** sheet. Repeat = Yes gives the offer again for every 3 packs.
- **Change orders in the seller app**, not in the sheet. "Order items" and "To prepare" are rebuilt after each change.
- **Excel:** in the seller app, open **More > Download Excel**, or use **File > Download** in Google Sheets.
- **Stop orders after a date:** in the seller app, open **More > Last order date**.
- **Change where customers pay:** edit the **Payment** sheet, one account in each row. Type `'` before a number that starts with 0.
- **Plan a delivery:** in the seller app, tick **Group by email**, then set the date and remark for that customer's orders. To plan one order only, open that order.
- **New order emails:** in the seller app, open **More > New order emails** to turn them on or off and choose who gets them.
- **Emails:** summaries are sent from the Google account that deployed the web app. Run `setup` and deploy with that same account. A free account can send to about 100 people a day, counting the customer and each seller for every order;
  after that, orders are still saved and the customer is asked to take a screenshot.
- **New photo:** put it in `projects/customer/public/products` and write `products/<file name>` in the Photo column.

## Code

| Folder | What lives there |
| --- | --- |
| `projects/core` | Order, price and promo rules. Used by both apps and the server, so each rule exists once. |
| `projects/ui` | Shared look, buttons and the connection to the server |
| `projects/customer`, `projects/seller` | The screens of each app |
| `server/src` | Google Sheet storage and login, in TypeScript. `npm run build:server` turns it into `server/Code.gs`. |

The server works out every price again and refuses an order if the total is not the one the customer saw.

```
npm install
npm start              # customer app on http://localhost:4200
npm run start:seller   # seller app on http://localhost:4201
npm test               # server and price rules
```

After changing the server or the price rules, paste the new `server/Code.gs` into Apps Script, then use
**Deploy > Manage deployments > Edit > New version**, so the address stays the same.
If the update adds a sheet column or needs a new Google permission, run `setup` again before deploying. It keeps your orders.
