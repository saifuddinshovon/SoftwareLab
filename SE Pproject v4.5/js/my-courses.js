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

const grid = document.getElementById("my-courses-grid");
const msg = document.getElementById("page-msg");

document.getElementById("btn-back")?.addEventListener("click", () => history.back());
document.getElementById("btn-logout")?.addEventListener("click", async () => {
  await signOut(auth);
  location.href = "./index.html";
});

function setMsg(text, error = false) {
  if (!msg) return;
  msg.textContent = text;
  msg.style.color = error ? "#fb7185" : "#86efac";
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function courseCard(course, courseId, business) {
  const safeTitle = course.title || "Untitled course";
  const safeDesc = course.description || "No description provided yet.";
  const links = Array.isArray(course.links) ? course.links : [];

  const linksHtml = links.length
    ? links.map((u, i) => `<a class="tiny-link" href="${escapeHtml(u)}" target="_blank" rel="noopener noreferrer">Module ${i + 1}</a>`).join(" ")
    : `<span class="tiny-note">No modules yet</span>`;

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
        <span>${escapeHtml(business || "")}</span>
        <span>${links.length} modules</span>
      </div>

      <div class="dock-actions" style="gap: 10px; flex-wrap: wrap;">
        ${linksHtml}
      </div>
    </article>
  `;
}

async function renderMyCourses(user) {
  setMsg("Loading your courses…");

  const enrollSnap = await getDocs(query(collection(db, "enrollments"), where("userId", "==", user.uid)));

  if (enrollSnap.empty) {
    grid.innerHTML = "";
    setMsg("You haven't enrolled in any courses yet.", true);
    return;
  }

  // Load each course doc (fine for MVP)
  let html = "";
  for (const e of enrollSnap.docs) {
    const enr = e.data();
    const courseId = enr.courseId;
    const business = enr.business;

    const cDoc = await getDoc(doc(db, "courses", courseId));
    if (!cDoc.exists()) continue;

    html += courseCard(cDoc.data(), courseId, business);
  }

  grid.innerHTML = html || "";
  setMsg(html ? "" : "No course data found (maybe deleted).", !html);
}

onAuthStateChanged(auth, (user) => {
  if (!user) return (location.href = "./index.html");
  renderMyCourses(user);
});
