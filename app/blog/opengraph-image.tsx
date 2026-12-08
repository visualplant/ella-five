import { card, ogSize } from "@/lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Blog – Ella – AI Talent Tracker";
export default function OG() {
  return card({ eyebrow: "Blog", title: "Thoughts & perspective", titleSize: 100, lines: ["Observations from the trenches to the heights of AI, SI and ASI."] });
}
