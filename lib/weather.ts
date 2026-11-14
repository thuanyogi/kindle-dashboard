export interface WeatherData {
  temp: number;
  tmin: number;
  tmax: number;
  desc: string;
  rain: number;
  aqi?: number;
  aqiText?: string;
}

const WMO_CODES: Record<number, string> = {
  0: "Trời quang",
  1: "Chủ yếu nắng",
  2: "Mây rải rác",
  3: "Nhiều mây",
  45: "Sương mù",
  48: "Sương mù giá",
  51: "Mưa phùn nhẹ",
  53: "Mưa phùn",
  55: "Mưa phùn đậm",
  61: "Mưa nhẹ",
  63: "Mưa rào",
  65: "Mưa to",
  80: "Mưa rào nhẹ",
  81: "Mưa rào",
  82: "Mưa rất to",
  95: "Giông sét",
  96: "Giông kèm mưa đá",
};

export async function fetchWeather(lat = 10.7769, lon = 106.7009): Promise<WeatherData | null> {
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code,precipitation&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FHo_Chi_Minh&forecast_days=1`;
    const res = await fetch(url, { next: { revalidate: 1800 } });
    if (!res.ok) return null;
    const data = await res.json();

    const temp = Math.round(data.current?.temperature_2m ?? 28);
    const code = data.current?.weather_code ?? 0;
    const tmax = Math.round(data.daily?.temperature_2m_max?.[0] ?? temp + 3);
    const tmin = Math.round(data.daily?.temperature_2m_min?.[0] ?? temp - 4);
    const rain = data.daily?.precipitation_probability_max?.[0] ?? 0;
    const desc = WMO_CODES[code] || "Mây thay đổi";

    let aqi = 65;
    let aqiText = "Tốt";
    try {
      const aqiRes = await fetch(`https://air-quality-api.open-meteo.com/v1/air-quality?latitude=${lat}&longitude=${lon}&current=us_aqi&timezone=Asia%2FHo_Chi_Minh`, { next: { revalidate: 1800 } });
      if (aqiRes.ok) {
        const aqiData = await aqiRes.json();
        aqi = aqiData.current?.us_aqi ?? 65;
        if (aqi <= 50) aqiText = "Trong lành";
        else if (aqi <= 100) aqiText = "Tốt";
        else if (aqi <= 150) aqiText = "Kém";
        else aqiText = "Xấu";
      }
    } catch {
      // ignore
    }

    return { temp, tmin, tmax, desc, rain, aqi, aqiText };
  } catch (err) {
    console.error("fetchWeather error:", err);
    return null;
  }
}
