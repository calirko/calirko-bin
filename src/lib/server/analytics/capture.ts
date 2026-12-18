import { createHmac } from "crypto";
import { env } from "$env/dynamic/private";
import type { RequestEvent } from "@sveltejs/kit";
import { SESSION_COOKIE, verifySessionToken } from "$lib/server/auth";
import { insertPageview, recentlyViewed } from "./db.js";

const SKIP_PREFIXES = ["/admin", "/media", "/_app", "/api"];

export const BOT_RE =
  /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|quora|pinterest|vkshare|whatsapp|telegram|discord|headless|lighthouse|pingdom|uptime|monitor|healthcheck|curl|wget|python|go-http|axios|node-fetch|perplexity|scan|censys|checker|palo ?alto|mozlila|phantom|selenium|puppeteer|playwright/i;

/** Same visitor re-loading the same page within this window counts once. */
const DEDUPE_MS = 30 * 60_000;

/**
 * Gate for browser beacons. Views are reported by the page's own JS after it
 * has been visible for a moment, so scanners and plain HTTP clients never
 * reach this; this check drops the rest (bots with JS, cross-site posts, me).
 */
export function isHumanBeacon(event: RequestEvent): boolean {
  // sendBeacon from our own page is always same-origin in modern browsers
  if (event.request.headers.get("sec-fetch-site") !== "same-origin") return false;
  return isHumanClient(event);
}

/**
 * Gate for pages that can't run the beacon (redirects like /discord): only a
 * real browser opening it as a top-level page sends these fetch-metadata
 * headers; scanners and scripts almost never do.
 */
export function isBrowserNavigation(event: RequestEvent): boolean {
  const h = event.request.headers;
  if (h.get("sec-fetch-mode") !== "navigate") return false;
  if (h.get("sec-fetch-dest") !== "document") return false;
  if (h.get("sec-purpose")?.includes("prefetch") || h.get("purpose") === "prefetch") return false;
  return isHumanClient(event);
}

function isHumanClient(event: RequestEvent): boolean {
  const ua = event.request.headers.get("user-agent") ?? "";
  if (!ua || BOT_RE.test(ua)) return false;
  // don't count the admin's own browsing
  const token = event.cookies.get(SESSION_COOKIE);
  if (token && verifySessionToken(token)) return false;
  return true;
}

export function isTrackablePath(path: string): boolean {
  return (
    path.startsWith("/") &&
    path.length <= 200 &&
    !SKIP_PREFIXES.some((s) => path === s || path.startsWith(s + "/"))
  );
}

/** Day-salted HMAC of the IP — accurate per-day uniques, no raw PII, no cross-day linkage. */
function hashIp(ip: string): string {
  const salt = env.ANALYTICS_SALT ?? env.ADMIN_SECRET ?? "change-me-in-production";
  const day = new Date().toISOString().slice(0, 10);
  return createHmac("sha256", salt).update(ip + day).digest("hex").slice(0, 16);
}

/** Reduce a referrer to its external host; drop internal navigation and junk. */
function cleanReferrer(ref: string | null, selfHost: string): string | null {
  if (!ref) return null;
  try {
    const url = new URL(ref);
    if (url.host === selfHost || url.host === "www." + selfHost) return null;
    return url.host || null;
  } catch {
    return null;
  }
}

export function recordPageview(event: RequestEvent, path: string, referrer: string | null): void {
  const h = event.request.headers;
  const ip = h.get("cf-connecting-ip") ?? event.getClientAddress();
  const visitorHash = hashIp(ip);
  const ts = Date.now();
  if (recentlyViewed(visitorHash, path, ts - DEDUPE_MS)) return;
  insertPageview({
    ts,
    path,
    referrer: cleanReferrer(referrer, event.url.host),
    country: h.get("cf-ipcountry") ?? null,
    ua: h.get("user-agent"),
    visitorHash,
  });
}
