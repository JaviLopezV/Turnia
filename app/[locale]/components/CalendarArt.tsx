/** Decorative calendar and clock shared by the access and appointment views. */
export default function CalendarArt() {
  return (
    <svg
      className="calendarArt"
      viewBox="0 0 400 330"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="paper" x2=".8" y2="1">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#c5e0ff" />
        </linearGradient>
        <linearGradient id="binding" x2="1" y2=".6">
          <stop stopColor="#78d8ff" />
          <stop offset="1" stopColor="#4794ff" />
        </linearGradient>
        <linearGradient id="rim" x2=".7" y2="1">
          <stop stopColor="#65ffdf" />
          <stop offset="1" stopColor="#0ecab9" />
        </linearGradient>
      </defs>
      <g stroke="#99daff" opacity=".38">
        <circle cx="200" cy="166" r="152" strokeDasharray="3 7" />
        <ellipse
          cx="198"
          cy="163"
          rx="202"
          ry="78"
          transform="rotate(-27 198 163)"
        />
      </g>
      <g fill="#80f6ec">
        <path d="M56 42q0 17 17 17-17 0-17 17 0-17-17-17 17 0 17-17M353 139q0 11 11 11-11 0-11 11 0-11-11-11 11 0 11-11" />
        <circle cx="359" cy="52" r="6" />
        <circle cx="61" cy="263" r="5" />
      </g>
      <g transform="rotate(-12 196 160)">
        <rect x="89" y="71" width="230" height="196" rx="27" fill="#1444bf" />
        <rect x="83" y="64" width="230" height="196" rx="27" fill="#83b3ff" />
        <rect
          x="80"
          y="57"
          width="230"
          height="196"
          rx="27"
          fill="url(#paper)"
        />
        <path
          d="M80 111V84Q80 57 107 57H283Q310 57 310 84V111Z"
          fill="url(#binding)"
        />
        {[130, 260].map((x) => (
          <g key={x}>
            <circle cx={x} cy="82" r="11" fill="#3370d9" />
            <rect
              x={x - 7}
              y="39"
              width="14"
              height="49"
              rx="7"
              fill="url(#paper)"
            />
          </g>
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <rect
            key={i}
            x={108 + (i % 4) * 49}
            y={132 + Math.floor(i / 4) * 35}
            width="26"
            height="21"
            rx="6"
            fill={i === 5 ? "#2664ef" : "#b3ccf7"}
          />
        ))}
        <path
          d="m163 177 5 5 9-10"
          stroke="white"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <circle cx="295" cy="233" r="65" fill="#123591" opacity=".28" />
      <circle cx="291" cy="224" r="65" fill="url(#rim)" />
      <circle cx="291" cy="224" r="53" fill="url(#paper)" />
      <path
        d="M291 190v34l22 10"
        stroke="#193b86"
        strokeWidth="8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="291" cy="224" r="6" fill="#2463ec" />
    </svg>
  );
}
