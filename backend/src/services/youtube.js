const YOUTUBE_SEARCH_URL = 'https://www.googleapis.com/youtube/v3/search';

// Searches YouTube for educational videos matching a subtopic and returns
// candidate results — callers decide what to persist as pending resources.
async function searchEducationalVideos(query, maxResults = 3) {
  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) throw new Error('YOUTUBE_API_KEY is not configured on the server');

  const params = new URLSearchParams({
    part: 'snippet',
    q: query,
    type: 'video',
    maxResults: String(maxResults),
    relevanceLanguage: 'en',
    safeSearch: 'strict',
    videoEmbeddable: 'true',
    key: apiKey,
  });

  const res = await fetch(`${YOUTUBE_SEARCH_URL}?${params.toString()}`);
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error?.message || `YouTube API error (${res.status})`);
  }

  return (data.items || []).map((item) => ({
    videoId: item.id.videoId,
    title: item.snippet.title,
    channelTitle: item.snippet.channelTitle,
    thumbnail: item.snippet.thumbnails?.medium?.url,
    url: `https://www.youtube.com/watch?v=${item.id.videoId}`,
  }));
}

module.exports = { searchEducationalVideos };
