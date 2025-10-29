import React from "react";
import styles from "./Hero.module.css";

export default React.memo(function Hero({
  heroTitle, query, setQuery, onSearch, onKey, onUseLocation,
  loading, error, weatherEmoji, weatherLabel, temp
}) {
  return (
    <header className={styles.hero}>
      <div className={styles.heroLeft}>
        <h1 className={styles.brand}>Weather Now</h1>
        <p className={styles.heroSubtitle}>{heroTitle}</p>
      </div>

      <div className={styles.heroRight}>
        <div className={styles.searchRow}>
          <input
            className={styles.searchInput}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={onKey}
            placeholder="Type city name (e.g., Jaipur)"
            aria-label="City name"
          />
          <button className={styles.primaryBtn} onClick={onSearch} disabled={loading}>Search</button>
          <button className={styles.ghostBtn} onClick={onUseLocation} disabled={loading}>Use my location</button>
        </div>

        <div className={styles.smallStatus}>
          {loading ? <span>Loading…</span> : error ? <span className={styles.errText}>Error: {error}</span> : (
            <span>{weatherEmoji} {weatherLabel} {temp ? `• ${Math.round(temp)}°C` : ""}</span>
          )}
        </div>
      </div>
    </header>
  );
});
