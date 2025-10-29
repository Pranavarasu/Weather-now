import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./App.module.css";

import Hero from "./components/Hero";
import CurrentSummary from "./components/CurrentSummary";
import TempCard from "./components/TempCard";
import InfoCard from "./components/InfoCard";
import RecentSearches from "./components/RecentSearches";

/* endpoints & maps (same as before) */
const GEOCODING_BASE = "https://geocoding-api.open-meteo.com/v1/search";
const WEATHER_BASE = "https://api.open-meteo.com/v1/forecast";

const WEATHER_CODE_MAP = {
  0: { label: "Sunny", emoji: "☀️", theme: "sunny" },
  1: { label: "Mostly clear", emoji: "🌤️", theme: "sunny" },
  2: { label: "Partly cloudy", emoji: "⛅", theme: "cloudy" },
  3: { label: "Overcast", emoji: "☁️", theme: "cloudy" },
  45: { label: "Fog", emoji: "🌫️", theme: "fog" },
  48: { label: "Rime fog", emoji: "🌫️", theme: "fog" },
  51: { label: "Light drizzle", emoji: "🌦️", theme: "rain" },
  53: { label: "Moderate drizzle", emoji: "🌦️", theme: "rain" },
  55: { label: "Dense drizzle", emoji: "🌧️", theme: "rain" },
  61: { label: "Light rain", emoji: "🌧️", theme: "rain" },
  63: { label: "Rain", emoji: "🌧️", theme: "rain" },
  65: { label: "Heavy rain", emoji: "⛈️", theme: "storm" },
  71: { label: "Light snow", emoji: "🌨️", theme: "snow" },
  73: { label: "Snow", emoji: "❄️", theme: "snow" },
  75: { label: "Heavy snow", emoji: "❄️", theme: "snow" },
  80: { label: "Rain showers", emoji: "🌦️", theme: "rain" },
  81: { label: "Rain showers", emoji: "🌧️", theme: "rain" },
  82: { label: "Violent showers", emoji: "⛈️", theme: "storm" },
  95: { label: "Thunderstorm", emoji: "⛈️", theme: "storm" },
  96: { label: "Thunder + hail", emoji: "⛈️🌨️", theme: "storm" },
  99: { label: "Thunder + heavy hail", emoji: "⛈️🌨️", theme: "storm" },
};
const DEFAULT_THEME = "default";

/* helpers (temp words, wind dir, time formatting) */
const tempToWords = (c) => {
  if (c === null || c === undefined || Number.isNaN(c)) return "";
  if (c <= 0) return "Freezing";
  if (c <= 8) return "Very Cold";
  if (c <= 15) return "Cold";
  if (c <= 20) return "Cool";
  if (c <= 25) return "Pleasant";
  if (c <= 30) return "Warm";
  if (c <= 35) return "Hot";
  return "Very Hot";
};
const windDirToCompass = (deg) => {
  if (deg === null || deg === undefined || Number.isNaN(deg)) return "";
  const dirs = ["N","NNE","NE","ENE","E","ESE","SE","SSE","S","SSW","SW","WSW","W","WNW","NW","NNW"];
  const idx = Math.round(deg / 22.5) % 16;
  return `${dirs[idx]} (${Math.round(deg)}°)`;
};
const formatLocal = (iso) => {
  try {
    const d = new Date(iso);
    if (isNaN(d)) return iso;
    return d.toLocaleString(undefined, { hour: "2-digit", minute: "2-digit", day: "numeric", month: "short" });
  } catch {
    return iso;
  }
};

/* network helpers with abort */
async function geocodeCity(name, signal) {
  const url = `${GEOCODING_BASE}?name=${encodeURIComponent(name)}&count=5&language=en&format=json`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Geocoding failed");
  const j = await res.json();
  return j.results || [];
}
async function fetchCurrentWeather(lat, lon, signal) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current_weather: "true",
    timezone: "auto",
  });
  const url = `${WEATHER_BASE}?${params.toString()}`;
  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error("Weather fetch failed");
  return await res.json();
}

/* theme images to preload (public/themes/) */
const THEME_IMAGES = [
  "/themes/sunny.jpg",
  "/themes/cloudy.jpg",
  "/themes/rain.jpg",
  "/themes/fog.jpg",
  "/themes/snow.jpg",
  "/themes/storm.jpg",
];

/* App component */
export default function App() {
  const [query, setQuery] = useState("");
  const [location, setLocation] = useState(null);
  const [current, setCurrent] = useState(null);
  const [theme, setTheme] = useState(DEFAULT_THEME);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [recent, setRecent] = useState([]);

  const controllerRef = useRef(null);
  const mountedRef = useRef(true);

  /* preload theme images once */
  useEffect(() => {
    THEME_IMAGES.forEach(src => { const img = new Image(); img.src = src; });
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    try {
      const raw = localStorage.getItem("wn:recent");
      if (raw) setRecent(JSON.parse(raw));
    } catch {}
    return () => {
      mountedRef.current = false;
      if (controllerRef.current) controllerRef.current.abort();
    };
  }, []);

  useEffect(() => {
    try { localStorage.setItem("wn:recent", JSON.stringify((recent || []).slice(0,5))); } catch {}
  }, [recent]);

  const weatherLookup = useMemo(() => WEATHER_CODE_MAP, []);

  const resetController = useCallback(() => {
    if (controllerRef.current) {
      try { controllerRef.current.abort(); } catch {}
    }
    const c = new AbortController();
    controllerRef.current = c;
    return c;
  }, []);

  const applyThemeFor = useCallback((code) => {
    const meta = weatherLookup[code];
    const next = meta ? meta.theme : DEFAULT_THEME;
    // only update if different to avoid unnecessary re-renders
    setTheme(prev => (prev === next ? prev : next));
  }, [weatherLookup]);

  const handleSearch = useCallback(async (name) => {
    if (!name || !name.trim()) return;
    setLoading(true);
    setError("");
    setCurrent(null);
    const c = resetController();
    try {
      const results = await geocodeCity(name.trim(), c.signal);
      if (!mountedRef.current) return;
      if (!results || results.length === 0) throw new Error("No location found");
      const pick = results[0];
      const loc = { name: pick.name, lat: pick.latitude, lon: pick.longitude, admin1: pick.admin1 || "", country: pick.country || "" };
      setLocation(loc);

      const weatherResp = await fetchCurrentWeather(loc.lat, loc.lon, c.signal);
      if (!mountedRef.current) return;
      if (!weatherResp || !weatherResp.current_weather) throw new Error("No current weather available");
      const cw = { ...weatherResp.current_weather, timezone: weatherResp.timezone };
      setCurrent(cw);
      applyThemeFor(cw.weathercode);

      setRecent((prev) => {
        const filtered = (prev || []).filter(r => r.name !== loc.name);
        return [loc, ...filtered].slice(0,5);
      });
    } catch (err) {
      if (err?.name !== "AbortError") setError(err?.message || "Failed to fetch");
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  }, [resetController, applyThemeFor]);

  const useMyLocation = useCallback(() => {
    if (!navigator.geolocation) { setError("Geolocation not supported"); return; }
    setLoading(true);
    setError("");
    setCurrent(null);
    resetController();
    navigator.geolocation.getCurrentPosition(async (pos) => {
      const c = resetController();
      try {
        const lat = pos.coords.latitude, lon = pos.coords.longitude;
        setLocation({ name: "Your location", lat, lon, admin1: "", country: "" });
        const weatherResp = await fetchCurrentWeather(lat, lon, c.signal);
        if (!mountedRef.current) return;
        if (!weatherResp || !weatherResp.current_weather) throw new Error("No current weather available");
        const cw = { ...weatherResp.current_weather, timezone: weatherResp.timezone };
        setCurrent(cw);
        applyThemeFor(cw.weathercode);
      } catch (err) {
        if (err?.name !== "AbortError") setError(err?.message || "Failed");
      } finally {
        if (mountedRef.current) setLoading(false);
      }
    }, (err) => {
      setError(err?.message || "Geolocation denied");
      setLoading(false);
    }, { timeout: 10000 });
  }, [resetController, applyThemeFor]);

  const onKey = useCallback((e) => { if (e.key === "Enter") handleSearch(query); }, [handleSearch, query]);
  const handleRecentClick = useCallback((r) => { if (r?.name) handleSearch(r.name); }, [handleSearch]);

  const temp = current?.temperature ?? null;
  const tempWords = temp !== null ? tempToWords(temp) : "";
  const weatherMeta = current ? (weatherLookup[current.weathercode] || null) : null;
  const weatherLabel = weatherMeta ? weatherMeta.label : (current ? "Unknown" : "");
  const weatherEmoji = weatherMeta ? weatherMeta.emoji : (current ? "❔" : "");
  const wind = current ? `${current.windspeed} m/s` : "--";
  const windDir = current ? windDirToCompass(current.winddirection) : "--";
  const observed = current ? formatLocal(current.time) : "--";

  const heroTitle = useMemo(() => {
    if (!location || !current) return "Welcome Jamie — enter a city to check the weather";
    return `Here’s the weather for ${location.name}${location.admin1 ? `, ${location.admin1}` : ""}${location.country ? `, ${location.country}` : ""}`;
  }, [location, current]);

  const rootClass = useMemo(() => `${styles.appWrap} ${styles[`theme_${theme}`] || ""}`.trim(), [theme]);

  /* show overlay for darker themes to keep cards readable */
  const overlayVisible = useMemo(() => ["rain","storm","fog","snow"].includes(theme), [theme]);

  return (
    <div className={rootClass}>
      {/* overlay & vignette (CSS module classes) */}
      <div className={`${styles.theme_overlay} ${overlayVisible ? styles.visible : ""}`} />
      <div className={styles.theme_vignette} />

      <div className={styles.container}>
        <Hero
          heroTitle={heroTitle}
          query={query}
          setQuery={setQuery}
          onSearch={() => handleSearch(query)}
          onKey={onKey}
          onUseLocation={useMyLocation}
          loading={loading}
          error={error}
          weatherEmoji={weatherEmoji}
          weatherLabel={weatherLabel}
          temp={temp}
        />

        <main className={styles.main}>
          <section className={styles.leftCol}>
            <CurrentSummary weatherEmoji={weatherEmoji} weatherLabel={weatherLabel} location={location} />
            <TempCard temp={temp} tempWords={tempWords} observed={observed} timezone={current?.timezone} />
          </section>

          <aside className={styles.rightCol}>
            <InfoCard title="Wind" value={wind} meta={windDir} />
            <InfoCard title="Observed At" value={observed} meta={`Timezone: ${current?.timezone ?? "--"}`} />
            <InfoCard title="Weather Code" value={current ? current.weathercode : "--"} meta="Source: Open-Meteo" />
          </aside>
        </main>

        <div className={styles.footerRow}>
          <RecentSearches recent={recent} onRecentClick={handleRecentClick} />
          <div className={styles.credits}>CandidateID:Naukri1025</div>
        </div>
      </div>
    </div>
  );
}
