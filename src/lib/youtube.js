import { site, manualStats } from "@/content/profile";
import { tag } from "@/lib/rss";

// YouTube's free channel feed lists only the newest 15 uploads.
const FEED_LIMIT = 15;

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

/**
 * Reads the channel feed once an hour (ISR). A new upload and fresh view counts
 * show up without a redeploy. No API key needed.
 */
export async function getVideos() {
  try {
    const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${site.youtubeChannelId}`, {
      next: { revalidate: 3600 },
    });
    if (!res.ok) throw new Error(`YouTube ${res.status}`);
    const xml = await res.text();
    const videos = (xml.match(/<entry>[\s\S]*?<\/entry>/g) || [])
      .map((entry) => {
        const id = tag(entry, "yt:videoId");
        const date = new Date(tag(entry, "published"));
        return {
          id,
          title: tag(entry, "title"),
          url: `https://www.youtube.com/watch?v=${id}`,
          date: isNaN(date) ? null : date.toISOString(),
          views: Number(entry.match(/<media:statistics views="(\d+)"/)?.[1] || 0),
        };
      })
      .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title);
    if (videos[0]) videos[0].thumb = await thumbnail(videos[0].id);
    return {
      live: true,
      videos,
      videoCount: videos.length,
      views: videos.reduce((sum, v) => sum + v.views, 0),
      capped: videos.length >= FEED_LIMIT,
    };
  } catch (err) {
    console.error("YouTube sync failed, using fallback:", err.message);
    return { live: false, videos: [], videoCount: manualStats.fallbackVideos, views: manualStats.fallbackViews, capped: false };
  }
}
