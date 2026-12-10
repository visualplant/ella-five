import { card, ogSize } from "@/lib/og";
export const size = ogSize;
export const contentType = "image/png";
export const alt = "Blog – Ella – AI Talent Tracker";
export default function OG() {
  return card({ eyebrow: "Blog", title: "Thoughts & perspective", titleSize: 100, lines: ["Observations from ground control to the frontiers of superintelligence."] });
}
