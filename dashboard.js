"use strict";

/* =========================================================
   SCHOOL INFORMATION SYSTEM
   DASHBOARD
   SUPABASE + RLS + REALTIME
========================================================= */

let db = null;
let realtimeChannel = null;
let statisticsTimer = null;

const STAT_CONFIG = [
    { id: "studentCount", table: "students", roles: ["admin", "teacher"] },
    { id: "teacherCount", table: "teachers", roles: ["admin"] },
    { id: "classCount", table: "classes", roles: ["admin", "teacher"] },
    { id: "subjectCount", table: "subjects", roles: ["admin", "teacher"] },
    { id: "feeCount", table: "fees", roles: ["admin"] },
    { id: "resultCount", table: "results", roles: ["admin", "teacher"] }
];

const REALTIME_TABLES = {
    admin: ["students", "teachers", "classes", "subjects", "fees", "results", "exams", "marks"],
    teacher: ["students", "classes", "subjects", "results", "exams", "marks"],
    student: [],
    parent: []
};


/* =========================================================
   HELPERS
========================================================= */

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}


function showDashboardMessage(message, type = "error") {
    const box = document.getElementById("dashboardMessage");
    if (!box) return;

    box.textContent = message;
    box.style.display = "block";

    if (type === "error") {
        box.style.background = "#fef2f2";
        box.style.borderColor = "#fecaca";
        box.style.color = "#b91c1c";
    } else {
        box.style.background = "#eff6ff";
        box.style.borderColor = "#bfdbfe";
        box.style.color = "#1d4ed8";
    }
}


function hideDashboardMessage() {
    const box = document.getElementById("dashboardMessage");
    if (!box) return;

    box.textContent = "";
    box.style.display = "none";
}


function setRealtimeStatus(online, message) {
    const status = document.getElementById("realtimeStatus");
    if (!status) return;

    if (online) {
        status.classList.remove("offline");
        status.textContent = "🟢 " + (message || "Live database updates enabled");
    } else {
        status.classList.add("offline");
        status.textContent = "🟠 " + (message || "Live updates unavailable.");
    }
}


function setUserBadge(auth) {
    const badge = document.getElementById("userBadge");
    if (!badge) return;

    const email = (auth.user && auth.user.email) || "User";
    badge.textContent = email + " • " + String(auth.role).toUpperCase();
}


/* =========================================================
   COUNT DATABASE TABLE
========================================================= */

async function countTable(tableName) {
    if (!db) {
        throw new Error("Database connection is not ready.");
    }

    const result = await db
        .from(tableName)
        .select("*", { count: "exact", head: true });

    if (result.error) {
        throw new Error(tableName + ": " + result.error.message);
    }

    return Number(result.count || 0);
}


/* =========================================================
   LOAD STATISTICS (ROLE-AWARE)
========================================================= */

async function loadStatistics() {
    const role = window.currentRole || "";
    const visible = STAT_CONFIG.filter(item => item.roles.includes(role));

    STAT_CONFIG.forEach(function (item) {
        const el = document.getElementById(item.id);
        const card = el ? el.closest(".stat-card") : null;

        if (card) {
            card.style.display = visible.some(v => v.id === item.id) ? "" : "none";
        }
    });

    const statsSection = document.querySelector(".stats");

    if (visible.length === 0) {
        if (statsSection) statsSection.style.display = "none";

        showDashboardMessage(
            "No dashboard statistics are available for your role yet.",
            "info"
        );
        return;
    }

    if (statsSection) statsSection.style.display = "";

    visible.forEach(item => setText(item.id, "…"));

    const results = await Promise.all(
        visible.map(async function (item) {
            try {
                const count = await countTable(item.table);
                return { ok: true, count: count };
            } catch (error) {
                console.error("STAT ERROR:", item.table, error);
                return { ok: false, count: null };
            }
        })
    );

    results.forEach(function (result, index) {
        const item = visible[index];
        setText(item.id, result.ok ? result.count : "—");
    });

    if (results.some(r => !r.ok)) {
        showDashboardMessage("Some statistics could not be loaded.", "info");
    } else {
        hideDashboardMessage();
    }
}


function scheduleStatisticsRefresh() {
    clearTimeout(statisticsTimer);
    statisticsTimer = setTimeout(loadStatistics, 300);
}


/* =========================================================
   REALTIME
========================================================= */

function startRealtime() {
    if (!db) return;

    if (realtimeChannel) {
        try {
            db.removeChannel(realtimeChannel);
        } catch (error) {
            console.warn("Unable to remove old realtime channel:", error);
        }
        realtimeChannel = null;
    }

    const role = window.currentRole || "";
    const tables = REALTIME_TABLES[role] || [];

    if (tables.length === 0) {
        setRealtimeStatus(false, "Live updates are not enabled for your role");
        return;
    }

    let channel = db.channel("school-dashboard-realtime");

    tables.forEach(function (table) {
        channel = channel.on(
            "postgres_changes",
            { event: "*", schema: "public", table: table },
            function (payload) {
                console.log(table + " changed:", payload);
                scheduleStatisticsRefresh();
            }
        );
    });

    realtimeChannel = channel.subscribe(function (status) {
        console.log("Realtime status:", status);

        if (status === "SUBSCRIBED") {
            setRealtimeStatus(true, "Live database updates enabled");
        } else if (status === "CHANNEL_ERROR") {
            setRealtimeStatus(false, "Realtime connection error");
        } else if (status === "TIMED_OUT") {
            setRealtimeStatus(false, "Realtime connection timed out");
        } else if (status === "CLOSED") {
            setRealtimeStatus(false, "Realtime connection closed");
        }
    });
}


/* =========================================================
   LOGOUT
========================================================= */

async function logoutUser() {
    const button = document.getElementById("logoutButton");

    if (button) {
        button.disabled = true;
        button.textContent = "Logging out...";
    }

    try {
        if (!db) {
            window.location.replace("login.html");
            return;
        }

        const { error } = await db.auth.signOut();
        if (error) throw error;

        window.location.replace("login.html");

    } catch (error) {
        console.error("LOGOUT ERROR:", error);

        if (button) {
            button.disabled = false;
            button.textContent = "Logout";
        }

        showDashboardMessage("Unable to logout: " + error.message, "error");
    }
}


/* =========================================================
   AUTH STATE LISTENER
========================================================= */

function startAuthListener() {
    if (!db) return;

    db.auth.onAuthStateChange(function (event) {
        console.log("AUTH EVENT:", event);

        if (event === "SIGNED_OUT") {
            window.location.replace("login.html");
        }
    });
}


/* =========================================================
   START DASHBOARD
========================================================= */

async function startDashboard() {
    try {
        db = window.supabaseClient;

        if (!db) {
            throw new Error(
                "Supabase client failed to load. Check supabase-config.js."
            );
        }

        if (!window.authGuard) {
            throw new Error(
                "auth-guard.js failed to load."
            );
        }

        const auth = await window.authGuard.requireRole([
            "admin",
            "teacher",
            "student",
            "parent"
        ]);

        if (!auth) return;

        window.currentUser = auth.user;
        window.currentRole = auth.role;

        setUserBadge(auth);
        window.authGuard.applyRoleNavigation(auth.role);

        await loadStatistics();

        startAuthListener();
        startRealtime();

    } catch (error) {
        console.error("DASHBOARD START ERROR:", error);

        showDashboardMessage(
            error.message || "Unable to start dashboard.",
            "error"
        );
    }
}


/* =========================================================
   PAGE START
========================================================= */

document.addEventListener("DOMContentLoaded", function () {
    const logoutButton = document.getElementById("logoutButton");

    if (logoutButton) {
        logoutButton.addEventListener("click", logoutUser);
    }

    startDashboard();
});
