'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';

type Channel = 'ops' | 'dev' | 'mixed';

function pickChannel(pathname: string): Channel {
  const p = (pathname || '').toLowerCase();
  if (p.includes('projects') || p.includes('dev') || p.includes('code'))
    return 'dev';
  if (p.includes('experience') || p.includes('about') || p.includes('contact'))
    return 'ops';
  return 'mixed';
}

function nowStamp() {
  const d = new Date();
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  return `${hh}:${mm}:${ss}`;
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(!!mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);
  return reduced;
}

/** ------------------ LOG LIBRARIES ------------------ **/

const OPS_BASE = [
  '[OK] m365: service health nominal',
  '[OK] entra: token issuance stable',
  '[OK] exchange: mailflow normal',
  '[OK] backup: last run completed',
  '[OK] hyper-v: replication healthy',
  '[INFO] vpn: active sessions steady',
  '[OK] rds: fslogix profiles mounted',
  '[INFO] firewall: policy synced',
  '[OK] monitoring: alerts quiet',
  '[INFO] storage: iops within baseline',
  '[OK] smtp: connector healthy',
  '[INFO] dns: resolution latency low',
];

const OPS_FLAVOR = [
  '[WARN] backup: retry scheduled',
  '[WARN] hyper-v: checkpoint age exceeds target',
  '[ERROR] exchange: outbound queue delay (auto-recovered)',
  '[FAILED] backup: verification mismatch (quarantined)',
];

const DEV_BASE = [
  '[INFO] nextjs: route cache hit',
  '[OK] build: compiled successfully',
  '[INFO] react: hydration complete',
  '[INFO] node: event loop stable',
  '[INFO] ts: typecheck passed',
  '[OK] lint: no warnings',
  '[OK] ci: tests passed',
  '[INFO] bundle: chunk split applied',
  '[INFO] perf: LCP within target',
  '[OK] deploy: edge updated',
];

const DEV_FLAVOR = [
  '[WARN] api: 429 rate limit (retry ok)',
  '[ERROR] prisma: transaction aborted (retry succeeded)',
  '[FAILED] deploy: rollback initiated (previous stable restored)',
  '[ERROR] build: chunk size threshold exceeded (auto-split)',
];

const HTTP_COMMON = [
  '[INFO] api: 200 GET /health',
  '[INFO] api: 200 GET /api/projects',
  '[INFO] api: 200 GET /api/me',
  '[WARN] api: 401 GET /api/me (unauthorized)',
  '[WARN] api: 403 POST /api/admin (forbidden)',
  '[WARN] api: 404 GET /api/notes/123 (not found)',
  '[WARN] api: 429 GET /api/search (rate limited)',
  '[ERROR] api: 500 POST /api/notes (internal error)',
  '[ERROR] api: 502 GET /api (bad gateway)',
  '[ERROR] api: 503 GET /api (service unavailable)',
  '[ERROR] api: 504 GET /api (gateway timeout)',
];

const NGINX_STYLE = [
  '[INFO] nginx: 200 GET / (cache HIT)',
  '[WARN] nginx: 404 GET /favicon.ico',
  '[WARN] nginx: 401 GET /api/auth/session',
  '[ERROR] nginx: 502 upstream prematurely closed connection',
  '[ERROR] nginx: 504 upstream timed out',
];

const NEXT_STYLE = [
  '[INFO] nextjs: GET / (RSC) 200',
  '[INFO] nextjs: GET /projects 200 (cache HIT)',
  '[WARN] nextjs: GET /api/auth/session 401',
  '[WARN] nextjs: GET /_next/image 404',
  '[ERROR] nextjs: POST /api/upload 500',
];

function getBuckets(channel: Channel) {
  if (channel === 'ops') {
    return {
      base: [...OPS_BASE, ...HTTP_COMMON],
      flavor: [...OPS_FLAVOR, ...NGINX_STYLE],
    };
  }
  if (channel === 'dev') {
    return {
      base: [...DEV_BASE, ...HTTP_COMMON],
      flavor: [...DEV_FLAVOR, ...NEXT_STYLE, ...NGINX_STYLE],
    };
  }
  return {
    base: [...OPS_BASE, ...DEV_BASE, ...HTTP_COMMON],
    flavor: [...OPS_FLAVOR, ...DEV_FLAVOR, ...NEXT_STYLE, ...NGINX_STYLE],
  };
}

function formatLikeRealLog(message: string) {
  const ip = `192.168.1.${10 + Math.floor(Math.random() * 200)}`;
  const ms = 8 + Math.floor(Math.random() * 220);
  const rid = Math.random().toString(16).slice(2, 10);

  const styles = [
    () => `${nowStamp()} ${message} · ${ms}ms`,
    () => `${nowStamp()} [rid=${rid}] ${message} · ${ms}ms`,
    () => `${nowStamp()} ${ip} ${message} · ${ms}ms`,
  ];
  return styles[Math.floor(Math.random() * styles.length)]();
}

/**
 * Tipično:
 * 70% OK/INFO
 * 20% WARN
 * 10% ERROR/FAILED
 */
function weightedPick(base: string[], flavor: string[]) {
  const all = [...base, ...flavor];
  const okInfo = all.filter((x) => x.includes('[OK]') || x.includes('[INFO]'));
  const warns = all.filter((x) => x.includes('[WARN]'));
  const bad = all.filter(
    (x) => x.includes('[ERROR]') || x.includes('[FAILED]')
  );

  const r = Math.random();
  let picked: string;

  if (r < 0.7 && okInfo.length)
    picked = okInfo[Math.floor(Math.random() * okInfo.length)];
  else if (r < 0.9 && warns.length)
    picked = warns[Math.floor(Math.random() * warns.length)];
  else if (bad.length) picked = bad[Math.floor(Math.random() * bad.length)];
  else picked = all[Math.floor(Math.random() * all.length)];

  return formatLikeRealLog(picked);
}

/** ------------------ COMPONENT ------------------ **/

type Row = { id: number; text: string };

// Matches `leading-6` (24px) plus a little slack for font rendering.
const LINE_PX = 28;

// Columns must match the Tailwind classes below: columns-1 sm:columns-2 lg:columns-3
function columnsFor(width: number) {
  if (width >= 1024) return 3;
  if (width >= 640) return 2;
  return 1;
}

/**
 * Console-log wallpaper. It is fixed to the viewport, so it only needs enough
 * lines to fill one screen (about 30–100) instead of the whole page.
 */
export default function OpsBackground() {
  const pathname = usePathname() || '';
  const channel = pickChannel(pathname);
  const reducedMotion = usePrefersReducedMotion();
  const { base, flavor } = useMemo(() => getBuckets(channel), [channel]);

  const [linesNeeded, setLinesNeeded] = useState(0);
  const [rows, setRows] = useState<Row[]>([]);
  const nextId = useRef(0);

  // Size the wallpaper to the viewport.
  useEffect(() => {
    const recalc = () => {
      const perCol = Math.ceil(window.innerHeight / LINE_PX) + 2;
      setLinesNeeded(perCol * columnsFor(window.innerWidth));
    };
    recalc();
    window.addEventListener('resize', recalc);
    return () => window.removeEventListener('resize', recalc);
  }, []);

  // Fill (or trim) to the needed number of lines.
  useEffect(() => {
    setRows((prev) => {
      if (prev.length >= linesNeeded) return prev.slice(0, linesNeeded);
      const next = prev.slice();
      while (next.length < linesNeeded) {
        next.push({ id: nextId.current++, text: weightedPick(base, flavor) });
      }
      return next;
    });
  }, [linesNeeded, base, flavor]);

  // Slow tick: rotate one line to keep it alive. Paused in background tabs.
  useEffect(() => {
    if (reducedMotion) return;

    const timer = window.setInterval(() => {
      if (document.hidden) return;
      setRows((prev) => {
        if (!prev.length) return prev;
        const next = prev.slice(1);
        next.push({ id: nextId.current++, text: weightedPick(base, flavor) });
        return next;
      });
    }, 1200);

    return () => window.clearInterval(timer);
  }, [base, flavor, reducedMotion]);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[-10] overflow-hidden"
    >
      {/* subtle glow */}
      <div className="absolute -top-40 left-1/3 h-96 w-96 -translate-x-1/2 rounded-full bg-fg/10 blur-3xl" />
      <div className="absolute -bottom-48 left-2/3 h-96 w-96 -translate-x-1/2 rounded-full bg-fg/10 blur-3xl" />

      {/* console wallpaper: fainter in light mode and on small screens */}
      <div className="absolute inset-0 p-6 opacity-[0.07] sm:p-10 sm:opacity-[0.1] dark:opacity-[0.12] sm:dark:opacity-[0.16]">
        <div className="columns-1 [column-gap:18px] sm:columns-2 lg:columns-3">
          {rows.map((row) => (
            <div
              key={row.id}
              className="break-inside-avoid truncate font-mono text-[11px] leading-6 text-fg/90"
            >
              {row.text}
            </div>
          ))}
        </div>
      </div>

      {/* Dark-only overlays: on the light theme they turned the page grey. */}
      <div className="absolute inset-0 hidden bg-[linear-gradient(to_bottom,rgba(0,0,0,0.26)_0%,rgba(0,0,0,0.16)_25%,transparent_60%)] dark:block" />
      <div className="absolute inset-0 hidden bg-[radial-gradient(ellipse_at_center,transparent_0%,rgba(0,0,0,0.10)_78%,rgba(0,0,0,0.22)_100%)] dark:block" />
    </div>
  );
}
