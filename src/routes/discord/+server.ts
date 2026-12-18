import { redirect } from '@sveltejs/kit';
import { getSettings } from '$lib/server/db';
import { isBrowserNavigation, recordPageview } from '$lib/server/analytics/capture';
import type { RequestHandler } from './$types';

// Short link for the TikTok bio. The invite lives in admin settings so it can
// change without a redeploy. A redirect never runs the page's view beacon, so
// the visit is recorded here, for real browser navigations only.
export const GET: RequestHandler = async (event) => {
	const { discordUrl } = await getSettings();
	if (!discordUrl) redirect(307, '/');

	if (isBrowserNavigation(event)) {
		try {
			recordPageview(event, '/discord', event.request.headers.get('referer'));
		} catch {
			/* analytics must never affect the redirect */
		}
	}

	// 302, not 301: browsers would cache a permanent redirect to an old invite
	redirect(302, discordUrl);
};
