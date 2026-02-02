import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// --- existing auth guard ---
onAuthStateChanged(auth, async (user) => {
  if (!user) {
    location.href = "./index.html";
    return;
  }

  // --- NEW: Mode Toggle (only for role="both") ---
  await setupModeToggle(user);
});

// --- existing logout ---
document.getElementById("btn-logout").onclick = async () => {
  await signOut(auth);
  location.href = "./index.html";
};

// --- existing my courses ---
document.getElementById("btn-my-courses").onclick = () => {
  location.href = "./my-courses.html";
};

// --- existing routing buttons (courses/materials) ---
document.querySelectorAll("[data-action]").forEach((btn) => {
  btn.onclick = () => {
    location.href = `./${btn.dataset.action}.html?business=${btn.dataset.business}`;
  };
});

// =====================
// Mode Toggle helpers
// =====================
const toggleWrap = document.getElementById("mode-toggle");      // container
const modeBuilder = document.getElementById("mode-builder");    // button
const modeSeller = document.getElementById("mode-seller");      // button

function setActiveMode(which) {
  modeBuilder?.classList.toggle("active", which === "builder");
  modeSeller?.classList.toggle("active", which === "seller");
}

async function setupModeToggle(user) {
  if (!toggleWrap || !modeBuilder || !modeSeller) return; // if HTML not added, do nothing

  const snap = await getDoc(doc(db, "users", user.uid));
  const role = snap.exists() ? snap.data().role : "builder";

  if (role === "both") {
    toggleWrap.classList.remove("hidden");
    setActiveMode("builder");

    modeBuilder.onclick = () => setActiveMode("builder"); // stay here
    modeSeller.onclick = () => {
      setActiveMode("seller");
      location.href = "./seller-dashboard.html";
    };
  } else {
    toggleWrap.classList.add("hidden");
  }
}
