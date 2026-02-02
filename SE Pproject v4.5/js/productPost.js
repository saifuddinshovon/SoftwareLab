import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { doc, getDoc, addDoc, collection, updateDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const btnBack = document.getElementById("btn-back");
const btnLogout = document.getElementById("btn-logout");
const form = document.getElementById("product-form");
const msgEl = document.getElementById("form-msg");

btnBack?.addEventListener("click", () => history.back());
btnLogout?.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "./index.html";
});

function setMsg(text, error=false) {
  msgEl.textContent = text;
  msgEl.style.color = error ? "#fb7185" : "#86efac";
}

function getImages() {
  const urls = [
    document.getElementById("img1").value.trim(),
    document.getElementById("img2").value.trim(),
    document.getElementById("img3").value.trim()
  ].filter(Boolean);
  return urls;
}

function qs(name) {
  return new URLSearchParams(location.search).get(name);
}

async function requireSeller(user) {
  const uSnap = await getDoc(doc(db, "users", user.uid));
  if (!uSnap.exists()) return "seller";
  return uSnap.data().role || "seller";
}

async function loadEdit(user, id) {
  const pSnap = await getDoc(doc(db, "products", id));
  if (!pSnap.exists()) return;

  const p = pSnap.data();
  if (p.sellerId !== user.uid) {
    setMsg("You can't edit another seller's product.", true);
    return;
  }

  document.getElementById("p-name").value = p.name || "";
  document.getElementById("p-category").value = p.category || "";
  document.getElementById("p-desc").value = p.description || "";
  document.getElementById("p-price").value = p.price ?? "";
  document.getElementById("p-stock").value = p.stock ?? "";

  const imgs = p.images || [];
  document.getElementById("img1").value = imgs[0] || "";
  document.getElementById("img2").value = imgs[1] || "";
  document.getElementById("img3").value = imgs[2] || "";

  document.querySelector(".dash-title").textContent = "Edit product";
  document.querySelector(".dash-sub").textContent = "Update details, then save.";
  document.querySelector(".form-submit").textContent = "Save changes";
}

onAuthStateChanged(auth, async (user) => {
  if (!user) return (location.href = "./index.html");

  const role = await requireSeller(user);
  if (role !== "seller" && role !== "both") {
    location.href = "./builder-dashboard.html";
    return;
  }

  const editId = qs("edit");
  if (editId) loadEdit(user, editId);

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setMsg("Saving…");

    const payload = {
      name: document.getElementById("p-name").value.trim(),
      category: document.getElementById("p-category").value,
      description: document.getElementById("p-desc").value.trim(),
      price: Number(document.getElementById("p-price").value),
      stock: Number(document.getElementById("p-stock").value),
      images: getImages(),
      sellerId: user.uid,
      updatedAt: Date.now()
    };

    try {
      const editId = qs("edit");
      if (editId) {
        await updateDoc(doc(db, "products", editId), payload);
        setMsg("Updated! Returning to seller dashboard…");
      } else {
        payload.createdAt = Date.now();
        await addDoc(collection(db, "products"), payload);
        setMsg("Posted! Returning to seller dashboard…");
      }
      setTimeout(() => (location.href = "./seller-dashboard.html"), 700);
    } catch (err) {
      setMsg(err.message, true);
    }
  });
});
