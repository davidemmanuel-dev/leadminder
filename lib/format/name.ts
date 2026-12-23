/** Titles that aren't a name by themselves: "Alhaji Yusuf Bello" is greeted as "Alhaji Yusuf". */
const TITLES = new Set(["mr", "mrs", "ms", "miss", "dr", "prof", "chief", "alhaji", "alhaja", "hajia", "engr", "barr", "pastor", "rev", "sir", "madam", "mallam"]);

const words = (fullName: string) => fullName.trim().split(/\s+/).filter(Boolean);
const isTitle = (word: string) => TITLES.has(word.toLowerCase().replace(/\.$/, ""));

/** What to call someone in a message or a heading. */
export function firstName(fullName: string) {
  const parts = words(fullName);
  return parts.length > 1 && isTitle(parts[0]) ? `${parts[0]} ${parts[1]}` : (parts[0] ?? "");
}

export function initials(fullName: string) {
  const parts = words(fullName);
  const names = parts.length > 1 ? parts.filter((word) => !isTitle(word)) : parts;
  return names.slice(0, 2).map((word) => Array.from(word)[0].toUpperCase()).join("");
}
