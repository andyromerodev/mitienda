/** Plain module (no "use client"): the server layout needs these values. */

export const STOREFRONT_ID = "vitrina";
export const STORAGE_KEY = "mitienda-tema-tienda";

/** Runs before paint so a saved dark preference does not flash light. */
export const THEME_SCRIPT = `(function(){try{var e=document.getElementById("${STOREFRONT_ID}");if(!e)return;var t=localStorage.getItem("${STORAGE_KEY}");if(t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches))e.classList.add("dark")}catch(_){}})()`;
