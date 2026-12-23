import "server-only";
import { isSafeMediaUrl } from "./types";
import type { SourceType } from "../types";

// Check the actual provider response without fetching or persisting video files.
export async function verifyPlayer(url: string, type: SourceType): Promise<boolean> {
  if (!isSafeMediaUrl(url, type)) return false;
  const u = new URL(url);
  const options = { signal: AbortSignal.timeout(7500), redirect: "error", cache: "no-store" } as const;
  try {
    if (["www.youtube-nocookie.com","www.youtube.com"].includes(u.hostname)) {
      const id = u.pathname.split("/")[2];
      const res = await fetch("https://www.youtube.com/oembed?url=" +
        encodeURIComponent("https://www.youtube.com/watch?v=" + id) + "&format=json", options);
      return res.ok && (await res.json()).type === "video";
    }
    const res = await fetch(url, { ...options, method: "HEAD" });
    const content = res.headers.get("content-type") || "";
    if (!res.ok) return false;
    if (type === "hls") return /mpegurl/i.test(content);
    if (type === "mp4") return /^video\/mp4/i.test(content);
    return /text\/html/i.test(content) && !res.headers.has("x-frame-options") &&
      !/frame-ancestors\s+'(?:self|none)'/i.test(res.headers.get("content-security-policy") || "");
  } catch {
    return false;
  }
}
