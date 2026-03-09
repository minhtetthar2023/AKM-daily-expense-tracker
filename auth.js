// js/auth.js
// Handles authentication: email/password, Google sign-in, phone OTP scaffold, logout,
// and basic user profile creation in Firestore.
// Contains မြန်မာ (Burmese) comments for clarity.

const FB = window.__FB;
if (!FB) console.warn("Firebase not initialized - please include firebase-config.js");

// Helper: get DOM
const $ = (id) => document.getElementById(id);

// Monitor auth state and redirect accordingly
auth.onAuthStateChanged(async (user) => {
  if (user) {
    // Ensure user document exists
    const uRef = db.collection("users").doc(user.uid);
    const doc = await uRef.get();
    if (!doc.exists) {
      await uRef.set({
        name: user.displayName || "",
        email: user.email || "",
        phone: user.phoneNumber || "",
        currency: "MMK",
        darkMode: false,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    // If on login/signup page, redirect to dashboard
    if (location.pathname.endsWith("/login.html") || location.pathname.endsWith("/signup.html") || location.pathname.endsWith("/index.html")) {
      location.href = "dashboard.html";
    } else {
      // update UX: show user's email in dashboard if present
      const emailEl = $("user-email");
      if (emailEl) emailEl.innerText = user.email || user.phoneNumber || "";
      const greeting = $("greeting");
      if (greeting && user.displayName) greeting.innerText = `မင်္ဂလာပါ ${user.displayName}`;
    }
  } else {
    // not logged in: if on protected pages, redirect to login
    const protectedPages = ["/dashboard.html","/add-expense.html","/history.html","/reports.html","/profile.html"];
    if (protectedPages.some(p => location.pathname.endsWith(p))) {
      location.href = "login.html";
    }
  }
});

/* -----------------------
   EMAIL / PASSWORD LOGIN
   ----------------------- */
const loginForm = $("login-form");
if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const email = $("login-email").value;
    const pw = $("login-password").value;
    try {
      await auth.signInWithEmailAndPassword(email, pw);
      // onAuthStateChanged will redirect
    } catch (err) {
      alert("Login error: " + err.message);
    }
  });
}

/* -----------------------
   SIGNUP
   ----------------------- */
const signupForm = $("signup-form");
if (signupForm) {
  signupForm.addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("signup-name").value;
    const email = $("signup-email").value;
    const pw = $("signup-password").value;
    const currency = $("signup-currency").value || "MMK";
    try {
      const res = await auth.createUserWithEmailAndPassword(email, pw);
      await res.user.updateProfile({ displayName: name });
      // create user doc
      await db.collection("users").doc(res.user.uid).set({
        name,
        email,
        currency,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      // redirect handled by onAuthStateChanged
    } catch (err) {
      alert("Signup error: " + err.message);
    }
  });
}

/* -----------------------
   GOOGLE SIGN-IN
   ----------------------- */
const googleLoginButtons = document.querySelectorAll("#google-login, #google-signup");
googleLoginButtons.forEach(btn => btn?.addEventListener("click", async (e) => {
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    await auth.signInWithPopup(provider);
  } catch (err) {
    alert("Google sign-in error: " + err.message);
  }
}));

/* -----------------------
   PHONE OTP (scaffold)
   ----------------------- */
const phoneModal = $("phone-modal");
const phoneLoginBtn = $("phone-login");
if (phoneLoginBtn) phoneLoginBtn.addEventListener("click", () => {
  phoneModal.classList.remove("hidden");
  // Render recaptcha
  if (!window.recaptchaVerifier) {
    window.recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', {
      size: 'invisible'
    });
  }
});
const closePhone = $("close-phone-modal");
if (closePhone) closePhone.addEventListener("click", () => phoneModal.classList.add("hidden"));

const sendOtp = $("send-otp");
if (sendOtp) sendOtp.addEventListener("click", async () => {
  const phoneNumber = $("phone-number").value;
  if (!phoneNumber) return alert("Enter phone number");
  try {
    const appVerifier = window.recaptchaVerifier;
    const confirmationResult = await auth.signInWithPhoneNumber(phoneNumber, appVerifier);
    window.confirmationResult = confirmationResult;
    $("otp-section").classList.remove("hidden");
    alert("OTP sent");
  } catch (err) {
    alert("Phone OTP error: " + err.message);
  }
});

const verifyOtp = $("verify-otp");
if (verifyOtp) verifyOtp.addEventListener("click", async () => {
  const code = $("otp-code").value;
  if (!code) return alert("Enter OTP");
  try {
    await window.confirmationResult.confirm(code);
    phoneModal.classList.add("hidden");
  } catch (err) {
    alert("OTP verify error: " + err.message);
  }
});

/* -----------------------
   LOGOUT
   ----------------------- */
const logoutBtn = $("logout");
if (logoutBtn) logoutBtn.addEventListener("click", () => {
  auth.signOut();
  location.href = "login.html";
});

/* -----------------------
   Simple profile functions used on profile.html
   ----------------------- */
if (location.pathname.endsWith("/profile.html")) {
  auth.onAuthStateChanged(async (user) => {
    if (!user) return;
    const uRef = db.collection("users").doc(user.uid);
    const doc = await uRef.get();
    const data = doc.data() || {};
    $("profile-name").value = data.name || user.displayName || "";
    $("profile-email").value = data.email || user.email || "";
    $("profile-phone").value = data.phone || user.phoneNumber || "";
    $("profile-currency").value = data.currency || "MMK";
    if (data.photoURL) $("profile-photo").src = data.photoURL;
  });

  $("save-profile").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("Not logged in");
    const name = $("profile-name").value;
    const phone = $("profile-phone").value;
    const currency = $("profile-currency").value;
    await db.collection("users").doc(user.uid).set({
      name, phone, currency
    }, { merge: true });
    await user.updateProfile({ displayName: name });
    alert("Profile updated");
  });

  $("change-password").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("Not logged in");
    const email = user.email;
    if (!email) return alert("Email account required for reset");
    try {
      await auth.sendPasswordResetEmail(email);
      alert("Password reset email sent");
    } catch (err) {
      alert("Error: " + err.message);
    }
  });

  $("delete-account").addEventListener("click", async () => {
    const user = auth.currentUser;
    if (!user) return alert("Not logged in");
    if (!confirm("Delete account? This will remove your data.")) return;
    try {
      // Delete user-related data (expenses) - caution in production
      const exs = await db.collection("users").doc(user.uid).collection("expenses").get();
      const batch = db.batch();
      exs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      await db.collection("users").doc(user.uid).delete();
      await user.delete();
      location.href = "index.html";
    } catch (err) {
      alert("Delete error: " + err.message);
    }
  });
}

/* -----------------------
   Dark mode toggle - persists in localStorage and user doc if logged in
   ----------------------- */
const darkToggle = $("toggle-dark");
if (darkToggle) {
  const setDark = (d) => {
    if (d) document.body.classList.add("dark"); else document.body.classList.remove("dark");
    localStorage.setItem("dark", d ? "1" : "0");
    // save to user settings
    const user = auth.currentUser;
    if (user) db.collection("users").doc(user.uid).set({ darkMode: d }, { merge: true });
  };
  const cur = localStorage.getItem("dark") === "1";
  setDark(cur);
  darkToggle.addEventListener("click", () => setDark(!(document.body.classList.contains("dark"))));
}