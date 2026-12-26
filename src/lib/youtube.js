import { site } from "@/content/profile";
import { savedVideos } from "@/content/videos";
import { tag } from "@/lib/rss";

// How many uploads each source lists.
const FEED_LIMIT = 15;
const PAGE_LIMIT = 30;

// A signal of its own stops React from reusing a failed response on retry.
const options = (headers) => ({ headers, next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });

// One call to YouTube's official Data API. The key goes in a header so it never
// shows up in a URL or a log.
async function api(path, params) {
  const res = await fetch(
    `https://www.googleapis.com/youtube/v3/${path}?${new URLSearchParams(params)}`,
    options({ "X-Goog-Api-Key": process.env.YOUTUBE_API_KEY })
  );
  if (!res.ok) throw new Error(`API ${path} ${res.status}`);
  return res.json();
}

// First choice, when YOUTUBE_API_KEY is set: reliable, with exact totals and the
// subscriber count. Three calls an hour is far inside the free daily quota.
async function readApi() {
  if (!process.env.YOUTUBE_API_KEY) return null;
  const channel = (await api("channels", { part: "statistics,contentDetails", id: site.youtubeChannelId })).items?.[0];
  if (!channel) throw new Error("API found no channel");

  const uploads = await api("playlistItems", {
    part: "snippet,contentDetails",
    playlistId: channel.contentDetails.relatedPlaylists.uploads,
    maxResults: "15",
  });
  const ids = uploads.items.map((item) => item.contentDetails.videoId);
  const details = await api("videos", { part: "statistics", id: ids.join(",") });
  const viewsById = new Map(details.items.map((v) => [v.id, Number(v.statistics.viewCount || 0)]));

  // videos.list leaves out anything that is not public, so those drop out here
  const videos = uploads.items
    .filter((item) => viewsById.has(item.contentDetails.videoId))
    .map((item) => ({
      id: item.contentDetails.videoId,
      title: item.snippet.title,
      date: item.contentDetails.videoPublishedAt || item.snippet.publishedAt,
      views: viewsById.get(item.contentDetails.videoId),
    }))
    .sort((a, b) => b.date.localeCompare(a.date));
  if (!videos.length) throw new Error("API lists no videos");

  const { statistics } = channel;
  const listedViews = videos.reduce((sum, v) => sum + v.views, 0);
  return {
    videos,
    capped: false,
    totals: {
      videoCount: Math.max(Number(statistics.videoCount || 0), videos.length),
      // the channel total can lag behind the videos on a young channel
      views: Math.max(Number(statistics.viewCount || 0), listedViews),
      subscribers: statistics.hiddenSubscriberCount ? 0 : Number(statistics.subscriberCount || 0),
    },
  };
}

// Without a key: the channel's free feed. It has exact dates, but YouTube often
// answers it with a 404 or 503, so it gets a few tries.
async function readFeed() {
  let failure;
  for (let attempt = 0; attempt < 3; attempt++) {
    try {
      const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${site.youtubeChannelId}`, options());
      if (!res.ok) throw new Error(`feed ${res.status}`);
      const entries = (await res.text()).match(/<entry>[\s\S]*?<\/entry>/g);
      if (!entries) throw new Error("feed is empty");
      const videos = entries.map((entry) => ({
        id: tag(entry, "yt:videoId"),
        title: tag(entry, "title"),
        date: tag(entry, "published"),
        views: Number(entry.match(/<media:statistics views="(\d+)"/)?.[1] || 0),
      }));
      return { videos, capped: videos.length >= FEED_LIMIT };
    } catch (err) {
      failure = err;
      await new Promise((resolve) => setTimeout(resolve, 600 * (attempt + 1)));
    }
  }
  throw failure;
}

// "1.2K views" -> 1200, "No views" -> 0
function toCount(text = "") {
  const [, number, unit] = text.replace(/,/g, "").match(/^([\d.]+)\s*([KMB])?/i) || [];
  if (!number) return 0;
  return Math.round(Number(number) * ({ K: 1e3, M: 1e6, B: 1e9 }[unit?.toUpperCase()] || 1));
}

// "18h ago" or "2 months ago" -> an approximate date
function fromAge(text = "") {
  const [, number, unit] = text.match(/(\d+)\s*(mo|min|s|h|d|w|y)/i) || [];
  if (!number) return null;
  const seconds = { s: 1, min: 60, h: 3600, d: 86400, w: 604800, mo: 2592000, y: 31536000 }[unit.toLowerCase()];
  return new Date(Date.now() - number * seconds * 1000).toISOString();
}

function findVideos(node, found = []) {
  if (!node || typeof node !== "object") return found;
  if (node.lockupViewModel?.contentType === "LOCKUP_CONTENT_TYPE_VIDEO") found.push(node.lockupViewModel);
  else Object.values(node).forEach((child) => findVideos(child, found));
  return found;
}

// Second choice: the data inside the channel's public videos page.
async function readPage() {
  const res = await fetch(
    `https://www.youtube.com/channel/${site.youtubeChannelId}/videos?hl=en`,
    options({ "Accept-Language": "en-US", Cookie: "SOCS=CAI" })
  );
  if (!res.ok) throw new Error(`page ${res.status}`);
  const json = (await res.text()).match(/var ytInitialData = (\{[\s\S]*?\});<\/script>/)?.[1];
  if (!json) throw new Error("page has no video data");

  const videos = findVideos(JSON.parse(json)).map((v) => {
    const meta = v.metadata?.lockupMetadataViewModel;
    const parts = (meta?.metadata?.contentMetadataViewModel?.metadataRows || [])
      .flatMap((row) => row.metadataParts || [])
      .map((part) => part.text?.content || "");
    return {
      id: v.contentId,
      title: meta?.title?.content,
      date: fromAge(parts.find((p) => /ago$/.test(p))),
      views: toCount(parts.find((p) => /^[\d.,]+\s*[KMB]?( views?)?$/i.test(p))),
    };
  });
  if (!videos.length) throw new Error("page lists no videos");
  return { videos, capped: videos.length >= PAGE_LIMIT };
}

// The 1280px thumbnail exists only for HD uploads; 480px always does.
async function thumbnail(id) {
  const base = `https://i.ytimg.com/vi/${id}`;
  try {
    const res = await fetch(`${base}/maxresdefault.jpg`, { method: "HEAD", next: { revalidate: 3600 } });
    if (res.ok) return `${base}/maxresdefault.jpg`;
  } catch {
    // fall through to the smaller one
  }
  return `${base}/hqdefault.jpg`;
}

async function readChannel() {
  for (const read of [readApi, readFeed, readPage]) {
    try {
      const result = await read();
      if (result) return { live: true, ...result };
    } catch (err) {
      console.error(`YouTube ${read.name} failed:`, err.message);
    }
  }
  return { live: false, videos: savedVideos, capped: false };
}

/**
 * The channel's uploads, refreshed hourly (ISR). Uses the official API when a
 * key is set, then the feed, the channel page and the saved copy, so the section
 * is never empty.
 */
export async function getVideos() {
  const { live, videos: found, capped, totals } = await readChannel();
  const exactDates = new Map(savedVideos.map((v) => [v.id, v.date]));
  const videos = found
    .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title)
    .map((v) => ({
      ...v,
      date: exactDates.get(v.id) || v.date,
      url: `https://www.youtube.com/watch?v=${v.id}`,
      thumb: `https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`,
    }));
  if (videos[0]) videos[0].thumb = await thumbnail(videos[0].id);
  return {
    live,
    videos,
    videoCount: videos.length,
    views: videos.reduce((sum, v) => sum + v.views, 0),
    subscribers: 0,
    capped,
    ...totals,
  };
}
