import { fail } from '@sveltejs/kit';
import { getSettings, updateSettings } from '$lib/server/db';
import { uploadFile, getFileUrl } from '$lib/server/storage';
import { maybeCompress } from '$lib/server/compress';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const settings = await getSettings();
	return {
		slogan: settings.slogan,
		backgroundUrl: settings.backgroundKey ? getFileUrl(settings.backgroundKey) : null,
		backgroundKey: settings.backgroundKey,
		accentColor: settings.accentColor,
		discordUrl: settings.discordUrl
	};
};

// /discord redirects here, so only accept real invite links (no open redirect)
function isDiscordInvite(value: string): boolean {
	try {
		const url = new URL(value);
		if (url.protocol !== 'https:') return false;
		if (url.hostname === 'discord.gg') return url.pathname.length > 1;
		return url.hostname === 'discord.com' && url.pathname.startsWith('/invite/');
	} catch {
		return false;
	}
}

export const actions: Actions = {
	save: async ({ request }) => {
		const formData = await request.formData();
		const slogan = (formData.get('slogan') as string)?.trim();
		const bgFile = formData.get('background') as File | null;
		const removeBackground = formData.get('removeBackground') === 'true';
		const accentColor = (formData.get('accentColor') as string)?.trim() || null;
		const discordUrl = (formData.get('discordUrl') as string)?.trim() || null;

		if (!slogan) return fail(400, { error: 'slogan cannot be empty' });
		if (discordUrl && !isDiscordInvite(discordUrl))
			return fail(400, { error: 'discord link must be a discord.gg or discord.com/invite url' });

		const patch: {
			slogan: string;
			backgroundKey?: string | null;
			accentColor?: string | null;
			discordUrl?: string | null;
		} = {
			slogan,
			discordUrl,
			accentColor: /^#[0-9a-f]{6}$/i.test(accentColor ?? '') ? accentColor : null
		};

		if (removeBackground) {
			patch.backgroundKey = null;
		} else if (bgFile instanceof File && bgFile.size > 0) {
			const raw = Buffer.from(await bgFile.arrayBuffer());
			const { buffer, mimeType, fileName } = await maybeCompress(
				raw,
				bgFile.type || 'application/octet-stream',
				bgFile.name
			);
			const ext = fileName.split('.').pop() ?? 'webp';
			const key = `settings/background-${crypto.randomUUID()}/bg.${ext}`;
			await uploadFile(key, buffer, mimeType);
			patch.backgroundKey = key;
		}

		await updateSettings(patch);
		return { success: true };
	}
};
