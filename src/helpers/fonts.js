import {Google_Sans, Isometra, Cookie} from "next/font/google";

export const googleSans = Google_Sans({
  variable: "--font-google-sans",
  subsets: ["latin"],
  adjustFontFallback: false
});

export const isometra = Isometra({
  weight: "400",
  subsets: ["latin"],
  adjustFontFallback: false
});

export const cookie = Cookie({
  weight: "400",
  subsets: ["latin"],
  adjustFontFallback: false
});