"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import LogoBack from "@/components/LogoBack";

// The header "Ella 5x5" (every page except the home and archive boards). On the homepage it goes home.
// On every internal page it gets a back arrow to its left, and the arrow and logo are one link home.
export default function Wordmark() {
  const path = usePathname() || "/";
  if (path === "/") {
    return <Link href="/" className="wordmark" aria-label="Ella 5x5 home">Ella 5x5</Link>;
  }
  return (
    <Link href="/" className="wordmark lb-link" aria-label="Ella home">
      <LogoBack />
      Ella 5x5
    </Link>
  );
}
