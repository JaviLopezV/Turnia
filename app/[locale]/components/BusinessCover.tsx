import type { ReactNode } from "react";
import CalendarArt from "./CalendarArt";
import styles from "./cover.module.css";

export default function BusinessCover({ children }: { children: ReactNode }) {
  return (
    <div className={styles.cover}>
      <div>{children}</div>
      <CalendarArt />
    </div>
  );
}
