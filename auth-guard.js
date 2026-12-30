// auth-guard.js
"use strict";

(function () {
  function getClient() {
    return window.supabaseClient;
  }

  async function getCurrentUserAndRole() {
    const db = getClient();

    if (!db) {
      console.error("Supabase client is not ready.");
      window.location.replace("login.html");
      return null;
    }

    const {
      data: { session },
      error: sessionError
    } = await db.auth.getSession();

    if (sessionError || !session) {
      window.location.replace("login.html");
      return null;
    }

    const { data: roleRow, error: roleError } = await db
      .from("user_roles")
      .select("role")
      .eq("user_id", session.user.id)
      .maybeSingle();

    if (roleError || !roleRow) {
      console.error("Role lookup failed:", roleError);
      await db.auth.signOut();
      window.location.replace("login.html");
      return null;
    }

    return {
      user: session.user,
      role: roleRow.role
    };
  }

  async function requireRole(allowedRoles = [], redirectTo = "dashboard.html") {
    const auth = await getCurrentUserAndRole();
    if (!auth) return null;

    if (allowedRoles.length > 0 && !allowedRoles.includes(auth.role)) {
      alert("You do not have permission to access this page.");

      const db = getClient();
      const isDashboard = window.location.pathname.endsWith("dashboard.html");

      if (isDashboard && db) {
        await db.auth.signOut();
        window.location.replace("login.html");
      } else {
        window.location.replace(redirectTo);
      }

      return null;
    }

    return auth;
  }

  function applyRoleNavigation(role) {
    const roleMap = {
      index: ["admin", "teacher", "student", "parent"],
      students: ["admin", "teacher"],
      teachers: ["admin"],
      classes: ["admin", "teacher"],
      subjects: ["admin", "teacher"],
      attendance: ["admin", "teacher"],
      exams: ["admin", "teacher"],
      results: ["admin", "teacher", "student", "parent"],
      fees: ["admin"],
      reports: ["admin", "teacher"]
    };

    document.querySelectorAll('a[href$=".html"]').forEach(function (link) {
      const href = link.getAttribute("href") || "";
      const page = href.replace(".html", "").split("/").pop();
      const allowed = roleMap[page];

      if (allowed && !allowed.includes(role)) {
        link.style.display = "none";
      }
    });

    const feesLink = document.getElementById("feesLink");
    if (feesLink && role !== "admin") {
      feesLink.style.display = "none";
    }

    const settingsLink = document.getElementById("settingsLink");
    if (settingsLink && role !== "admin") {
      settingsLink.style.display = "none";
    }
  }

  async function logout() {
    const db = getClient();
    if (db) {
      await db.auth.signOut();
    }
    window.location.replace("login.html");
  }

  window.authGuard = {
    getCurrentUserAndRole,
    requireRole,
    applyRoleNavigation,
    logout
  };
})();
