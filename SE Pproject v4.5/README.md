# Bondor (SE Project v4.5)

This project is a simple ecommerce-style learning marketplace built with static HTML/JS (Firebase on the client) and a small Node/Express server for Stripe Checkout.

## How it works (overview)
- **Frontend**: Static pages in the project root. Firebase Auth + Firestore are used directly from the browser.
- **Roles**: Users sign up as builder/seller/both. Login redirects to the correct dashboard.
- **Catalog**:
  - **Products** (materials) come from Firestore `products`.
  - **Courses** come from Firestore `courses` and include a `price`.
- **Cart**: Stored in `localStorage` (`bondor_cart`). "Buy now" adds items to cart.
- **Checkout**: Cart submits to `/checkout` which creates a Stripe Checkout Session and redirects to Stripe.
- **Fallback price**: If a product/course has no price, a stable random price is used in UI and cart.

## Start the project locally
1. **Install server dependencies**
   ```powershell
   cd "c:\Users\Lenovo\Desktop\SE Pproject v4.5\SE Pproject v4.5\server"
   npm install
   npm install stripe
   npm install swagger-ui
   ```


2. **Create `.env`**
   ```powershell
   copy .env.example .env
   ```
   Set `STRIPE_SECRET_KEY=sk_test_...` in `server/.env`.
3. **Set Stripe publishable key + endpoint**
   - `js/stripe-config.js`:
     - `STRIPE_PUBLISHABLE_KEY = "pk_test_..."`
     - `STRIPE_CHECKOUT_ENDPOINT = "http://localhost:4242/checkout"`
4. **Run the server**
   ```powershell
   npm start
   ```
5. **Open in browser**
   - `http://localhost:4242/`

## Main pages
- `/` Home (login/signup)
- `/login` Login tab
- `/signup` Signup tab
- `/builder-dashboard.html` Builder dashboard
- `/seller-dashboard.html` Seller dashboard
- `/materials.html` Materials listing
- `/courses.html` Courses listing
- `/product-details.html?id=PRODUCT_ID` Product details
- `/cart` Cart page
- `/payment-success.html` Stripe success landing
- `/payment-cancel.html` Stripe cancel landing

## API endpoints (Node/Express)
Base URL: `http://localhost:4242`

### Pages
- `GET /` -> `index.html`
- `GET /login` -> `index.html` (login tab)
- `GET /signup` -> `index.html` (signup tab)
- `GET /cart` -> `cart.html`

### Health
- `GET /health` -> `{ "status": "ok" }`

### Stripe Checkout
- `POST /checkout` (primary)
- `POST /create-checkout-session` (legacy alias)

Request body (preferred):
```json
{
  "items": [
    {
      "id": "course_or_product_id",
      "name": "Item name",
      "description": "Optional",
      "price": 499,
      "image": "https://...",
      "quantity": 1,
      "type": "course"
    }
  ],
  "origin": "http://localhost:4242"
}
```

### Docs
- `GET /swagger` Swagger UI
- `GET /swagger.json` OpenAPI JSON
- `GET /redoc` ReDoc UI

## Data model (Firestore)
Collections used:
- `users` (role, name, email)
- `products` (name, description, price, stock, images, category)
- `courses` (title, business, description, links, price)
- `enrollments` (legacy, not used in cart flow)

## Stripe flow
1. User clicks **Buy now** on a product/course.
2. Item is added to `localStorage` cart and user is redirected to `/cart`.
3. **Pay with Stripe** calls `POST /checkout`.
4. Server creates Stripe Checkout Session and redirects the user.
5. On success, cart is cleared.

## Notes
- Prices are **not** secured server-side (demo only). For production, fetch prices from Firestore on the server before creating the Checkout Session.
- Firebase config is in `js/firebase-config.js`.
- Stripe keys:
  - Publishable: `js/stripe-config.js`
  - Secret: `server/.env`

