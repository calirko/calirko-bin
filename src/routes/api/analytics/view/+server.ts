import { json, type RequestHandler } from "@sveltejs/kit";
import { isHumanBeacon, isTrackablePath, recordPageview } from "$lib/server/analytics/capture";

/** Pageview beacon, sent by the layout once a page has been visible for a moment. */
export const POST: RequestHandler = async (event) => {
  let body: { path?: unknown; referrer?: unknown } = {};
  try {
    body = JSON.parse(await event.request.text());
  } catch {
    /* ignore malformed beacons */
  }

  const path = typeof body.path === "string" ? body.path : null;
  const referrer = typeof body.referrer === "string" ? body.referrer : null;

  if (path && isTrackablePath(path) && isHumanBeacon(event)) {
    try {
      recordPageview(event, path, referrer);
    } catch {
      /* analytics must never affect the site */
    }
  }

  return json({ ok: true });
};
