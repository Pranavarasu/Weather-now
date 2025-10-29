import React from "react";
import styles from "../App.module.css";

export default React.memo(function CurrentSummary({
  weatherEmoji = "❔",
  weatherLabel = "",
  location = null, // { name, admin1, country }
  small = false,   // optional prop to render a smaller variant
}) {
  const place = location
    ? `${location.name}${location.admin1 ? `, ${location.admin1}` : ""}${location.country ? `, ${location.country}` : ""}`
    : "Unknown location";

  return (
    <section className={`${styles.currentSummary} ${small ? styles.currentSummarySmall : ""}`}>
      <div className={styles.csEmoji} aria-hidden>
        {weatherEmoji}
      </div>

      <div className={styles.csBody}>
        <div className={styles.csLabel}>{weatherLabel || "No data"}</div>
        <div className={styles.csPlace}>{place}</div>
      </div>
    </section>
  );
});
