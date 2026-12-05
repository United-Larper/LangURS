import type { SVGProps } from "react";

const FUR = "#D8D2C4";
const INK = "#1F1B18";
const TAIL = "M38 52 C50 60 63 54 61 40 C59.5 30 49 30 50 38";

/** LangURS mark: a grey langur face with a curled tail. Keep in sync with app/icon.svg. */
export function LangurLogo({ title, ...props }: SVGProps<SVGSVGElement> & { title?: string }) {
  return (
    <svg
      viewBox="3 -1 66 66"
      xmlns="http://www.w3.org/2000/svg"
      role={title ? "img" : undefined}
      aria-hidden={title ? undefined : true}
      {...props}
    >
      {title ? <title>{title}</title> : null}
      <path d={TAIL} fill="none" stroke={INK} strokeWidth="6.5" strokeLinecap="round" />
      <path d={TAIL} fill="none" stroke={FUR} strokeWidth="3.5" strokeLinecap="round" />
      <path
        d="M32 4 C35 6 37 7.5 40 8.5 C48 10 53 17 53 25 C53 32 51 37 56 43 C50 43.5 47 45.5 44 49 C40 53 36 55.5 32 55.5 C28 55.5 24 53 20 49 C17 45.5 14 43.5 8 43 C13 37 11 32 11 25 C11 17 16 10 24 8.5 C27 7.5 29 6 32 4 Z"
        fill={FUR}
        stroke={INK}
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <ellipse cx="15.5" cy="27" rx="2.6" ry="3.4" fill={INK} />
      <ellipse cx="48.5" cy="27" rx="2.6" ry="3.4" fill={INK} />
      <path
        d="M21.5 23 C21.5 17.5 42.5 17.5 42.5 23 C42.5 32 37.5 45 32 45 C26.5 45 21.5 32 21.5 23 Z"
        fill={INK}
      />
      <path
        d="M20.5 20.5 C24.5 16 29 15.5 32 18.5 C35 15.5 39.5 16 43.5 20.5 C39.5 19.5 35.5 20 32 22.5 C28.5 20 24.5 19.5 20.5 20.5 Z"
        fill={FUR}
      />
      <circle cx="27" cy="27" r="2.1" fill="#F2B544" />
      <circle cx="37" cy="27" r="2.1" fill="#F2B544" />
      <circle cx="27.3" cy="27.2" r="1" fill={INK} />
      <circle cx="37.3" cy="27.2" r="1" fill={INK} />
      <path
        d="M29.3 38 Q32 39.6 34.7 38"
        fill="none"
        stroke="#6B625A"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
    </svg>
  );
}
