import { NextRequest } from "next/server";
import { checkMemoryRateLimit, getClientIp } from "../../../lib/security";
import { cached, endpoint, getJSON } from "../search/sources";

// Maps WMO weather codes to the visual scenes used by the search page.
function sceneOf(code: number) {
  if (code === 0 || code === 1) return "clear";
  if (code === 2) return "partly";
  if (code === 3) return "cloudy";
  if (code === 45 || code === 48) return "fog";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "snow";
  if (code >= 95) return "storm";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "rain";
  return "cloudy";
}

const LABEL: Record<string, string> = {
  clear: "Պարզ",
  partly: "Մասամբ ամպամած",
  cloudy: "Ամպամած",
  fog: "Մառախուղ",
  snow: "Ձյուն",
  storm: "Ամպրոպ",
  rain: "Անձրև",
};

const CITY_HY: Record<string, string> = {
  yerevan: "Երևան",
  gyumri: "Գյումրի",
  vanadzor: "Վանաձոր",
  jermuk: "Ջերմուկ",
  abovyan: "Աբովյան",
  kapan: "Կապան",
  dilijan: "Դիլիջան",
  vagharshapat: "Վաղարշապատ",
  etchmiadzin: "Էջմիածին",
  hrazdan: "Հրազդան",
};

function num(v: string | null | undefined) {
  const n = v?.trim() ? Number(v) : NaN;
  return Number.isFinite(n) ? n : null;
}

type Forecast = {
  elevation: number;
  current: Record<string, number>;
  daily: {
    time: string[];
    weather_code: number[];
    temperature_2m_min: number[];
    temperature_2m_max: number[];
    precipitation_probability_max?: number[];
  };
};

function rounded(n?: number) {
  return typeof n === "number" && Number.isFinite(n) ? Math.round(n) : null;
}

// Keep permission-granted coordinates out of URLs and access logs.
export async function POST(req: NextRequest) {
  if (!checkMemoryRateLimit(`weather:${getClientIp(req)}`, 60, 60).allowed) {
    return Response.json({ error: "Too many weather requests" }, { status: 429 });
  }
  const body = await req.json().catch(() => null);
  if (!Number.isFinite(body?.lat) || !Number.isFinite(body?.lon)) {
    return Response.json({ error: "Invalid coordinates" }, { status: 400 });
  }
  return forecast(req, new URLSearchParams({ lat: String(body.lat), lon: String(body.lon) }));
}

export async function GET(req: NextRequest) {
  if (!checkMemoryRateLimit(`weather:${getClientIp(req)}`, 60, 60).allowed) {
    return Response.json({ error: "Too many weather requests" }, { status: 429 });
  }
  return forecast(req, req.nextUrl.searchParams);
}

async function forecast(req: NextRequest, p: URLSearchParams) {
  const h = req.headers;
  const explicit = p.has("lat") || p.has("lon");
  let lat = explicit ? num(p.get("lat")) : (num(h.get("cf-iplatitude")) ?? num(h.get("x-vercel-ip-latitude")));
  let lon = explicit ? num(p.get("lon")) : (num(h.get("cf-iplongitude")) ?? num(h.get("x-vercel-ip-longitude")));
  let source = explicit ? "coordinates" : "network";
  let city: string | null = null;
  if (explicit) city = p.get("city")?.trim().slice(0, 100) || null;
  else {
    const raw = h.get("cf-ipcity") || h.get("x-vercel-ip-city");
    if (raw) {
      try {
        city = decodeURIComponent(raw);
      } catch {
        city = raw;
      }
    }
  }
  if (city) city = CITY_HY[city.trim().toLowerCase()] ?? city;
  if (lat == null || lon == null || Math.abs(lat) > 90 || Math.abs(lon) > 180) {
    if (explicit) return Response.json({ error: "Invalid coordinates" }, { status: 400 });
    source = "default";
    lat = 40.1792;
    lon = 44.4991;
    city = "Երևան";
  }
  const la = lat.toFixed(3),
    lo = lon.toFixed(3);
  try {
    const d = await cached(`wx2:${la}:${lo}:${Math.floor(Date.now() / 600000)}`, 600000, async () => {
      const url = new URL(endpoint("sky"));
      url.searchParams.set("latitude", la);
      url.searchParams.set("longitude", lo);
      url.searchParams.set("forecast_days", "2");
      url.searchParams.set(
        "daily",
        "temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max",
      );
      const result = await getJSON<Forecast>(url.href, { timeout: 6500 });
      if (
        !Number.isFinite(result.current?.temperature_2m) ||
        !Number.isFinite(result.current.weather_code) ||
        ![0, 1].every(
          (i) =>
            result.daily?.time?.[i] &&
            Number.isFinite(result.daily.weather_code?.[i]) &&
            Number.isFinite(result.daily.temperature_2m_min?.[i]) &&
            Number.isFinite(result.daily.temperature_2m_max?.[i]),
        )
      ) {
        throw new Error("Incomplete weather data");
      }
      return result;
    });
    const c = d.current;
    const scene = sceneOf(c.weather_code);
    const days = d.daily.time.slice(0, 2).map((date, i) => {
      const sky = sceneOf(d.daily.weather_code[i]);
      return {
        date,
        scene: sky,
        label: LABEL[sky],
        min: Math.round(d.daily.temperature_2m_min[i]),
        max: Math.round(d.daily.temperature_2m_max[i]),
        rainChance: rounded(d.daily.precipitation_probability_max?.[i]),
      };
    });
    return Response.json(
      {
        city,
        source,
        days,
        elevation: rounded(d.elevation),
        temp: Math.round(c.temperature_2m),
        feels: rounded(c.apparent_temperature),
        wind: rounded(c.wind_speed_10m),
        humidity: c.relative_humidity_2m,
        max: days[0].max,
        min: days[0].min,
        day: c.is_day === 1,
        code: c.weather_code,
        scene,
        label: LABEL[scene],
      },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  } catch {
    return Response.json({ error: "Weather unavailable" }, { status: 503 });
  }
}
