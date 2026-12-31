/* =========================================================
   SHARED LAYOUT
   Replaces <header> and <nav> with standardized versions.
   Requires: supabase-config.js and auth-guard.js loaded first.
========================================================= */

(function () {
  "use strict";

  const NAV_ITEMS = [
    { href: "dashboard.html", label: "🏠 Dashboard" },
    { href: "students.html", label: "👨‍🎓 Students" },
    { href: "teachers.html", label: "👨‍🏫 Teachers" },
    { href: "classes.html", label: "🏫 Classes" },
    { href: "subjects.html", label: "📚 Subjects" },
    { href: "attendance.html", label: "📋 Attendance" },
    { href: "exams.html", label: "📝 Exams & Marks" },
    { href: "fees.html", label: "💰 Fees" },
    { href: "results.html", label: "📊 Results" },
    { href: "reports.html", label: "📈 Reports" },
    { href: "#", label: "⚙️ Settings" }
  ];

  function currentPage() {
    return (window.location.pathname.split("/").pop() || "").toLowerCase();
  }

  /* ---------- Nav ---------- */

  function renderNav() {
    const nav = document.querySelector("nav");
    if (!nav) return;

    nav.className = "app-nav";
    const page = currentPage();

    nav.innerHTML = NAV_ITEMS.map(function (item) {
      const isActive =
        item.href !== "#" && page === item.href.toLowerCase();

      return (
        '<a href="' + item.href + '" class="' +
        (isActive ? "active" : "") + '">' +
        item.label + "</a>"
      );
    }).join("");
  }

  /* ---------- Header ---------- */

  function renderHeader() {
    const header = document.querySelector("header");
    if (!header) return;

    header.className = "app-header";
    header.innerHTML =
      '<div class="app-header-title">' +
        "<h1>My School</h1>" +
        "<p>School Information System</p>" +
      "</div>" +
      '<div class="app-header-actions">' +
        '<span class="app-user-badge" id="userEmail">Loading...</span>' +
        '<button type="button" class="app-back-btn" id="backButton" title="Go Back">←</button>' +
        '<button type="button" class="app-logout-btn" id="logoutButton">Logout</button>' +
      "</div>";

    /* Back button */
    const backBtn = header.querySelector("#backButton");
    backBtn.addEventListener("click", function () {
      if (window.history.length > 1) {
        window.history.back();
      } else {
        window.location.href = "dashboard.html";
      }
    });

    /* Logout button */
    const logoutBtn = header.querySelector("#logoutButton");
    logoutBtn.addEventListener("click", async function () {
      logoutBtn.disabled = true;
      logoutBtn.textContent = "Logging out...";

      try {
        if (window.authGuard && typeof window.authGuard.logout === "function") {
          await window.authGuard.logout();
        } else {
          window.location.replace("login.html");
        }
      } catch (err) {
        console.error("Logout failed:", err);
        logoutBtn.disabled = false;
        logoutBtn.textContent = "Logout";
      }
    });

    /* Hide back button on dashboard (home page) */
    if (currentPage() === "dashboard.html") {
      backBtn.style.display = "none";
    }

    /* Load user email */
    (async function () {
      try {
        const db = window.supabaseClient;
        if (!db) return;

        const res = await db.auth.getSession();
        const session = res && res.data && res.data.session;
        const email =
          (session && session.user && session.user.email) || "User";

        const badge = header.querySelector("#userEmail");
        if (badge) badge.textContent = email;
      } catch (err) {
        console.error("Could not load user email:", err);
      }
    })();
  }

  /* ---------- Init ---------- */

  function init() {
    renderNav();
    renderHeader();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
