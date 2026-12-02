import type { SVGProps } from "react";
import styles from "./animated-brand-mark.module.css";

// Geometry and layer order come from the supplied Asset-1.svg.
const parts = [
  {
    d: "M0 173.313 L100.062 0 L138.6 66.75 L118.961 100.766 C118.085 103.536 116.616 106.043 114.704 108.138 L77.076 173.313 Z",
    tone: "ink",
  },
  { d: "M100.062 0 L139.697 0 L158.418 32.425 L138.6 66.75 Z", tone: "light" },
  {
    d: "M138.6 66.75 L158.418 32.425 L231.099 158.313 C234.948 164.979 230.137 173.313 222.439 173.313 L200.124 173.313 Z",
    tone: "mid",
  },
  {
    d: "M100.062 68.852 C114.195 68.852 125.651 80.309 125.651 94.442 C125.651 97.246 125.2 99.945 124.367 102.47 C123.26 105.823 121.479 108.869 119.183 111.448 C114.496 116.714 107.667 120.031 100.062 120.031 C85.93 120.031 74.473 108.574 74.473 94.442 C74.473 80.309 85.93 68.852 100.062 68.852 Z",
    tone: "light",
  },
  {
    d: "M118.885 100.897 L138.6 66.75 L200.124 173.313 L77.076 173.313 L114.87 107.851 C116.648 105.853 118.028 103.494 118.885 100.897 Z",
    tone: "mid",
  },
] as const;

type AnimatedBrandMarkProps = SVGProps<SVGSVGElement> & { animated?: boolean };

/** Reusable inline brand mark: normalized path drawing followed by the original fills. */
export function AnimatedBrandMark({
  className,
  animated = true,
  ...props
}: AnimatedBrandMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="-4 -4 240.454 181.313"
      className={[styles.logo, className].filter(Boolean).join(" ")}
      data-brand-mark="true"
      data-animated={animated}
      aria-hidden="true"
      focusable="false"
      {...props}
    >
      <g className={styles.ghost}>
        {parts.map((part, index) => (
          <path key={index} d={part.d} fill={`var(--brand-${part.tone})`} />
        ))}
      </g>
      <g>
        {parts.map((part, index) => (
          <path
            key={index}
            data-brand-path={index}
            className={styles.draw}
            d={part.d}
            fill={`var(--brand-${part.tone})`}
            pathLength={1}
            vectorEffect="non-scaling-stroke"
            style={{ animationDelay: `${index * 100}ms` }}
          />
        ))}
      </g>
    </svg>
  );
}
