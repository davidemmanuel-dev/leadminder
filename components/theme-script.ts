export const THEME_KEY = "lm-theme";

/** Runs before the page is painted, so a dark choice never flashes white. */
export const themeScript = `try{if(localStorage.getItem("${THEME_KEY}")==="dark")document.documentElement.dataset.theme="dark"}catch{}`;
