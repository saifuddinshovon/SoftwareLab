import { STRIPE_PUBLISHABLE_KEY, STRIPE_CHECKOUT_ENDPOINT } from "./stripe-config.js";
import { loadCart, removeFromCart, cartTotal, saveCart } from "./cart-store.js";
import { getPriceOrRandom } from "./price-utils.js";

const itemsEl = document.getElementById("cart-items");
const totalEl = document.getElementById("cart-total");
const statusEl = document.getElementById("cart-status");
const checkoutBtn = document.getElementById("btn-checkout");
const backBtn = document.getElementById("btn-back");
const dashboardBtn = document.getElementById("btn-dashboard");

backBtn?.addEventListener("click", () => history.back());
dashboardBtn?.addEventListener("click", () => (location.href = "./builder-dashboard.html"));

function setStatus(message, error = false) {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.style.color = error ? "#fb7185" : "#86efac";
}

function renderCart() {
  const cart = loadCart();
  if (!itemsEl) return;

  if (!cart.length) {
    itemsEl.innerHTML = "<p>Your cart is empty.</p>";
    totalEl.textContent = "Total: BDT 0";
    checkoutBtn.disabled = true;
    return;
  }

  let updated = false;
  const html = cart
    .map((item) => {
      const name = item.name || "Item";
      const desc = item.description || "";
      const price = getPriceOrRandom(item.id, item.price);
      if (price !== Number(item.price)) {
        item.price = price;
        updated = true;
      }
      const qty = Number(item.qty || 1);
      const img = item.image || "";
      const typeLabel = item.type === "course" ? "Course" : "Product";

      return `
        <article class="dock-card">
          <div class="dock-card-header">
            <div class="product-image">
              ${img ? `<img src="${img}" alt="${name}" />` : `<div class="img-placeholder">BOX</div>`}
            </div>
            <div>
              <h2 class="dock-title">${name}</h2>
              <p class="dock-sub">${desc}</p>
            </div>
          </div>
          <div class="dock-tags">
            <span>${typeLabel}</span>
            <span>BDT ${price}</span>
            <span>Qty: ${qty}</span>
          </div>
          <div class="dock-actions">
            <button class="dock-btn ghost" data-remove="${item.id}" data-type="${item.type}">Remove</button>
          </div>
        </article>
      `;
    })
    .join("");

  itemsEl.innerHTML = html;
  if (updated) saveCart(cart);
  totalEl.textContent = `Total: BDT ${cartTotal(cart)}`;
  setStatus("");
  checkoutBtn.disabled = false;

  itemsEl.querySelectorAll("[data-remove]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const id = btn.getAttribute("data-remove");
      const type = btn.getAttribute("data-type");
      removeFromCart(id, type);
      renderCart();
    });
  });
}

const stripeReady = typeof window !== "undefined" && window.Stripe;
const stripeKeyReady =
  STRIPE_PUBLISHABLE_KEY &&
  !STRIPE_PUBLISHABLE_KEY.includes("REPLACE_ME") &&
  STRIPE_PUBLISHABLE_KEY.startsWith("pk_");
const endpointReady =
  STRIPE_CHECKOUT_ENDPOINT &&
  !STRIPE_CHECKOUT_ENDPOINT.includes("YOUR_FUNCTION_ENDPOINT");

if (!stripeReady) {
  setStatus("Stripe failed to load. Check your network or Stripe.js.", true);
  checkoutBtn.disabled = true;
}

if (!stripeKeyReady || !endpointReady) {
  setStatus("Stripe is not configured yet. Update js/stripe-config.js.", true);
  checkoutBtn.disabled = true;
}

const stripe = stripeReady && stripeKeyReady ? window.Stripe(STRIPE_PUBLISHABLE_KEY) : null;

  checkoutBtn?.addEventListener("click", async () => {
    if (!stripe) return;

    const cart = loadCart();
    if (!cart.length) return;

  checkoutBtn.disabled = true;
  setStatus("Redirecting to secure checkout...");

  const items = cart.map((item) => ({
    id: item.id,
    name: item.name || "Item",
    description: item.description || "",
    price: Number(item.price) || 0,
    image: item.image || "",
    quantity: Number(item.qty || 1),
    type: item.type || "product"
  }));

  try {
    const res = await fetch(STRIPE_CHECKOUT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, origin: window.location.origin })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || "Unable to start checkout.");
    }

    const result = await stripe.redirectToCheckout({ sessionId: data.sessionId });
    if (result.error) throw result.error;
  } catch (err) {
    setStatus(err.message || "Payment failed.", true);
    checkoutBtn.disabled = false;
  }
});

renderCart();
