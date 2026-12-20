# StockEase — Inventory, Simplified

StockEase is an inventory app for products, categories, suppliers and stock movements.
It is a plain HTML, CSS and JavaScript site backed by **Supabase** (hosted PostgreSQL,
sign-in, and row-level security). There is no build step.

- **Demo mode**: explore with sample data. Nothing is sent to a database.
- **Account mode**: each person signs up and sees only their own records.

## Project layout

```
index.html            Page structure and script loading
css/styles.css        All styling
js/config.js          Your Supabase URL and publishable key (public, safe to commit)
js/database.js        Data layer: demo storage and Supabase storage
js/auth.js            Sign up, sign in, sign out, password reset, sessions
js/app.js             Screens, tables, charts, forms, filters, CSV export
supabase/schema.sql   Database tables, indexes, security rules and functions
tests/run-tests.js    Browser-level tests (runs in Node, no browser needed)
tests/sql/            Security and integrity tests for the database
```

## Architecture

```
Browser (HTML/CSS/JS)  --HTTPS-->  Supabase
  auth.js  ----------------->  Auth (sign-up, sign-in, reset, sessions)
  database.js ------------->  REST API (tables) and RPC (stock functions)
                                        |
                                 PostgreSQL
                                   - tables with UUID keys and foreign keys
                                   - Row-Level Security: user_id = auth.uid()
                                   - record_stock_movement(): atomic stock change
                                   - create_product(): product + opening stock
```

Security layers:
1. **Row-Level Security** on every table: a signed-in user can only read and change rows where `user_id` is their own ID.
2. **Composite foreign keys** `(user_id, category_id)` and `(user_id, supplier_id)`: a product cannot point at another user's category or supplier, even if the request is forged.
3. **Stock is protected**: a trigger rejects direct changes to `quantity`. Stock changes only through `record_stock_movement()`, which locks the row, checks the result, and writes the movement log in the same transaction.
4. **Movement log is read-only** for clients. Only the database functions can write to it.
5. **Keys**: the browser only ever holds the *publishable* key. Secret and `service_role` keys are never used by this project.

## Verification status (read this first)

| Area | Status |
|---|---|
| SQL schema, constraints, RLS, functions | **Tested** against PostgreSQL 16: 34 checks pass (`npm run test:sql`). This is a local PostgreSQL with a stand-in for Supabase's `auth` schema, not a Supabase project. |
| Demo mode and all app features | **Tested** in a headless DOM: 68 checks pass (`npm run test:ui`). Visual layout is not checked by these tests. |
| Live Supabase sign-up, sign-in, reset, and isolation | **Not verified here.** It needs your own Supabase project. Follow the steps below and run the checklist in "Testing accounts". |

## 1. Run locally in VS Code

1. Install [VS Code](https://code.visualstudio.com/) and the **Live Server** extension (by Ritwick Dey).
2. Open the `stockease` folder: **File > Open Folder**.
3. Right-click `index.html` and choose **Open with Live Server**. The app opens at `http://127.0.0.1:5500`.
4. Click **Explore the demo** to try the app with no account.

Without a Supabase connection the sign-in screen still works in demo mode.
Account mode needs the steps in sections 2 to 4.

## 2. Create a free Supabase project

1. Go to [supabase.com](https://supabase.com), sign up, and choose **New project**.
2. Pick a name, a database password (save it in a password manager), and the region nearest you.
3. Wait about two minutes for the project to start.
4. Go to **Project Settings > API Keys** and copy:
   - **Project URL** (looks like `https://abcdxyz.supabase.co`)
   - **Publishable key** (starts with `sb_publishable_`). If your project only shows the older **anon** key, that works too.
   - Do **not** copy or paste any `service_role` or secret key into this project.

## 3. Run the database migration

1. In the Supabase dashboard, open **SQL Editor > New query**.
2. Open `supabase/schema.sql` from this project, copy everything, paste it, and click **Run**.
3. Confirm: **Table Editor** shows `profiles`, `categories`, `suppliers`, `products` and `stock_movements`.

Run it once on a new project. Running it again on the same project will fail because the tables already exist.

## 4. Connect the frontend

Open `js/config.js` and replace the two placeholders:

```js
window.STOCKEASE_CONFIG = {
  SUPABASE_URL: 'https://abcdxyz.supabase.co',          // your Project URL
  SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_xxxxxxxx',  // your publishable key
};
```

Then configure sign-in redirects, which Supabase needs for confirmation and reset emails:

1. In Supabase, go to **Authentication > URL Configuration**.
2. Set **Site URL** to your app address: `http://127.0.0.1:5500` while developing, and later your Vercel address.
3. Under **Redirect URLs**, add `http://127.0.0.1:5500/**` and `https://YOUR-APP.vercel.app/**`.

Email confirmation is on by default. For faster testing you can turn it off under **Authentication > Sign In / Providers > Email**. Turn it back on before real use.

Reload the page. Create an account, then sign in. Your inventory starts empty.

## Testing accounts and isolation (manual checklist)

Do this with two different email addresses (for example, `you@example.com` and `test2@example.com`).

1. **Registration**: create account A. If confirmation is on, click the link in the email, then sign in.
2. **Login and session**: sign in, add a product, then refresh the page. You should still be signed in.
3. **Logout**: click **Sign out**. The sign-in screen returns, and refreshing does not sign you back in.
4. **Password reset**: click **Forgot password?**, enter the email, open the link, and set a new password. Then sign in with it.
5. **Isolation**: sign out, create account B, and confirm B sees no products from A. Add a product as B with the same SKU as A's product. It should save, because SKUs are unique per user.
6. **Database check**: in Supabase **Table Editor**, filter `products` by `user_id`. Each row belongs to exactly one account.
7. **Stock safety**: record stock out for more than is available. You should see "Only N in stock" and the quantity should not change.

## 5. Upload to GitHub

```bash
cd stockease
git init
git add .
git commit -m "StockEase: Supabase-backed inventory app"
```

Create an empty repository on GitHub (no README, no .gitignore), then:

```bash
git branch -M main
git remote add origin https://github.com/YOUR-USERNAME/stockease.git
git push -u origin main
```

The `.gitignore` file keeps `node_modules/` and `.env` files out of the repository. There are no secrets in the project to exclude.

## 6. Deploy on Vercel

1. Sign in at [vercel.com](https://vercel.com) with GitHub and choose **Add New > Project**.
2. Import the `stockease` repository.
3. Leave the **Framework Preset** as **Other**, leave **Build Command** and **Install Command** empty, and leave **Output Directory** empty (the site root is served).
4. Click **Deploy**. Vercel gives you a URL such as `https://stockease-xyz.vercel.app`.
5. Add that URL to Supabase **Authentication > URL Configuration** (section 4).
6. Open the Vercel URL and test sign-up and sign-in.

Every push to `main` redeploys automatically.

## Running the tests

Requirements: Node.js 18 or newer, and PostgreSQL 14 or newer with `psql` on your PATH (for the database tests).

```bash
npm install
npm run test:ui     # browser-level tests of the app (demo mode)
npm run test:sql    # database security tests on a local PostgreSQL
```

`npm run test:sql` creates a temporary database called `stockease_test`, loads a stand-in for Supabase's auth schema (`tests/sql/00-supabase-stub.sql`), loads `supabase/schema.sql`, and runs the checks. It never touches your Supabase project.

On Windows, run the SQL tests from Git Bash or WSL.

## Known limitations

- **Images** are stored inside the database row (up to about 300 KB each). Supabase Storage would be the better choice at scale.
- **Analytics and history** load the latest 500 stock movements per account. Older movements are not shown.
- **Deleting a product** also deletes its movement history (the database cascades). The demo does the same.
- **Categories and suppliers** cannot be deleted while products use them.
- **Purchase orders, notifications, the full Settings page, and the Analytics page** are not built yet.
- **Supplier addresses** are stored, but the supplier detail view is not built.
- **Offline use** is not supported in account mode.
- **Demo data** is stored in this browser only (`localStorage`). Clearing site data resets it.

## Security notes

- Keep `js/config.js` to the URL and the publishable key. Never add a `service_role` or secret key here, because the browser can read every file in the project.
- Row-Level Security is the protection for data. The publishable key is public by design.
- Account mode and demo mode use different storage. Demo writes never call Supabase.
