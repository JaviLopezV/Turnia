import type { ReactNode } from "react";
import styles from "./cover.module.css";

export default function BusinessCover({
  sector,
  children,
}: {
  sector: string;
  children: ReactNode;
}) {
  const variant = /pilates|yoga/i.test(sector)
    ? 0
    : /peluquer|barber|restaurante/i.test(sector)
      ? 1
      : 2;
  return (
    <div className={styles.cover} data-variant={variant}>
      <svg
        aria-hidden="true"
        viewBox="0 0 540 200"
        preserveAspectRatio="xMaxYMid slice"
      >
        <circle cx="337" cy="82" r="52" fill="var(--sun)" />
        <path d="M0 204Q90 62 211 116T540 30V210H0" fill="var(--hill)" />
        <path
          d="M135 210C260 156 283 47 405 100S489 130 555 90V210"
          fill="var(--ridge)"
        />
        <path d="M267 210C375 174 396 99 551 119V210" fill="var(--ink)" />
        <g fill="none" stroke="var(--ink)" strokeWidth="1.2" opacity=".65">
          {Array.from({ length: 13 }, (_, i) => (
            <path
              key={i}
              d={`M${35 + i * 8} 205 C${242 + i * 5} 155 94 0 ${315 + i * 10} -22`}
            />
          ))}
        </g>
      </svg>
      <div>{children}</div>
    </div>
  );
}
