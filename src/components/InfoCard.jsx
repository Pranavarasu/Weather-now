import React from "react";
import styles from "./InfoCard.module.css";

export default React.memo(function InfoCard({ title, value, meta }) {
  return (
    <div className={styles.infoCard}>
      <div className={styles.infoTitle}>{title}</div>
      <div className={styles.infoValue}>{value || "--"}</div>
      {meta && <div className={styles.infoMeta}>{meta}</div>}
    </div>
  );
});
