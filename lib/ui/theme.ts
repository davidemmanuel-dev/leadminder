/** Where the theme choice (light or dark; nothing means follow the device) is saved in the browser. */
export const THEME_KEY = "lm-theme";

/**
 * Runs in <head> before the page paints, so the right theme shows from the
 * first frame (no flash of the wrong one). Kept tiny and dependency-free.
 */
export const themeScript = `(function(){try{var t=localStorage.getItem("${THEME_KEY}");var d=t==="dark"||(t!=="light"&&matchMedia("(prefers-color-scheme: dark)").matches);document.documentElement.classList.toggle("dark",d)}catch(e){}})()`;
