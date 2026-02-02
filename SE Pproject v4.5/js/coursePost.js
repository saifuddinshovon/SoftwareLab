import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { addDoc, collection } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Grab elements safely
const form = document.getElementById("course-form");
const msg = document.getElementById("form-msg");

const titleEl = document.getElementById("c-title");
const businessEl = document.getElementById("c-business");
const priceEl = document.getElementById("c-price");
const descEl = document.getElementById("c-desc");
const linksEl = document.getElementById("c-links");

function setMsg(text, error = false) {
  if (!msg) return;
  msg.textContent = text;
  msg.style.color = error ? "#fb7185" : "#86efac";
}

document.getElementById("btn-logout").onclick = async () => {
  await signOut(auth);
  location.href = "./index.html";
};

onAuthStateChanged(auth, (user) => {
  if (!user) return (location.href = "./index.html");

  if (!form) {
    console.error("❌ course-form not found");
    return;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    setMsg("Publishing…");

    const links = (linksEl.value || "")
      .split("\n")
      .map(l => l.trim())
      .filter(Boolean);

    try {
      await addDoc(collection(db, "courses"), {
        title: titleEl.value.trim(),
        business: businessEl.value,
        price: Number(priceEl.value),
        description: descEl.value.trim(),
        links,
        sellerId: user.uid,
        createdAt: Date.now()
      });

      setMsg("Done ✅ Redirecting…");
      setTimeout(() => {
        location.href = "./seller-dashboard.html";
      }, 700);

    } catch (err) {
      console.error(err);
      setMsg(err.message, true);
    }
  });
});
