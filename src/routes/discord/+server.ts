import { redirect } from '@sveltejs/kit';
import { getSettings } from '$lib/server/db';
import { BOT_RE, recordView } from '$lib/server/analytics/capture';
import type { RequestHandler } from './$types';

// Short link for the TikTok bio. The invite lives in admin settings so it can
// change without a redeploy. Redirects aren't HTML, so the hook's analytics
// skips them: record the visit here instead.
export const GET: RequestHandler = async (event) => {
	const { discordUrl } = await getSettings();
	if (!discordUrl) redirect(307, '/');

	const ua = event.request.headers.get('user-agent') ?? '';
	if (ua && !BOT_RE.test(ua)) {
		try {
			recordView(event);
		} catch {
			/* analytics must never affect the redirect */
		}
	}

	// 302, not 301: browsers would cache a permanent redirect to an old invite
	redirect(302, discordUrl);
};
