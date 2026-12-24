export const THEME_KEY = "lm-theme";
export const DARK_QUERY = "(prefers-color-scheme: dark)";
export const TEXT_SIZE_KEY = "lm-text-size";
export const TEXT_SIZES = ["small", "normal", "large", "largest"] as const;

/**
 * Runs before the page is painted, so a dark choice never flashes white.
 * "auto" follows the phone; anything else but "dark" is light.
 */
export const themeScript = `try{var t=localStorage.getItem("${THEME_KEY}");if(t==="dark"||(t==="auto"&&matchMedia("${DARK_QUERY}").matches))document.documentElement.dataset.theme="dark";var z=localStorage.getItem("${TEXT_SIZE_KEY}");if(z==="small"||z==="large"||z==="largest")document.documentElement.dataset.textSize=z}catch{}`;
