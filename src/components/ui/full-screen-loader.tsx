import styles from "./full-screen-loader.module.css";

/** Shared full-page loading state. Pass a translated label for assistive technology. */
export function FullScreenLoader({ label }: { label?: string }) {
  return (
    <div
      className={styles.screen}
      role="status"
      aria-label={label}
      aria-live="polite"
      aria-busy="true"
    >
      <div className={styles.mark} aria-hidden="true">
        {/* SVG remains an external image so thousands of dots are not animated DOM nodes. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/loading-portrait.svg"
          alt=""
          width={176}
          height={200}
          className={styles.base}
        />
        <div className={styles.reveal}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/loading-portrait.svg"
            alt=""
            width={176}
            height={200}
          />
        </div>
      </div>
      <div className={styles.track} aria-hidden="true">
        <span />
      </div>
      {label && <span className={styles.label}>{label}</span>}
    </div>
  );
}
