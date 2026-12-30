// auth-guard.js
import { supabase } from "./supabase-config.js";

export async function getCurrentUserAndRole() {
  const { data: { session }, error: sessionError } = await supabase.auth.getSession();

  if (sessionError || !session) {
    window.location.href = "login.html";
    return null;
  }

  const { data: roleRow, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", session.user.id)
    .single();

  if (roleError || !roleRow) {
    console.error("Role lookup failed:", roleError);
    await supabase.auth.signOut();
    window.location.href = "login.html";
    return null;
  }

  return { user: session.user, role: roleRow.role };
}

export async function requireRole(allowedRoles = []) {
  const auth = await getCurrentUserAndRole();
  if (!auth) return null;

  if (allowedRoles.length > 0 && !allowedRoles.includes(auth.role)) {
    alert("You do not have permission to access this page.");
    window.location.href = "dashboard.html";
    return null;
  }

  return auth;
}

export function applyRoleNavigation(role) {
  const roleMap = {
    students: ["admin", "teacher"],
    teachers: ["admin"],
    classes: ["admin", "teacher"],
    subjects: ["admin", "teacher"],
    attendance: ["admin", "teacher"],
    exams: ["admin", "teacher"],
    results: ["admin", "teacher", "student", "parent"],
    fees: ["admin"],
    reports: ["admin", "teacher"],
  };

  document.querySelectorAll('a[href$=".html"]').forEach((link) => {
    const href = link.getAttribute("href");
    const page = href.replace(".html", "").split("/").pop();
    const allowed = roleMap[page];

    if (allowed && !allowed.includes(role)) {
      link.style.display = "none";
    }
  });
}

export async function logout() {
  await supabase.auth.signOut();
  window.location.href = "login.html";
}
