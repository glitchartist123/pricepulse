# Getting Amazon and Flipkart price access

PricePulse shows a price only when an official, approved source returns it. This file lists the exact steps for the two
largest Indian stores.

Both routes are affiliate (marketing) programmes. They are free. They pay a small commission to you. They do not sell
price data as a product.

---

## Amazon India

Amazon closed the old Product Advertising API 5.0. The replacement is the **Creators API**. It returns title, image,
price, availability and a link for each ASIN, and it allows keyword search.

Steps:

1. Open <https://affiliate-program.amazon.in/> and click **Sign up**.
2. Use the same Amazon account you want as the account owner. Only the owner can create API keys.
3. Fill the form:
   - **Website / app**: `https://pricepulse-vulg96.freebuff.site`
   - **Website description**: "PricePulse compares grocery prices across Indian stores. It shows each price with its
     store and the date it was recorded."
   - **Topics**: shopping, groceries, price comparison.
   - **Payee details**: your name, address, PAN and bank account. Amazon pays commission to this account.
4. Submit, then open the link in the confirmation email. Your **Associate tag** (for example `pricepulse0f-21`) is shown
   on the Associates home page.
5. Make the site public with original content. Amazon wants about 10 posts, and it checks the site before it accepts
   you. A price comparison tool with a clear "how prices are collected" page is usually accepted.
6. Refer **3 qualifying sales within 180 days**. Your own orders do not count. Put your affiliate links on the site and
   share them, for example on social media.
7. Ask for final acceptance through the Associates **Contact us** form. Say that you need the Creators API for a price
   comparison site on your own domain.
8. After acceptance, sign in to Associates Central, open **Tools → Creators API**, click **Create Application**, then
   copy the **Credential ID**, **Secret** and **Version**.
9. Keep **10 qualifying sales in the last 30 days** to keep API access. Amazon checks this continuously.

What you then give PricePulse:

| Secret name | Value |
| --- | --- |
| `AMAZON_CREATORS_ACCESS_KEY` | Credential ID |
| `AMAZON_CREATORS_SECRET_KEY` | Secret |
| `AMAZON_CREATORS_PARTNER_TAG` | Associate tag |

Amazon rule to follow: you must show the price that the API returns and refresh it. Amazon does not allow a cached
price older than 24 hours for a displayed offer.

Docs: <https://affiliate-program.amazon.in/creatorsapi/docs/en-us/introduction>

---

## Flipkart

Flipkart gives product and price data to registered affiliates through the **Affiliate API 1.0**. It returns MRP,
selling price, special price, stock status, one seller name, category feeds and keyword search.

Steps:

1. Open <https://affiliate.flipkart.com/registerme> and create an affiliate account.
2. Enter your site `https://pricepulse-vulg96.freebuff.site`, your name, address, PAN and bank account for payouts.
3. Wait for the approval email. Flipkart reviews the site by hand. A live, working comparison site helps.
4. Sign in to <https://affiliate.flipkart.com/>. Your **Affiliate Tracking ID** is on the dashboard.
5. Open **API → API Token** (<https://affiliate.flipkart.com/api/api-token>) and click **Generate API Token**. Only one
   token is allowed. A new token disables the old one.
6. Keep both values. Every request needs two headers: `Fk-Affiliate-Id` and `Fk-Affiliate-Token`.

What you then give PricePulse:

| Secret name | Value |
| --- | --- |
| `FLIPKART_AFFILIATE_ID` | Affiliate Tracking ID |
| `FLIPKART_AFFILIATE_TOKEN` | API token |

Limits to design for: 20 calls per second, 500 products per feed page, feed links expire after 10 hours, keyword
search returns at most 10 products.

Docs: <https://affiliate.flipkart.com/api-docs/af_overview.html>

---

## What happens after the keys arrive

1. Add the values as secrets in the hosting panel, not in the code.
2. PricePulse reads them through `getEnv`. The Admin page marks the store as `connected`.
3. The adapters in `server/adapters.ts` then map the official response fields to `Offer` records, with
   `provenance: 'live'` and the real retrieval time.
4. If a key is missing or rejected, PricePulse shows no price. PricePulse never fills the gap with a guess.

Until then, grocery prices come from **Open Prices (Open Food Facts)**. Those are real, dated store prices from a
licensed open dataset, and each one carries its store name and the date it was recorded.
