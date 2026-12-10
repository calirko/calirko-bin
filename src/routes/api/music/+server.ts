import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import type { MusicSearchResult } from '$lib/types';

const ITUNES_SEARCH = 'https://itunes.apple.com/search';

type ItunesItem = {
	trackId?: number;
	collectionId: number;
	artistName: string;
	collectionName?: string;
	trackName?: string;
	artworkUrl100?: string;
};

export const GET: RequestHandler = async ({ url }) => {
	const term = url.searchParams.get('q')?.trim();
	if (!term) return json({ results: [] });

	const isTrack = url.searchParams.get('type') === 'track';
	const params = new URLSearchParams({
		term,
		media: 'music',
		entity: isTrack ? 'song' : 'album',
		limit: '8'
	});

	const res = await fetch(`${ITUNES_SEARCH}?${params}`);
	// iTunes rate limits at roughly 20 requests per minute
	if (!res.ok) return json({ error: `iTunes search failed (${res.status})` }, { status: 502 });

	const data: { results: ItunesItem[] } = await res.json();
	const results: MusicSearchResult[] = data.results.map((item) => ({
		id: String((isTrack ? item.trackId : undefined) ?? item.collectionId),
		artist: item.artistName,
		album: item.collectionName ?? '',
		title: (isTrack ? item.trackName : item.collectionName) ?? '',
		cover: item.artworkUrl100?.replace('100x100bb', '600x600bb') ?? ''
	}));

	return json({ results });
};
