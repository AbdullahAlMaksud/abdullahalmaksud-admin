"use client";

import styles from "./language-switch.module.css";

export function LanguageSwitch({
  checked,
  disabled,
  label,
  title,
  code,
  stateLabel,
  onChange,
}: {
  checked: boolean;
  disabled?: boolean;
  label: string;
  title?: string;
  code: string;
  stateLabel: string;
  onChange: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      title={title}
      data-state={checked ? "on" : "off"}
      disabled={disabled}
      onClick={onChange}
      className={styles.button}
    >
      <span className={styles.code}>{code}</span>
      <span
        className={styles.track}
        aria-hidden="true"
        data-slot="switch-track"
      >
        <span className={styles.thumb} data-slot="switch-thumb" />
      </span>
      <span className={styles.state}>{stateLabel}</span>
    </button>
  );
}
