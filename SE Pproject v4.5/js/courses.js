import { auth, db } from "./firebase-config.js";
import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  collection,
  query,
  where,
  getDocs,
  doc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";
import { addToCart } from "./cart-store.js";
import { getPriceOrRandom } from "./price-utils.js";

const grid = document.getElementById("courses-grid");
const msg = document.getElementById("page-msg");
const titleEl = document.getElementById("page-title");

const btnBack = document.getElementById("btn-back");
const btnLogout = document.getElementById("btn-logout");
const btnMyCourses = document.getElementById("btn-my-courses");

btnBack?.addEventListener("click", () => history.back());
btnMyCourses?.addEventListener("click", () => (location.href = "./my-courses.html"));

btnLogout?.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "./index.html";
});

function setMsg(text, error = false) {
  if (!msg) return;
  msg.textContent = text;
  msg.style.color = error ? "#fb7185" : "#86efac";
}

function getBusiness() {
  return new URLSearchParams(location.search).get("business") || "";
}

function businessLabel(key) {
  const map = {
    tshirt: "T-shirt Business",
    candle: "Candle Business",
    soap: "Soap Business",
    sticker: "Sticker & Prints"
  };
  return map[key] || "Business";
}

async function getRole(uid) {
  const u = await getDoc(doc(db, "users", uid));
  return u.exists() ? (u.data().role || "builder") : "builder";
}

function cardTemplate(course, courseId, enrolled) {
  const safeTitle = course.title || "Untitled course";
  const safeDesc = course.description || "No description provided yet.";
  const modules = Array.isArray(course.links) ? course.links.length : 0;
  const displayPrice = getPriceOrRandom(courseId, course.price);
  const priceLabel = `BDT ${displayPrice}`;
  const buttonLabel = enrolled ? "Purchased" : "Buy now";
  const buttonDisabled = enrolled ? "disabled" : "";

  return `
    <article class="dock-card">
      <div class="dock-card-header">
        <div class="dock-icon">🎓</div>
        <div>
          <h2 class="dock-title">${escapeHtml(safeTitle)}</h2>
          <p class="dock-sub">${escapeHtml(safeDesc)}</p>
        </div>
      </div>

      <div class="dock-tags">
        <span>${modules} modules</span>
        <span>${escapeHtml(businessLabel(course.business || ""))}</span>
        <span>${priceLabel}</span>
      </div>

      <div class="dock-actions">
        <button class="dock-btn primary" data-buy="${courseId}" ${buttonDisabled}>
          ${buttonLabel}
        </button>
        <button class="dock-btn ghost" data-open="${courseId}">Preview</button>
      </div>
    </article>
  `;
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

async function renderCourses(user) {
  const business = getBusiness();
  if (!business) {
    setMsg("Missing business in URL. Open from the dashboard buttons.", true);
    return;
  }

  titleEl.textContent = `${businessLabel(business)} – Courses`;

  // Role guard (builder or both)
  const role = await getRole(user.uid);
  if (role !== "builder" && role !== "both") {
    location.href = "./seller-dashboard.html";
    return;
  }

  setMsg("Loading courses…");

  // Load courses for this business
  const coursesSnap = await getDocs(query(collection(db, "courses"), where("business", "==", business)));

  // Load enrollments for this user + business
  const enrollSnap = await getDocs(
    query(collection(db, "enrollments"), where("userId", "==", user.uid), where("business", "==", business))
  );
  const enrolledSet = new Set();
  enrollSnap.forEach(d => enrolledSet.add(d.data().courseId));

  if (coursesSnap.empty) {
    grid.innerHTML = "";
    setMsg("No courses posted yet for this business.", true);
    return;
  }

  // Render
  let html = "";
  const courseMap = new Map();
  coursesSnap.forEach(d => {
    const c = d.data();
    courseMap.set(d.id, c);
    html += cardTemplate(c, d.id, enrolledSet.has(d.id));
  });
  grid.innerHTML = html;

  setMsg("");

  // Buy buttons
  grid.querySelectorAll("[data-buy]").forEach(btn => {
    btn.addEventListener("click", () => {
      const courseId = btn.getAttribute("data-buy");
      if (!courseId) return;

      const course = courseMap.get(courseId);
      if (!course) return;
      const displayPrice = getPriceOrRandom(courseId, course.price);

      addToCart({
        id: courseId,
        type: "course",
        name: course.title || "Course",
        description: course.description || "",
        price: displayPrice,
        image: ""
      });

      setMsg("Added to cart.");
      location.href = "./cart.html";
    });
  });

  // Preview buttons (open first module link in new tab if exists)
  grid.querySelectorAll("[data-open]").forEach(btn => {
    btn.addEventListener("click", async () => {
      const courseId = btn.getAttribute("data-open");
      if (!courseId) return;

      try {
        const cDoc = await getDoc(doc(db, "courses", courseId));
        if (!cDoc.exists()) return setMsg("Course not found.", true);
        const c = cDoc.data();
        const first = Array.isArray(c.links) ? c.links[0] : null;
        if (!first) return setMsg("No YouTube link added yet.", true);
        window.open(first, "_blank", "noopener,noreferrer");
      } catch (err) {
        console.error(err);
        setMsg(err.message || "Could not open preview.", true);
      }
    });
  });
}

onAuthStateChanged(auth, (user) => {
  if (!user) return (location.href = "./index.html");
  renderCourses(user);
});








