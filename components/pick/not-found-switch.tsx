"use client"

// A not-found file gets no params, so the edition is read from the address.
// The server renders the 404 of every edition (nav, text and footer) and this
// picks the one that matches the URL.

import { usePathname } from "next/navigation"
import { isLoc, type Loc } from "@/lib/pick/site"

export function NotFoundSwitch({ pages }: { pages: Record<Loc, React.ReactNode> }) {
  // Public URLs carry the edition as their first segment (none = US); the internal tree is /pick/<loc>/….
  const parts = (usePathname() ?? "/").split("/").filter(Boolean)
  const first = parts[0] === "pick" ? parts[1] : parts[0]
  const loc: Loc = first && isLoc(first) ? first : "us"
  return <>{pages[loc]}</>
}
