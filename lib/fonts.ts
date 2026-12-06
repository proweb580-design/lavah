import { Onest, Unbounded } from "next/font/google"

export const onest = Onest({ subsets: ["latin", "latin-ext", "cyrillic"], variable: "--font-onest" })
export const unbounded = Unbounded({
  subsets: ["latin", "latin-ext", "cyrillic"],
  weight: ["600", "700"],
  variable: "--font-unbounded",
})
