import { useLocale } from "next-intl";
import Link from "next/link";
import { localSlot } from "@/app/lib/booking-calendar";
import { agendaText } from "@/app/lib/agenda-language";

export function Workspace({
  name,
  caption,
  customer = false,
  action,
}: {
  name: string;
  caption: string;
  customer?: boolean;
  action?: React.ReactNode;
}) {
  return (
    <div className="workspaceTitle" data-customer={customer}>
      <div>
        <small>{caption}</small>
        <h1>{name}</h1>
        {action}
      </div>
      <svg className="workspaceArt" viewBox="0 0 310 180" aria-hidden="true">
        <g fill="none" stroke="#fff" opacity=".22">
          <circle cx="170" cy="104" r="118" />
          <circle cx="170" cy="104" r="90" />
          <ellipse
            cx="157"
            cy="96"
            rx="149"
            ry="43"
            transform="rotate(-20 157 96)"
          />
        </g>
        <path
          fill="#ffc985"
          d="M56 34q0 17 17 17-17 0-17 17 0-17-17-17 17 0 17-17M252 26q0 10 10 10-10 0-10 10 0-10-10-10 10 0 10-10"
        />
        <g transform="rotate(-10 150 90)">
          <rect
            x="95"
            y="46"
            width="126"
            height="106"
            rx="18"
            fill="#141154"
            opacity=".35"
          />
          <rect x="89" y="37" width="126" height="106" rx="18" fill="#cfceff" />
          <rect x="89" y="33" width="126" height="105" rx="18" fill="#fafaff" />
          <path fill="#a5a1ff" d="M89 66V51q0-18 18-18h90q18 0 18 18v15z" />
          {[118, 186].map((x) => (
            <g key={x}>
              <circle cx={x} cy="48" r="8" fill="#4a44ab" />
              <path
                stroke="white"
                strokeWidth="8"
                strokeLinecap="round"
                d={`M${x} 26v21`}
              />
            </g>
          ))}
          {Array.from({ length: 12 }, (_, i) => (
            <rect
              key={i}
              x={105 + (i % 4) * 25}
              y={77 + Math.floor(i / 4) * 18}
              width="16"
              height="12"
              rx="4"
              fill={i === 5 ? "#5445ce" : "#dcdffd"}
            />
          ))}
        </g>
        <circle cx="220" cy="122" r="33" fill="#1e1854" opacity=".22" />
        <circle
          cx="217"
          cy="117"
          r="33"
          fill={customer ? "#ffcca2" : "#87efd6"}
        />
        {customer ? (
          <path
            fill="#7e353c"
            d="M217 135l-17-17c-12-15 9-27 17-14 8-13 29-1 17 14z"
          />
        ) : (
          <path
            d="m202 117 10 10 20-21"
            fill="none"
            stroke="#164e53"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}
      </svg>
    </div>
  );
}

export function DateTile({ date }: { date: Date }) {
  const locale = useLocale();
  return (
    <time className="dateTile" dateTime={date.toISOString()}>
      <span>
        {date.toLocaleDateString(locale, {
          month: "short",
          timeZone: "Europe/Madrid",
        })}
      </span>
      {localSlot(date).date.slice(-2)}
    </time>
  );
}

export function Upcoming({
  slots,
  paused,
}: {
  slots: {
    id: string;
    start: Date;
    service: { title: string; minutes: number };
  }[];
  paused: boolean;
}) {
  const locale = useLocale(),
    t = agendaText(locale);
  return (
    <section className="upcoming">
      <div className="row">
        <h2>{t("Próximos turnos")}</h2>
        <Link href="?tab=turnos&view=list">{t("Mi agenda")} →</Link>
      </div>
      {slots.map((s) => (
        <Link
          className="nextSlot"
          key={s.id}
          href={`?tab=turnos&view=day&day=${localSlot(s.start).date}&slot=${s.id}`}
        >
          <DateTile date={s.start} />
          <span>
            {s.service.title}
            <small>
              {localSlot(s.start).time} · {s.service.minutes} min
            </small>
          </span>
          <span aria-hidden="true">›</span>
        </Link>
      ))}
      {!slots.length && (
        <p className="emptyCopy">{t("No hay turnos en esta vista.")}</p>
      )}
      {!paused && (
        <Link className="cta" href="?tab=horarios">
          ＋ {t("Crear turno")}
        </Link>
      )}
    </section>
  );
}
