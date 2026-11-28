// Open-Meteo: free, no key. Defaults to Manchester (Ancoats).
const CODES = {
  0: "clear", 1: "mostly clear", 2: "partly cloudy", 3: "overcast", 45: "fog", 48: "fog",
  51: "light drizzle", 53: "drizzle", 55: "heavy drizzle", 61: "light rain", 63: "rain", 65: "heavy rain",
  71: "light snow", 73: "snow", 75: "heavy snow", 80: "showers", 81: "showers", 82: "heavy showers",
  95: "thunderstorm",
};

export async function getWeather() {
  const lat = process.env.WEATHER_LAT || "53.4839";
  const lon = process.env.WEATHER_LON || "-2.2286";
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max,weather_code&timezone=Europe%2FLondon&forecast_days=1`;
  try {
    const d = await (await fetch(url, { cache: "no-store" })).json();
    return {
      now: Math.round(d.current.temperature_2m),
      feels: Math.round(d.current.apparent_temperature),
      wind: Math.round(d.current.wind_speed_10m),
      high: Math.round(d.daily.temperature_2m_max[0]),
      low: Math.round(d.daily.temperature_2m_min[0]),
      rain: d.daily.precipitation_probability_max[0],
      summary: CODES[d.daily.weather_code[0]] || "mixed",
    };
  } catch {
    return null;
  }
}

export const weatherLine = (w) =>
  w ? `${w.summary}, ${w.low}–${w.high}°C (feels ${w.feels}°C now), ${w.rain}% chance of rain, wind ${w.wind} km/h` : "unknown";
