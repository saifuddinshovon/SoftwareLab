import { db } from "./firebase-config.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

import { auth } from "./firebase-config.js";
import { onAuthStateChanged } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { addToCart } from "./cart-store.js";
import { getPriceOrRandom } from "./price-utils.js";


const params = new URLSearchParams(location.search);
const id = params.get("id");

const wrap = document.getElementById("product-details");

if (!id) {
  wrap.innerHTML = "<p>Invalid product</p>";
}

const ref = doc(db, "products", id);
const snap = await getDoc(ref);

if (!snap.exists()) {
  wrap.innerHTML = "<p>Product not found</p>";
}

const p = snap.data();
const displayPrice = getPriceOrRandom(id, p.price);

wrap.innerHTML = `
  <h1 class="dash-title">${p.name}</h1>
  <p class="dash-sub">${p.description || ""}</p>

  <div class="dock-grid" style="margin-top:1rem;">
    ${p.images.map(img => `
      <img src="${img}" style="width:100%; border-radius:16px;" />
    `).join("")}
  </div>

  <p style="margin-top:1rem;">BDT ${displayPrice}</p>
  <p>📦 Stock: ${p.stock}</p>
  <div class="dock-actions" style="margin-top:1rem;">
    <button class="dock-btn primary" id="btn-buy-now">Buy now</button>
  </div>
`;

const buyNowBtn = document.getElementById("btn-buy-now");
buyNowBtn?.addEventListener("click", () => {
  addToCart({
    id,
    type: "product",
    name: p.name || "Product",
    description: p.description || "",
    price: displayPrice,
    image: p.images && p.images[0] ? p.images[0] : ""
  });
  location.href = "./cart.html";
});

onAuthStateChanged(auth, user => {
  if (user && user.uid === p.sellerId) {
    wrap.innerHTML += `
      <button class="nav-btn" style="margin-top:1rem;"
        onclick="location.href='./edit-product.html?id=${id}'">
        Edit product
      </button>
    `;
  }
});




