import { NextRequest } from "next/server";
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
  const n = v == null || v === "" ? NaN : Number(v);
  return Number.isFinite(n) ? n : null;
}

export async function GET(req: NextRequest) {
  const p = req.nextUrl.searchParams;
  const h = req.headers;
  let lat = num(p.get("lat")) ?? num(h.get("cf-iplatitude")) ?? num(h.get("x-vercel-ip-latitude"));
  let lon = num(p.get("lon")) ?? num(h.get("cf-iplongitude")) ?? num(h.get("x-vercel-ip-longitude"));
  let city: string | null = null;
  if (p.has("lat")) city = p.get("city");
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
    lat = 40.1792;
    lon = 44.4991;
    city = "Երևան";
  }
  const la = lat.toFixed(2),
    lo = lon.toFixed(2);
  try {
    const d = await cached("wx:" + la + lo, 6e5, () =>
      getJSON<any>(endpoint("sky") + "latitude=" + la + "&longitude=" + lo, { timeout: 4000 }),
    );
    const c = d.current ?? {};
    const scene = sceneOf(c.weather_code ?? 0);
    return Response.json(
      {
        city,
        temp: Math.round(c.temperature_2m),
        feels: Math.round(c.apparent_temperature),
        wind: Math.round(c.wind_speed_10m),
        humidity: c.relative_humidity_2m,
        max: Math.round(d.daily?.temperature_2m_max?.[0]),
        min: Math.round(d.daily?.temperature_2m_min?.[0]),
        day: c.is_day === 1,
        code: c.weather_code,
        scene,
        label: LABEL[scene],
      },
      { headers: { "Cache-Control": "private, max-age=600", "Access-Control-Allow-Origin": "*" } },
    );
  } catch {
    return Response.json({ error: "Weather unavailable" }, { status: 503 });
  }
}
