import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { STRIPE_PUBLISHABLE_KEY, STRIPE_CHECKOUT_ENDPOINT } from "./stripe-config.js";
import { getPriceOrRandom } from "./price-utils.js";

const params = new URLSearchParams(location.search);
const id = params.get("id");

const detailsEl = document.getElementById("payment-details");
const statusEl = document.getElementById("payment-status");
const payBtn = document.getElementById("btn-pay");
const backBtn = document.getElementById("btn-back");
const cancelBtn = document.getElementById("btn-cancel");

backBtn?.addEventListener("click", () => history.back());
cancelBtn?.addEventListener("click", () => history.back());

function setStatus(message, error = false) {
  if (!statusEl) return;
  statusEl.textContent = message;
  statusEl.style.color = error ? "#fb7185" : "#86efac";
}

if (!id) {
  detailsEl.innerHTML = "<p>Invalid product.</p>";
  payBtn.disabled = true;
}

let product = null;
if (id) {
  const ref = doc(db, "products", id);
  const snap = await getDoc(ref);
  if (!snap.exists()) {
    detailsEl.innerHTML = "<p>Product not found.</p>";
    payBtn.disabled = true;
  } else {
    product = snap.data();
    const displayPrice = getPriceOrRandom(id, product.price);
    const img = product.images && product.images[0] ? product.images[0] : "";
    detailsEl.innerHTML = `
      <article class="dock-card">
        <div class="dock-card-header">
          <div class="product-image">
            ${img ? `<img src="${img}" alt="${product.name}" />` : `<div class="img-placeholder">BOX</div>`}
          </div>
          <div>
            <h2 class="dock-title">${product.name}</h2>
            <p class="dock-sub">${product.description || ""}</p>
          </div>
        </div>
        <div class="dock-tags">
          <span>BDT ${displayPrice}</span>
          <span>Stock: ${product.stock}</span>
        </div>
      </article>
    `;
    product.price = displayPrice;
  }
}

const stripeReady = typeof window !== "undefined" && window.Stripe;
const stripeKeyReady =
  STRIPE_PUBLISHABLE_KEY &&
  !STRIPE_PUBLISHABLE_KEY.includes("pk_test_51SuG1QDh0uKTGDpvKSBo7AVOnHG17FTyREz7RgP5DIgRikC10IoRrJpDsVBisnxSkQAl7ZK3kXYY1uWRvpM6GGLC00TLAW6RgW") &&
  STRIPE_PUBLISHABLE_KEY.startsWith("pk_");
const endpointReady =
  STRIPE_CHECKOUT_ENDPOINT &&
  !STRIPE_CHECKOUT_ENDPOINT.includes("YOUR_FUNCTION_ENDPOINT");

if (!stripeReady) {
  setStatus("Stripe failed to load. Check your network or Stripe.js.", true);
  payBtn.disabled = true;
}

if (!stripeKeyReady || !endpointReady) {
  setStatus("Stripe is not configured yet. Update js/stripe-config.js.", true);
  payBtn.disabled = true;
}

const stripe = stripeReady && stripeKeyReady ? window.Stripe(STRIPE_PUBLISHABLE_KEY) : null;

payBtn.addEventListener("click", async () => {
  if (!stripe || !product) return;
  payBtn.disabled = true;
  setStatus("Redirecting to secure checkout...");

  try {
    const res = await fetch(STRIPE_CHECKOUT_ENDPOINT, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        productId: id,
        name: product.name,
        description: product.description || "",
        price: product.price,
        image: product.images && product.images[0] ? product.images[0] : "",
        origin: window.location.origin
      })
    });

    const data = await res.json();
    if (!res.ok) {
      throw new Error(data?.error || "Unable to start checkout.");
    }

    const result = await stripe.redirectToCheckout({ sessionId: data.sessionId });
    if (result.error) throw result.error;
  } catch (err) {
    setStatus(err.message || "Payment failed.", true);
    payBtn.disabled = false;
  }
});
