"use client"

import { useEffect, useState } from "react"

/**
 * Bottom bar on phones: appears once the hero button has scrolled away, so the
 * download is always one thumb away without covering the first screen.
 */
export function StickyCta({ href, title, button }: { href: string; title: string; button: string }) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const onScroll = () => setOn(window.scrollY > 520)
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])
  return (
    <div className={`pp-sticky ${on ? "is-on" : ""}`} aria-hidden={!on}>
      <span>{title}</span>
      <a href={href} target="_blank" rel="noopener" tabIndex={on ? 0 : -1} data-cta="sticky">
        {button}
      </a>
    </div>
  )
}
