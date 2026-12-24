import { Bricolage_Grotesque, Inter, Instrument_Serif } from "next/font/google";

/** Everything you read and tap: lists, buttons, forms, amounts. */
export const inter = Inter({ variable: "--font-inter", subsets: ["latin", "latin-ext"] });

/** Titles inside the app: bold, friendly and a little playful. */
export const bricolage = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin", "latin-ext"] });

/** The front page and the LeadMinder name. It has one weight, so it is never bold. */
export const instrumentSerif = Instrument_Serif({ variable: "--font-serif", weight: "400", subsets: ["latin", "latin-ext"] });

/** All three, for the <html> element. */
export const fontVariables = `${inter.variable} ${bricolage.variable} ${instrumentSerif.variable}`;
