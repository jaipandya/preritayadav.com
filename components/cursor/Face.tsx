import { colors } from "@/lib/colors";

const { hair, skin, prerita } = colors;

/** Prerita, looking at you. Drawn for a small circle: few lines, muted colours, and only the earrings in the colour of her cursor. */
export function Face() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" strokeLinecap="round" strokeLinejoin="round">
      <path d="M31 9C19 8.5 12.5 17 12.5 28C12.5 35 9.5 38 10 45C10.4 51 8 54 7 60V66H57V60C56 54 53.5 51 54 45C54.5 38 51.5 35 51.5 28C51.5 17 44 8.5 31 9Z" fill={hair} />
      <g fill={skin} stroke={hair} strokeWidth="1.5">
        <path d="M27 46V53C22 55 17 57 13 66H51C47 57 42 55 37 53V46Z" />
        <path d="M19 27C18.5 40 23 49 32 49C41 49 45.5 40 45 27C44 17 38 14 32 14C26 14 20 17 19 27Z" />
      </g>
      <path d="M27 12.5C29 20 38 26 46.5 30C47.5 20 42 11 32 10.5C22 10.5 16 19 17.5 31C22 27 26 21 27 12.5Z" fill={hair} />
      <path d="M21 15C17.5 19 16.5 23 16 29M37 14C42 17 45 21 46 26M13.5 40C13 46 13.5 50 11.5 56M50.5 40C51 46 50.5 50 52.5 56" fill="none" stroke={skin} strokeOpacity="0.35" />
      <g fill="none" stroke={hair} strokeWidth="1.7">
        <path d="M23.3 29.5Q26 27.8 28.5 29.2M35.5 29.2Q38 27.8 40.7 29.5M27.8 41.5Q32 45 36.2 41.5" />
        <path d="M32 34.5Q33.2 37 31.4 37.6" strokeWidth="1.4" />
      </g>
      <ellipse cx="26.2" cy="33.3" rx="1.6" ry="2" fill={hair} />
      <ellipse cx="37.8" cy="33.3" rx="1.6" ry="2" fill={hair} />
      <g fill="none" stroke={prerita} strokeWidth="1.3">
        <circle cx="18.3" cy="40.5" r="2" />
        <circle cx="45.7" cy="40.5" r="2" />
      </g>
    </svg>
  );
}
