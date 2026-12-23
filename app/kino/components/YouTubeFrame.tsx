"use client";

import Script from "next/script";
import { useEffect, useRef, useState } from "react";

type Player = {
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  destroy(): void;
};
type API = { Player: new (frame: HTMLIFrameElement, options: {
  events: { onError(): void; onStateChange(event: {data: number}): void }
}) => Player };

export default function YouTubeFrame({url, title, start, onProgress, onError}: {
  url: string; title: string; start: number;
  onProgress?: (sec: number, dur: number) => void;
  onError: () => void;
}) {
  const frame = useRef<HTMLIFrameElement>(null);
  const callbacks = useRef({onProgress, onError});
  useEffect(() => { callbacks.current = {onProgress, onError}; });
  const [src, setSrc] = useState("");
  useEffect(() => {
    const playerUrl = new URL(url);
    playerUrl.searchParams.set("origin", location.origin);
    playerUrl.searchParams.set("enablejsapi", "1");
    playerUrl.searchParams.set("playsinline", "1");
    if (start > 5) playerUrl.searchParams.set("start", String(Math.floor(start)));
    setSrc(playerUrl.href);
  }, [url, start]);

  useEffect(() => {
    if (!src) return;
    let player: Player | undefined;
    let attempts = 0;
    const send = () => {
      if (player?.getDuration?.() && player.getCurrentTime() > 0) {
        callbacks.current.onProgress?.(player.getCurrentTime(), player.getDuration());
      }
    };
    const ready = window.setInterval(() => {
      const api = (window as Window & {YT?: API}).YT;
      if (++attempts > 100) window.clearInterval(ready);
      if (!api?.Player || !frame.current) return;
      window.clearInterval(ready);
      player = new api.Player(frame.current, {events: {
        onError: () => callbacks.current.onError(),
        onStateChange: ({data}) => { if (data === 2 || data === 0) send(); },
      }});
    }, 150);
    const tick = window.setInterval(() => { if (player?.getPlayerState?.() === 1) send(); }, 5000);
    return () => {
      window.clearInterval(ready);
      window.clearInterval(tick);
      player?.destroy();
    };
  }, [src]);
  return <>
    <Script src="https://www.youtube.com/iframe_api" strategy="afterInteractive" />
    {src && <iframe ref={frame} title={title} src={src} allowFullScreen
      allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
      referrerPolicy="strict-origin-when-cross-origin"
      sandbox="allow-scripts allow-same-origin allow-presentation" />}
  </>;
}
