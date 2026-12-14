import { Caveat, Inter, Lora, Nunito } from "next/font/google";

// Fonts for the registered themes. Nunito (theme B only) is not preloaded; the browser fetches it only if used.
const lora = Lora({ subsets: ["latin"], variable: "--font-lora", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const caveat = Caveat({ subsets: ["latin"], variable: "--font-caveat", display: "swap" });
const nunito = Nunito({ subsets: ["latin"], variable: "--font-nunito", display: "swap", preload: false });

export const fontVariableClasses = `${lora.variable} ${inter.variable} ${caveat.variable} ${nunito.variable}`;
