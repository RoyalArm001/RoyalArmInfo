import { useEffect, useState } from "react";
import type { Scene } from "./sky";

export const cities = [
  { name: "Երևան", lat: 40.1792, lon: 44.4991 },
  { name: "Գյումրի", lat: 40.7942, lon: 43.8453 },
  { name: "Վանաձոր", lat: 40.8128, lon: 44.4883 },
  { name: "Ջերմուկ", lat: 39.8417, lon: 45.6697 },
];

type City = (typeof cities)[number];
type Conditions = { scene: Scene; label: string };
type Weather = Conditions & {
  city: string | null;
  source: "default" | "network" | "coordinates";
  elevation: number | null;
  temp: number;
  feels: number | null;
  wind: number | null;
  humidity: number | null;
  day: boolean;
  days: (Conditions & {
    date: string;
    min: number;
    max: number;
    rainChance: number | null;
  })[];
};

// The client endpoint accepts only the device's own permission-granted position.
async function placeName(latitude: string, longitude: string, signal: AbortSignal) {
  const params = new URLSearchParams({ latitude, longitude, localityLanguage: "hy" });
  const response = await fetch("https://api.bigdatacloud.net/data/reverse-geocode-client?" + params, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(5000)]),
    referrerPolicy: "no-referrer",
  });
  if (!response.ok) throw new Error("Location name unavailable");
  const place = await response.json();
  return place.locality || place.city || place.principalSubdivision || place.countryName;
}

export function useWeather() {
  // A new selection also allows retrying the same place.
  const [choice, choose] = useState<{ city?: City }>({});
  const [weather, setWeather] = useState<Weather | null>(null);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number;
    let revision = 0;
    setWeather(null);
    setFailed(false);
    setMessage("");

    async function load(
      query: string,
      note = "",
      position?: { lat: number; lon: number; name: Promise<string | null> },
    ) {
      if (signal.aborted) return;
      const version = ++revision;
      window.clearTimeout(timer);
      setMessage(note);
      try {
        const response = await fetch(
          "/api/weather" + query,
          position
            ? {
                signal,
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ lat: position.lat, lon: position.lon }),
              }
            : { signal },
        );
        if (!response.ok) throw new Error();
        const data: Weather = await response.json();
        if (position) {
          data.city = await position.name;
          if (!data.city) note = "Տեղանքը որոշվել է, բայց բնակավայրի անունը հասանելի չէ։";
        }
        if (signal.aborted || version !== revision) return;
        setWeather(data);
        setFailed(false);
        setMessage(
          [
            note,
            data.source === "default"
              ? "Ցուցադրվում է Երևանը՝ որպես սկզբնական քաղաք։"
              : data.source === "network"
                ? "Մոտավոր տեղանք՝ ըստ ցանցի։"
                : "",
          ]
            .filter(Boolean)
            .join(" "),
        );
      } catch {
        if (signal.aborted || version !== revision) return;
        setFailed(true);
        setMessage("Եղանակը չհաջողվեց թարմացնել։ Ընտրեք վայրը կրկին։");
      }
      timer = window.setTimeout(() => load(query, note, position), 10 * 60 * 1000);
    }

    function locate() {
      if (choice.city) {
        const { name, lat, lon } = choice.city;
        void load("?lat=" + lat + "&lon=" + lon + "&city=" + encodeURIComponent(name));
        return;
      }
      if (!navigator.geolocation) {
        void load("", "Տեղորոշումը հասանելի չէ։");
        return;
      }
      setMessage("Տեղորոշման համար թույլատրեք վայրի հասանելիությունը։");
      // A browser can leave its permission prompt unanswered indefinitely.
      timer = window.setTimeout(() => load("", "Սպասում ենք տեղորոշման թույլտվությանը։"), 6000);
      navigator.geolocation.getCurrentPosition(
        ({ coords }) => {
          if (signal.aborted) return;
          const lat = coords.latitude.toFixed(3);
          const lon = coords.longitude.toFixed(3);
          setWeather(null);
          setFailed(false);
          const name = placeName(lat, lon, signal).catch(() => null);
          void load("", "", { lat: Number(lat), lon: Number(lon), name });
        },
        (error) => {
          void load("", error.code === 1 ? "Տեղորոշումն արգելված է։" : "Վայրը որոշել չհաջողվեց։");
        },
        { maximumAge: 300000, timeout: 10000 },
      );
    }

    timer = window.setTimeout(locate, 0);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [choice]);

  return { weather, message, failed, choice, choose };
}
