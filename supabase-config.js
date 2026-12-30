// supabase-config.js
"use strict";

(function () {
  const SUPABASE_URL = "https://aqrdzpvxfkatqwbfnbor.supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_5tdz7OcEe_XXKa-yhSe3zw_v7FDw0ON";

  if (
    !window.supabase ||
    typeof window.supabase.createClient !== "function"
  ) {
    console.error(
      "Supabase SDK is not loaded. Include the Supabase CDN script before supabase-config.js."
    );
    window.supabaseClient = null;
    return;
  }

  window.supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_ANON_KEY
  );
})();
