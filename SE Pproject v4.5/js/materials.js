import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { collection, query, where, getDocs } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { addToCart } from "./cart-store.js";
import { getPriceOrRandom } from "./price-utils.js";

const params = new URLSearchParams(location.search);
const business = params.get("business");

document.getElementById("btn-back").onclick = () => history.back();
document.getElementById("btn-logout").onclick = async () => {
  await signOut(auth);
  location.href = "./index.html";
};

function businessLabel(key) {
  const map = {
    tshirt: "T-shirt Business",
    candle: "Candle Business",
    soap: "Soap Business",
    sticker: "Sticker & Prints"
  };
  return map[key] || "Materials";
}

function renderEmpty() {
  document.getElementById("materials-list").innerHTML =
    '<p style="color:#9ca3af; padding:0.75rem;">No material packs yet for this business.</p>';
}

async function loadMaterials() {
  const title = document.getElementById("page-title");
  title.textContent = business ? `Materials · ${businessLabel(business)}` : "Materials";

  if (!business) {
    renderEmpty();
    return;
  }

  const qy = query(collection(db, "products"), where("category", "==", business));
  const snap = await getDocs(qy);

  if (snap.empty) {
    renderEmpty();
    return;
  }

  const wrap = document.getElementById("materials-list");
  wrap.innerHTML = "";

  snap.forEach((d) => {
    const p = d.data();
    const img = p.images && p.images[0] ? p.images[0] : "";
    const displayPrice = getPriceOrRandom(d.id, p.price);
    const imgHtml = `
  <div class="product-image">
    ${
      img
        ? `<img src="${img}" alt="${p.name}" />`
        : `<div class="img-placeholder">📦</div>`
    }
  </div>
`;


    const card = document.createElement("article");
    card.className = "dock-card";
    card.innerHTML = `
      <div class="dock-card-header">
        ${imgHtml}
        <div>
          <h2 class="dock-title">${p.name}</h2>
          <p class="dock-sub">${p.description || ""}</p>
        </div>
      </div>
      <div class="dock-tags">
        <span>BDT ${displayPrice}</span>
        <span>Stock: ${p.stock}</span>
      </div>
      <div class="dock-actions">
        <button class="dock-btn primary">Buy now</button>
        <button class="dock-btn ghost">Details</button>
      </div>
    `;

    card.querySelector(".dock-btn.primary").onclick = () => {
      addToCart({
        id: d.id,
        type: "product",
        name: p.name || "Product",
        description: p.description || "",
        price: displayPrice,
        image: img
      });
      location.href = "./cart.html";
    };

    card.querySelector(".dock-btn.ghost").onclick = () => {
      location.href = `./product-details.html?id=${d.id}`;
    };


    wrap.appendChild(card);
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) location.href = "./index.html";
  else loadMaterials();
});



