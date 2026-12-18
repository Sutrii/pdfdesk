"use client";

export function DocumentVector({ active = false }: { active?: boolean }) {
  return (
    <div className="relative flex items-center justify-center select-none">
      <svg
        width="112"
        height="76"
        viewBox="0 0 132 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`transition-transform duration-300 ${
          active ? "scale-105" : "group-hover:scale-[1.03]"
        }`}
        aria-hidden="true"
      >
        {/* Subtle background grid dots */}
        <circle cx="16" cy="20" r="1.4" fill="#CBD5E1" />
        <circle cx="28" cy="20" r="1.4" fill="#CBD5E1" />
        <circle cx="104" cy="68" r="1.4" fill="#CBD5E1" />
        <circle cx="116" cy="68" r="1.4" fill="#CBD5E1" />

        {/* Back sheet in soft sky blue */}
        <g className="animate-float-delayed">
          <rect
            x="28"
            y="14"
            width="48"
            height="60"
            rx="5"
            fill="#EFF6FF"
            stroke="#93C5FD"
            strokeWidth="1.3"
            transform="rotate(-6 28 14)"
          />
        </g>

        {/* Middle / Main PDF sheet */}
        <g className="animate-float-slow">
          <rect
            x="44"
            y="10"
            width="50"
            height="64"
            rx="6"
            fill="#FFFFFF"
            stroke="#1E40AF"
            strokeWidth="1.5"
          />
          <path
            d="M80 10V21C80 22.1046 80.8954 23 82 23H94"
            stroke="#1E40AF"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <rect x="53" y="23" width="18" height="3" rx="1.5" fill="#1D4ED8" />
          <rect x="53" y="32" width="32" height="2.5" rx="1.25" fill="#CBD5E1" />
          <rect x="53" y="39" width="28" height="2.5" rx="1.25" fill="#CBD5E1" />
          <rect x="53" y="46" width="22" height="2.5" rx="1.25" fill="#E2E8F0" />

          <rect x="53" y="56" width="21" height="9.5" rx="2.5" fill="#EFF6FF" stroke="#BFDBFE" />
          <text
            x="63.5"
            y="62.7"
            textAnchor="middle"
            fill="#1D4ED8"
            fontSize="5.5"
            fontWeight="700"
            fontFamily="monospace"
          >
            PDF
          </text>
        </g>

        {/* Verified emerald badge */}
        <g className="animate-float-delayed">
          <circle
            cx="94"
            cy="60"
            r="13"
            fill="#059669"
            stroke="#FFFFFF"
            strokeWidth="2.5"
          />
          <path
            d="M90.5 60.2L92.8 62.5L97.8 57.5"
            stroke="#FFFFFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
