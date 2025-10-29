import React from "react";
import styles from "../App.module.css";

export default React.memo(function RecentSearches({ recent = [], onRecentClick }) {
  return (
    <div className={styles.recentWrap}>
      <strong>Recent</strong>
      {recent && recent.length ? recent.map(r => (
        <button key={`${r.name}-${r.lat}`} className={styles.recentBtn} onClick={() => onRecentClick(r)}>{r.name}</button>
      )) : <span className={styles.recentEmpty}> none</span>}
    </div>
  );
});
