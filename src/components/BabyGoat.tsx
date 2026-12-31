export type BabyGoatState = 'sleeping' | 'reading' | 'loading' | 'saved' | 'confused';

interface BabyGoatProps {
  state: BabyGoatState;
  size?: number;
  className?: string;
}

export function BabyGoat({ state, size = 148, className = '' }: BabyGoatProps) {
  return (
    <svg
      class={`goat-mascot goat-${state} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 180 156"
      fill="none"
      role="img"
      aria-label={`Baby goat mascot (${state})`}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Warm cream linen blanket */}
      <ellipse cx="90" cy="128" rx="76" ry="22" fill="var(--blanket-tint)" />
      <path
        d="M22 128c14-9 38-13 68-13s54 4 68 13"
        stroke="var(--border-strong)"
        stroke-width="1.5"
        stroke-dasharray="4 5"
        opacity="0.7"
      />

      {/* Breathing body group */}
      <g class="goat-body">
        {/* Tail */}
        <path
          d="M132 104c8-2 13-9 10-14-4-2-10 3-12 8"
          fill="var(--goat-fur)"
          stroke="var(--goat-outline)"
          stroke-width="2.6"
          stroke-linecap="round"
          stroke-linejoin="round"
        />

        {/* Plush rounded torso */}
        <ellipse
          cx="92"
          cy="106"
          rx="42"
          ry="28"
          fill="var(--goat-fur)"
          stroke="var(--goat-outline)"
          stroke-width="2.8"
        />
        <ellipse cx="92" cy="116" rx="34" ry="14" fill="var(--goat-fur-shadow)" opacity="0.55" />

        {/* Tucked front hooves */}
        <ellipse
          cx="68"
          cy="128"
          rx="10"
          ry="6"
          fill="var(--goat-hoof)"
          stroke="var(--goat-outline)"
          stroke-width="2.4"
        />
        <ellipse
          cx="114"
          cy="128"
          rx="10"
          ry="6"
          fill="var(--goat-hoof)"
          stroke="var(--goat-outline)"
          stroke-width="2.4"
        />

        {/* Head group */}
        <g class="goat-head">
          {/* Floppy ears */}
          <path
            d="M52 68c-16-2-24 6-22 14 2 7 15 8 24 0"
            fill="var(--goat-fur)"
            stroke="var(--goat-outline)"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path d="M47 73c-9-1-13 4-11 8 2 3 8 3 13-2" fill="var(--goat-cheek)" opacity="0.85" />

          <path
            d="M116 68c16-2 24 6 22 14-2 7-15 8-24 0"
            fill="var(--goat-fur)"
            stroke="var(--goat-outline)"
            stroke-width="2.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <path d="M121 73c9-1 13 4 11 8-2 3-8 3-13-2" fill="var(--goat-cheek)" opacity="0.85" />

          {/* Stubby horns */}
          <path
            d="M70 50c-2-10 3-16 8-14 3 1 3 8 1 13"
            fill="var(--accent-butter)"
            stroke="var(--goat-outline)"
            stroke-width="2.4"
            stroke-linecap="round"
          />
          <path
            d="M98 50c2-10-3-16-8-14-3 1-3 8-1 13"
            fill="var(--accent-butter)"
            stroke="var(--goat-outline)"
            stroke-width="2.4"
            stroke-linecap="round"
          />

          {/* Fluffy head */}
          <ellipse
            cx="84"
            cy="74"
            rx="34"
            ry="29"
            fill="var(--goat-fur)"
            stroke="var(--goat-outline)"
            stroke-width="2.8"
          />

          {/* Forehead tuft */}
          <path
            d="M74 49c4-7 10-7 12-1 3-6 10-4 10 3"
            fill="var(--goat-fur)"
            stroke="var(--goat-outline)"
            stroke-width="2.4"
            stroke-linecap="round"
            stroke-linejoin="round"
          />

          {/* Rosy cheeks */}
          <ellipse cx="62" cy="80" rx="6.5" ry="4" fill="var(--goat-cheek)" opacity="0.72" />
          <ellipse cx="106" cy="80" rx="6.5" ry="4" fill="var(--goat-cheek)" opacity="0.72" />

          {/* Eyes by state */}
          {state === 'sleeping' ? (
            <g stroke="var(--goat-outline)" stroke-width="2.5" stroke-linecap="round" fill="none">
              <path d="M64 72c3 4 9 4 12 0" />
              <path d="M92 72c3 4 9 4 12 0" />
            </g>
          ) : state === 'confused' ? (
            <g>
              <circle cx="70" cy="72" r="3.6" fill="var(--goat-outline)" />
              <circle cx="98" cy="70" r="4.6" fill="var(--goat-outline)" />
              <circle cx="69" cy="70.8" r="1.2" fill="#FFFFFF" />
              <circle cx="96.8" cy="68.5" r="1.5" fill="#FFFFFF" />
              <path d="M92 61c4-2 8-1 10 1" stroke="var(--goat-outline)" stroke-width="2.2" stroke-linecap="round" fill="none" />
            </g>
          ) : (
            <g class={state === 'reading' ? 'goat-eyes-reading' : ''}>
              <circle cx="70" cy="72" r="4" fill="var(--goat-outline)" />
              <circle cx="98" cy="72" r="4" fill="var(--goat-outline)" />
              <circle cx="68.8" cy="70.5" r="1.3" fill="#FFFFFF" />
              <circle cx="96.8" cy="70.5" r="1.3" fill="#FFFFFF" />
            </g>
          )}

          {/* Oversized round glasses for reading state */}
          {state === 'reading' && (
            <g stroke="var(--accent-matcha-dark)" stroke-width="2.6" fill="rgba(255,253,250,0.28)">
              <circle cx="70" cy="72" r="10.5" />
              <circle cx="98" cy="72" r="10.5" />
              <line x1="80.5" y1="72" x2="87.5" y2="72" />
            </g>
          )}

          {/* Nose & gentle mouth */}
          <path
            d="M80 82c0-2 8-2 8 0 0 2.5-2.5 4.2-4 4.2s-4-1.7-4-4.2z"
            fill="var(--goat-cheek)"
            stroke="var(--goat-outline)"
            stroke-width="2"
          />
          {state === 'confused' ? (
            <path
              d="M78 90c3-2 9 2 12-1"
              stroke="var(--goat-outline)"
              stroke-width="2.1"
              stroke-linecap="round"
              fill="none"
            />
          ) : (
            <path
              d="M84 86v2.2m-5.5 0.5c2 2.4 4.2 2.4 5.5 0 1.3 2.4 3.5 2.4 5.5 0"
              stroke="var(--goat-outline)"
              stroke-width="2"
              stroke-linecap="round"
              fill="none"
            />
          )}
        </g>
      </g>

      {/* State-specific props */}
      {state === 'sleeping' && (
        <g class="goat-zzz" fill="var(--ink-muted)" font-family="var(--font-ui)" font-weight="800">
          <text x="122" y="48" font-size="14">z</text>
          <text x="134" y="34" font-size="18">Z</text>
        </g>
      )}

      {state === 'loading' && (
        <g class="goat-papers">
          <rect x="116" y="72" width="38" height="28" rx="5" fill="#FFFDFA" stroke="var(--goat-outline)" stroke-width="2.2" transform="rotate(-8 135 86)" />
          <rect x="118" y="66" width="38" height="28" rx="5" fill="var(--accent-butter-soft)" stroke="var(--goat-outline)" stroke-width="2.2" transform="rotate(6 137 80)" />
          <line x1="126" y1="74" x2="148" y2="76" stroke="var(--ink-muted)" stroke-width="2" stroke-linecap="round" />
          <line x1="126" y1="81" x2="144" y2="83" stroke="var(--ink-muted)" stroke-width="2" stroke-linecap="round" />
        </g>
      )}

      {state === 'saved' && (
        <g class="goat-envelope">
          <rect x="112" y="88" width="44" height="30" rx="6" fill="#FFFDFA" stroke="var(--goat-outline)" stroke-width="2.3" />
          <path d="M114 91l20 14 20-14" stroke="var(--goat-outline)" stroke-width="2.1" stroke-linejoin="round" fill="none" />
          <path
            d="M134 108c-4.5-3.4-6-6.2-4-8.4 1.4-1.5 3.2-1 4 0.4 0.8-1.4 2.6-1.9 4-0.4 2 2.2 0.5 5-4 8.4z"
            fill="var(--accent-blush)"
            stroke="var(--goat-outline)"
            stroke-width="1.4"
          />
        </g>
      )}

      {state === 'confused' && (
        <text
          class="goat-question"
          x="84"
          y="28"
          text-anchor="middle"
          fill="var(--accent-blush-dark)"
          font-family="var(--font-ui)"
          font-size="26"
          font-weight="900"
        >
          ?
        </text>
      )}
    </svg>
  );
}
