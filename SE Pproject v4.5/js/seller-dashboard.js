import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import { collection, query, where, getDocs, doc, getDoc } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const prodBody = document.getElementById("products-tbody");
const courseBody = document.getElementById("courses-tbody");

document.getElementById("btn-logout").onclick = async () => {
  await signOut(auth);
  location.href = "./index.html";
};

async function loadProducts(uid) {
  const snap = await getDocs(query(collection(db, "products"), where("sellerId", "==", uid)));
  prodBody.innerHTML = snap.empty ? "<tr><td colspan='4'>No products yet</td></tr>" : "";
  document.getElementById("stat-products").textContent = snap.size;

  snap.forEach((d) => {
    const p = d.data();
    prodBody.innerHTML += `<tr><td>${p.name}</td><td>${p.category}</td><td>${p.price}</td><td>—</td></tr>`;
  });
}

async function loadCourses(uid) {
  const snap = await getDocs(query(collection(db, "courses"), where("sellerId", "==", uid)));
  courseBody.innerHTML = snap.empty ? "<tr><td colspan='3'>No courses yet</td></tr>" : "";

  snap.forEach((d) => {
    const c = d.data();
    courseBody.innerHTML += `<tr><td>${c.title}</td><td>${c.business}</td><td>—</td></tr>`;
  });
}

// =====================
// Mode Toggle helpers
// =====================
const toggleWrap = document.getElementById("mode-toggle");   // container
const modeBuilder = document.getElementById("mode-builder"); // button
const modeSeller = document.getElementById("mode-seller");   // button

function setActiveMode(which) {
  modeBuilder?.classList.toggle("active", which === "builder");
  modeSeller?.classList.toggle("active", which === "seller");
}

async function setupModeToggle(user) {
  if (!toggleWrap || !modeBuilder || !modeSeller) return; // if HTML not added, do nothing

  const snap = await getDoc(doc(db, "users", user.uid));
  const role = snap.exists() ? snap.data().role : "seller";

  if (role === "both") {
    toggleWrap.classList.remove("hidden");
    setActiveMode("seller");

    modeSeller.onclick = () => setActiveMode("seller"); // stay here
    modeBuilder.onclick = () => {
      setActiveMode("builder");
      location.href = "./builder-dashboard.html";
    };
  } else {
    toggleWrap.classList.add("hidden");
  }
}

onAuthStateChanged(auth, async (user) => {
  if (!user) return (location.href = "./index.html");

  await setupModeToggle(user);

  loadProducts(user.uid);
  loadCourses(user.uid);
});
