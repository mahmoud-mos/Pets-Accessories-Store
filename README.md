# Pet's Accessories Store (Phase 3)

A full-stack MVC web app for a pet accessories store, built with Node.js, Express, SQLite, and Three.js. It supports both standard retail shopping and interactive 3D customization of pet products.

## Preview

<img src="pets-accessories-store/docs/screenshots/Storefront.png" alt="Storefront" width="700" />

<details>
<summary>More Screenshots</summary>

### 3D Customizer

<img src="pets-accessories-store/docs/screenshots/3D-customizer.png" alt="3D Customizer" width="650" />

### Cart

<img src="pets-accessories-store/docs/screenshots/cart.png" alt="Cart" width="650" />

### My Orders

<img src="pets-accessories-store/docs/screenshots/My-Orders.png" alt="My Orders" width="650" />

### Customer Support

<img src="pets-accessories-store/docs/screenshots/Customer-Support.png" alt="Customer Support" width="650" />

### Admin Dashboard

<img src="pets-accessories-store/docs/screenshots/Admin-dashboard.png" alt="Admin Dashboard" width="650" />

### Admin Order Status

<img src="pets-accessories-store/docs/screenshots/admin-order-status.png" alt="Admin Order Status" width="650" />

### Admin Sales Report

<img src="pets-accessories-store/docs/screenshots/admin-sales-report.png" alt="Admin Sales Report" width="650" />

### Admin Stock Report

<img src="pets-accessories-store/docs/screenshots/admin-stock-report.png" alt="Admin Stock Report" width="650" />

### Admin Support Requests

<img src="pets-accessories-store/docs/screenshots/admin-support-requests.png" alt="Admin Support Requests" width="650" />

### Admin Users

<img src="pets-accessories-store/docs/screenshots/admin-users.png" alt="Admin Users" width="650" />

</details>

## Features

- **Storefront catalog**: Browse products by pet type/category, search, and filter by price/customizable items
- **Authentication & roles**: Customer registration/login with session-based auth and admin-protected routes
- **3D customizer**: Customize products (color, pattern, material, stickers, engraved text) with live pricing and design snapshots
- **Mixed cart & checkout**: Cart supports retail and custom items together; mock tokenized payments (Visa/Fawry/Stripe/COD)
- **Order handling**: Inventory checks, checkout transaction rollback on payment failure, warehouse/manufacturing order split, tracking, and cancellation
- **Customer support**: Submit and track support requests tied to orders
- **Admin dashboard**: Manage products/options/orders/users/requests and view sales/stock reports

## Tech Stack

- **Backend**: Node.js, Express, express-session
- **Database**: SQLite (`sqlite3`)
- **Frontend**: HTML, CSS, Vanilla JavaScript, Three.js
- **Architecture**: MVC (models/controllers/services/routes + static view layer)

## Prerequisites

- [Node.js](https://nodejs.org/) v18+ (includes npm)

## Getting Started

1. From the repository root, enter the app folder:
   ```bash
   cd pets-accessories-store
   ```
2. Install dependencies:
   ```bash
   npm install
   ```
3. Start the app:
   ```bash
   npm start
   ```
4. Open [http://localhost:3000](http://localhost:3000) in your browser.

On first startup, the app creates and seeds `database/store.sqlite` automatically.

> **Important:** Run `npm start` from `pets-accessories-store/` and open `http://localhost:3000`.  
> Do not open `pets-accessories-store/public/index.html` with Live Server — the frontend depends on the Express API and SQLite backend.

## Demo Accounts

| Role     | Email                    | Password     |
|----------|--------------------------|--------------|
| Customer | `customer@petstore.com`  | `customer123`|
| Admin    | `admin@petstore.com`     | `admin123`   |

## Available Scripts

- `npm start` — start the Express server
- `npm run seed` — manually run database seeding

## Project Structure

```text
pets-accessories-store/
├── controllers/          # Request handling / app flow (Auth, Catalog, Customizer, Cart/Orders, Admin)
├── database/             # SQLite connection, schema, and seed data
├── models/               # Business logic and data access
│   └── entities/         # Domain entities (User, Product, Order, etc.)
├── public/               # Frontend (SPA-style UI)
│   ├── css/
│   ├── js/               # App logic + Three.js customizer
│   └── index.html
├── routes/               # API route definitions
├── services/             # Mock/external service integrations (payment, shipping, email, assets)
├── uploads/              # Generated design snapshots (created at runtime)
├── server.js             # App entry point
└── package.json
```

## Notes

- The SQLite database is created locally at `pets-accessories-store/database/store.sqlite`.
- Payment processing is mocked/tokenized for demo purposes (no real card data is stored).
- Custom design snapshots are saved locally under `pets-accessories-store/uploads/designs/`.
