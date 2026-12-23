const ORIGIN = "https://ai.royalarm.uk";

chrome.omnibox.setDefaultSuggestion({
  description: "Որոնել RoyalArm Search-ում՝ %s",
});

chrome.omnibox.onInputChanged.addListener(async (text, suggest) => {
  const q = text.trim();
  if (q.length < 2) return;
  try {
    const res = await fetch(`${ORIGIN}/api/search?suggest=1&q=${encodeURIComponent(q)}`);
    if (!res.ok) return;
    const data = await res.json();
    const list = Array.isArray(data.list) ? data.list : [];
    suggest(
      list.slice(0, 6).map((item) => ({
        content: item,
        description: item,
      })),
    );
  } catch {}
});

chrome.omnibox.onInputEntered.addListener((text, disposition) => {
  const url = `${ORIGIN}/?q=${encodeURIComponent(text.trim())}`;
  if (disposition === "currentTab") chrome.tabs.update({ url });
  else chrome.tabs.create({ url });
});
