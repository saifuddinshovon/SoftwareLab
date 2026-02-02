// js/auth.js
import { auth, db } from "./firebase-config.js";
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-auth.js";
import {
  doc,
  setDoc,
  getDoc
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

// Tabs
const showLoginBtn = document.getElementById("show-login");
const showSignupBtn = document.getElementById("show-signup");

// Forms
const loginForm = document.getElementById("login-form");
const signupForm = document.getElementById("signup-form");
const authMessage = document.getElementById("auth-message");

// ---------- TAB SWITCH ----------
function showLogin() {
  showLoginBtn.classList.add("active");
  showSignupBtn.classList.remove("active");
  loginForm.classList.remove("hidden");
  signupForm.classList.add("hidden");
  authMessage.textContent = "";
}

function showSignup() {
  showSignupBtn.classList.add("active");
  showLoginBtn.classList.remove("active");
  signupForm.classList.remove("hidden");
  loginForm.classList.add("hidden");
  authMessage.textContent = "";
}

showLoginBtn.addEventListener("click", e => {
  e.preventDefault();
  showLogin();
});

showSignupBtn.addEventListener("click", e => {
  e.preventDefault();
  showSignup();
});

function initialMode() {
  const path = window.location.pathname.toLowerCase();
  if (path.endsWith("/signup")) return "signup";
  if (path.endsWith("/login")) return "login";

  const mode = new URLSearchParams(window.location.search).get("mode");
  if (mode === "signup") return "signup";
  if (mode === "login") return "login";

  return "login";
}

if (initialMode() === "signup") {
  showSignup();
} else {
  showLogin();
}

// ---------- HELPERS ----------
function msg(text, error = false) {
  authMessage.textContent = text;
  authMessage.style.color = error ? "#fb7185" : "#86efac";
}

async function redirectByRole(uid) {
  const snap = await getDoc(doc(db, "users", uid));
  if (!snap.exists()) {
    window.location.href = "./builder-dashboard.html";
    return;
  }

  const { role } = snap.data();
  if (role === "seller") {
    window.location.href = "./seller-dashboard.html";
  } else {
    window.location.href = "./builder-dashboard.html";
  }
}

// If already logged in, skip login/signup view.
onAuthStateChanged(auth, (user) => {
  if (user) {
    redirectByRole(user.uid);
  }
});

// ---------- SIGN UP ----------
signupForm.addEventListener("submit", async e => {
  e.preventDefault();
  msg("Creating account...");

  const name = document.getElementById("signup-name").value.trim();
  const email = document.getElementById("signup-email").value.trim();
  const password = document.getElementById("signup-password").value;
  const role = document.querySelector('input[name="role"]:checked').value;

  try {
    const cred = await createUserWithEmailAndPassword(auth, email, password);

    await setDoc(doc(db, "users", cred.user.uid), {
      uid: cred.user.uid,
      name,
      email,
      role,
      createdAt: Date.now()
    });

    msg("Account created! Redirecting...");
    redirectByRole(cred.user.uid);
  } catch (err) {
    msg(err.message, true);
  }
});

// ---------- LOGIN ----------
loginForm.addEventListener("submit", async e => {
  e.preventDefault();
  msg("Logging in...");

  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  try {
    const cred = await signInWithEmailAndPassword(auth, email, password);
    msg("Success! Redirecting...");
    redirectByRole(cred.user.uid);
  } catch (err) {
    msg(err.message, true);
  }
});
