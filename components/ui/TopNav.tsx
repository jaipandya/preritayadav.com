"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useState, useEffect, useRef } from "react";
import { wobblyRect } from "@/lib/variationSeed";
import { sounds } from "@/lib/sounds";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/work", label: "Work" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

const META_LINKS = [
  { href: "/meta/ui-components", label: "UI Components" },
  { href: "/meta/typography", label: "Typography" },
];

export function TopNav() {
  const pathname = usePathname();
  const [metaOpen, setMetaOpen] = useState(false);
  const metaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    sounds.prime("menu");
    sounds.prime("navigate");
  }, []);

  useEffect(() => {
    if (!metaOpen) return;
    function handlePress(e: PointerEvent) {
      if (metaRef.current && !metaRef.current.contains(e.target as Node)) {
        setMetaOpen(false);
      }
    }
    // Not mousedown: Quickdraw cancels touches on the canvas, so browsers send no mouse events for them.
    document.addEventListener("pointerdown", handlePress);
    return () => document.removeEventListener("pointerdown", handlePress);
  }, [metaOpen]);

  function isActive(href: string) {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  }

  function playNavigateKeySound(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "Enter") sounds.play("navigate");
  }

  function playMenuKeySound(e: React.KeyboardEvent<HTMLElement>) {
    if (e.key === "Enter" || e.key === " ") sounds.play("menu");
  }

  function playNavigatePointerSound(e: React.PointerEvent<HTMLElement>) {
    if (e.button === 0) sounds.play("navigate");
  }

  function playMenuPointerSound(e: React.PointerEvent<HTMLElement>) {
    if (e.button === 0) sounds.play("menu");
  }

  const linkStyle = (active: boolean): React.CSSProperties => ({
    fontFamily: "'Loranthus', sans-serif",
    fontSize: 13,
    color: "#1a1a1a",
    textDecoration: "none",
    opacity: active ? 1 : 0.6,
    borderBottom: active ? "1px solid #1a1a1a" : "1px solid transparent",
    paddingBottom: 2,
    transition: "opacity 0.15s",
  });

  const dropdownPath = wobblyRect("meta-dropdown", 130, META_LINKS.length * 32 + 8, 2);

  return (
    <nav
      style={{
        height: 32,
        borderBottom: "1px solid #e0e0e0",
        padding: "0 16px",
        display: "flex",
        alignItems: "center",
        gap: 16,
        pointerEvents: "auto",
        flexShrink: 0,
        background: "#fff",
      }}
    >
      {NAV_LINKS.map((link) => {
        const active = isActive(link.href);
        return (
          <Link
            key={link.label}
            href={link.href}
            style={linkStyle(active)}
            onClick={() => {
              setMetaOpen(false);
            }}
            onPointerDown={playNavigatePointerSound}
            onKeyDown={playNavigateKeySound}
            onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; }}
            onMouseLeave={(e) => { e.currentTarget.style.opacity = active ? "1" : "0.6"; }}
          >
            {link.label}
          </Link>
        );
      })}

      {/* Meta dropdown */}
      <div ref={metaRef} style={{ position: "relative" }}>
        <button
          onClick={() => setMetaOpen((v) => !v)}
          onPointerDown={(e) => {
            if (!metaOpen) playMenuPointerSound(e);
          }}
          onKeyDown={(e) => {
            if (!metaOpen) playMenuKeySound(e);
          }}
          style={{
            ...linkStyle(META_LINKS.some((l) => isActive(l.href))),
            background: "none",
            border: "none",
            cursor: "pointer",
            padding: 0,
            display: "flex",
            alignItems: "center",
            gap: 3,
          }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; }}
          onMouseLeave={(e) => {
            const active = META_LINKS.some((l) => isActive(l.href));
            e.currentTarget.style.opacity = active ? "1" : "0.6";
          }}
        >
          Meta
          <svg width={8} height={6} viewBox="0 0 8 6" style={{ marginTop: 1 }}>
            <path d="M0 0 L4 5 L8 0" fill="none" stroke="#1a1a1a" strokeWidth={1.2} />
          </svg>
        </button>

        {metaOpen && (
          <div
            style={{
              position: "absolute",
              top: "calc(100% + 6px)",
              left: -8,
              width: 130,
              zIndex: 1000,
            }}
          >
            <svg
              width={130}
              height={META_LINKS.length * 32 + 8}
              style={{ position: "absolute", top: 0, left: 0 }}
            >
              <path d={dropdownPath} fill="#fff" stroke="#1a1a1a" strokeWidth={1.2} />
            </svg>
            <div style={{ position: "relative", padding: "4px 0" }}>
              {META_LINKS.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  style={{
                    display: "block",
                    padding: "6px 12px",
                    fontFamily: "'Loranthus', sans-serif",
                    fontSize: 13,
                    color: "#1a1a1a",
                    textDecoration: "none",
                    opacity: isActive(link.href) ? 1 : 0.6,
                    transition: "opacity 0.15s",
                  }}
                  onClick={() => {
                    setMetaOpen(false);
                  }}
                  onPointerDown={playMenuPointerSound}
                  onKeyDown={playMenuKeySound}
                  onMouseEnter={(e) => { e.currentTarget.style.opacity = "1"; }}
                  onMouseLeave={(e) => { e.currentTarget.style.opacity = isActive(link.href) ? "1" : "0.6"; }}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
    </nav>
  );
}
