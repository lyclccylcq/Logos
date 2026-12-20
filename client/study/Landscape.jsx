// The sky extends behind the title. Keep the sun and the ridge on the right
// as the card changes aspect ratio.
export default function Landscape() {
  return (
    <svg
      className="study-landscape"
      viewBox="0 0 600 284"
      preserveAspectRatio="xMaxYMid slice"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="study-sky" x2="0" y2="1">
          <stop stopColor="#64676d" />
          <stop offset=".31" stopColor="#c1b6ac" />
          <stop offset=".58" stopColor="#efc79f" />
          <stop offset="1" stopColor="#83878d" />
        </linearGradient>
        <linearGradient id="study-water" x2="0.2" y2="1">
          <stop stopColor="#f2cca5" />
          <stop offset=".5" stopColor="#929497" />
          <stop offset="1" stopColor="#575b60" />
        </linearGradient>
        <radialGradient id="study-halo">
          <stop stopColor="#fff3d1" />
          <stop offset="1" stopColor="#ffae72" stopOpacity="0" />
        </radialGradient>
        <path
          id="study-pine"
          d="M0 0l-4 14 2-1-5 11 3-1-6 11 5-1-7 11 10-2v6h4v-6l10 2-7-11 5 1-6-11 3 1-5-11 2 1Z"
        />
        <g id="study-grove">
          <use href="#study-pine" transform="translate(2 22) scale(.58)" />
          <use href="#study-pine" transform="translate(14 10) scale(.73)" />
          <use href="#study-pine" transform="translate(26 2) scale(.94)" />
          <use href="#study-pine" transform="translate(37 18) scale(.65)" />
          <use href="#study-pine" transform="translate(52 12) scale(.9)" />
        </g>
      </defs>
      <path fill="url(#study-sky)" d="M0 0h600v284H0z" />
      <circle cx="500" cy="104" r="120" fill="url(#study-halo)" />
      <circle cx="500" cy="104" r="36" fill="#fff3cf" />
      <g fill="#ffdbcd" opacity=".62">
        <path d="M304 72q47-2 58-9 18-7 35 1l50 6zm221 19q17-2 35-11 19-6 51-2v10zM392 111l45-5q22-6 44 1l30 3z" />
      </g>
      <g fill="none" stroke="#484a50" strokeWidth="1.7" strokeLinecap="round">
        <path d="M405 57q6 0 9 5 2-6 8-7m8-13q5 0 7 4 2-5 7-6m-67 43q5-1 8 3 2-4 7-5" />
      </g>
      <path
        fill="#a09991"
        d="m255 164 142-56 28 18 16-5 34 16 15-7 28-13 26 9 86-49v114H255z"
      />
      <path
        fill="#777a7f"
        d="m214 196 156-80 78 37 32 5 46-15 42-29 15 4 27-15v93z"
      />
      <path
        fill="#5c6066"
        d="M269 177l55-58 60 17 27 22 49 18 63-15 49-23 33-7v67H269z"
      />
      <path fill="url(#study-water)" d="M340 175h260v104H340z" />
      <path
        stroke="#ffdab2"
        opacity=".75"
        strokeLinecap="round"
        fill="none"
        d="M484 179h36m-44 4h29m-9 4h34m-44 5h20m-36 6h23m8 0h18m-37 7h29m-85-21h16m-6 11h31m-65 12h42m10 6h14"
      />
      <path
        fill="#494d53"
        d="m285 159 61-13 41 14 11-2 44 22-90 8-55 12zM504 183l45-21 34-3 20-14v39z"
      />
      <g fill="#393d42">
        <use href="#study-grove" transform="translate(512 171) scale(.56)" />
        <use href="#study-grove" transform="translate(546 155) scale(.8)" />
        <path d="m406 243 65-26 46-8 15-14 51-12 27-11v83z" />
      </g>
      <g fill="#292c31">
        <use href="#study-grove" transform="translate(527 175) scale(1.15)" />
        <use href="#study-grove" transform="translate(558 120) scale(1.7)" />
        <path d="m240 244 100-22 45 13 65 1 70-9 80-36v93H230z" />
        <path d="m451 233 4-25 25-10 17 12v23z" fill="#535458" />
        <path d="m441 211 13-19h30l19 19h-7l-13-12-11 12z" />
        <path d="M460 198v-11h6v11z" />
        <path fill="#ffd488" d="M456 215h4v6h-4zm6 0h4v6h-4zm18-2h7v13h-7z" />
        <use href="#study-pine" transform="translate(437 170) scale(1.5)" />
        <use href="#study-pine" transform="translate(510 183) scale(1)" />
      </g>
      <path fill="#202226" d="m315 284 35-32 62-11 44 20 44-7 55-28 48-8v66z" />
      <use
        fill="#202226"
        href="#study-grove"
        transform="translate(545 181) scale(1.6)"
      />
    </svg>
  );
}
