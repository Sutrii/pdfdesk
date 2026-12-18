"use client";

export function DocumentVector({ active = false }: { active?: boolean }) {
  return (
    <div className="relative flex items-center justify-center py-1 select-none">
      <svg
        width="132"
        height="88"
        viewBox="0 0 132 88"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={`transition-transform duration-300 ${
          active ? "scale-105" : "group-hover:scale-[1.03]"
        }`}
        aria-hidden="true"
      >
        {/* Subtle background grid dots */}
        <circle cx="16" cy="20" r="1.2" fill="#E4E4E7" />
        <circle cx="28" cy="20" r="1.2" fill="#E4E4E7" />
        <circle cx="104" cy="68" r="1.2" fill="#E4E4E7" />
        <circle cx="116" cy="68" r="1.2" fill="#E4E4E7" />

        {/* Back sheet */}
        <g className="animate-float-delayed">
          <rect
            x="28"
            y="14"
            width="48"
            height="60"
            rx="5"
            fill="#F4F4F5"
            stroke="#D4D4D8"
            strokeWidth="1.2"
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
            stroke="#18181B"
            strokeWidth="1.5"
          />
          {/* Folded corner */}
          <path
            d="M80 10V21C80 22.1046 80.8954 23 82 23H94"
            stroke="#18181B"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Document lines */}
          <rect x="53" y="23" width="18" height="3" rx="1.5" fill="#18181B" />
          <rect x="53" y="32" width="32" height="2.5" rx="1.25" fill="#D4D4D8" />
          <rect x="53" y="39" width="28" height="2.5" rx="1.25" fill="#D4D4D8" />
          <rect x="53" y="46" width="22" height="2.5" rx="1.25" fill="#E4E4E7" />

          {/* Small PDF tag */}
          <rect x="53" y="56" width="20" height="9" rx="2.5" fill="#F4F4F5" stroke="#E4E4E7" />
          <text
            x="63"
            y="62.5"
            textAnchor="middle"
            fill="#52525B"
            fontSize="5.5"
            fontWeight="600"
            fontFamily="monospace"
          >
            PDF
          </text>
        </g>

        {/* Verified lock/shield badge */}
        <g className="animate-float-delayed">
          <circle
            cx="94"
            cy="60"
            r="13"
            fill="#18181B"
            stroke="#FAFAFA"
            strokeWidth="2.5"
          />
          <path
            d="M90.5 60.2L92.8 62.5L97.8 57.5"
            stroke="#10B981"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      </svg>
    </div>
  );
}
