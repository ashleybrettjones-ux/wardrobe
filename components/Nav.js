"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
const TABS = [
  ["/", "Today"],
  ["/wardrobe", "Wardrobe"],
  ["/looks", "Looks"],
  ["/shop", "Shop"],
  ["/settings", "You"],
];
export default function Nav() {
  const p = usePathname();
  if (p.startsWith("/login")) return null;
  return (
    <nav className="tabs">
      {TABS.map(([href, label]) => (
        <Link key={href} href={href} className={p === href ? "on" : ""}>{label}</Link>
      ))}
    </nav>
  );
}
