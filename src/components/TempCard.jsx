import React from "react";
import styles from "../App.module.css";

export default React.memo(function TempCard({ temp, tempWords, observed, timezone }) {
  // pick color based on temp
  const getTempColor = (t) => {
    if (t === null) return "#0050fdff";       // default blue
    if (t < 20) return "#217fc2ff";           // cold → blue
    if (t < 28) return "#eb8125ff"; 
    if (t < 34) return "#dc3737ff";          // warm → orange
    return "#dc2626";                       // hot → red
  };

  const tempColor = getTempColor(temp);

  return (
    <div className={styles.tempSection}>
      <div className={styles.tempValue} style={{ color: tempColor }}>
        {temp !== null ? `${Math.round(temp)}°C` : "--"}
      </div>
      <div className={styles.tempWord}>{tempWords}</div>
      <div className={styles.tempNote}>
        {temp !== null ? (
          <span>Observed: {observed} • Timezone: {timezone || "auto"}</span>
        ) : (
          <span>—</span>
        )}
      </div>
    </div>
  );
});
