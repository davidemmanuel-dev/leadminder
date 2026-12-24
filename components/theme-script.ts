export const THEME_KEY = "lm-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";

/**
 * Runs before the page is painted, so a dark choice never flashes white.
 * "auto" follows the phone; anything else but "dark" is light.
 */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="auto"&&matchMedia("${DARK_QUERY}").matches))document.documentElement.dataset.theme="dark"}catch{}`;
