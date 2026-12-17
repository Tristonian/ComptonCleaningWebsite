'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';

/**
 * Adds one to today's visit count (docs/adr/0014). Stores nothing on the visitor's device and sends one letter:
 * 'a' arrived from outside, 'v' another page of this site. Honours Do Not Track and Global Privacy Control.
 */
export function VisitBeacon() {
  const pathname = usePathname();
  const first = useRef(true);
  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    const nav = navigator as Navigator & { globalPrivacyControl?: boolean };
    if (nav.globalPrivacyControl === true || nav.doNotTrack === '1') return;
    const inside = document.referrer.startsWith(`${location.origin}/`);
    const body = first.current && !inside ? 'a' : 'v';
    first.current = false;
    navigator.sendBeacon?.('/api/visit', body);
  }, [pathname]);
  return null;
}
