import { memo } from "react";

// A projected trefoil, drawn back to front so each crossing has a continuous
// contour. The section lines are generated once, independent of page state.
function point(t) {
  return [
    Math.sin(t) + 2 * Math.sin(2 * t),
    Math.cos(t) - 2 * Math.cos(2 * t),
    -Math.sin(3 * t),
  ];
}
function cross([a, b, c], [x, y, z]) {
  const v = [b * z - c * y, c * x - a * z, a * y - b * x];
  return v.map((n) => n / Math.hypot(...v));
}
const tau = 2 * Math.PI;
function ring(t) {
  const center = point(t);
  const ahead = point(t + 0.001);
  const tangent = center.map((v, i) => ahead[i] - v);
  const normal = cross(tangent, [0, 0, 1]);
  const other = cross(tangent, normal);
  const pts = Array.from({ length: 25 }, (_, k) => {
    const theta = (k * tau) / 24;
    const [x, y, z] = center.map(
      (v, i) =>
        v + 0.52 * (normal[i] * Math.cos(theta) + other[i] * Math.sin(theta)),
    );
    return [
      (256 + 36 * x + 7 * y).toFixed(1),
      (108 + 27 * y - 5 * x - 7 * z).toFixed(1),
    ].join(" ");
  });
  return { pts, depth: center[2] };
}
const rings = Array.from({ length: 132 }, (_, i) => {
  const a = ring((i * tau) / 132);
  const b = ring(((i + 1) * tau) / 132);
  const seams = a.pts
    .map((p, j) => (j % 3 === 0 ? "M" + p + "L" + b.pts[j] : ""))
    .join("");
  return {
    depth: (a.depth + b.depth) / 2,
    d: "M" + a.pts.join("L") + "Z",
    seams,
  };
}).sort((a, b) => a.depth - b.depth);

function Leaf() {
  return (
    <g strokeLinejoin="round">
      <path
        d="M257 226 Q194 181 101 206L37 258Q150 245 244 298Q251 302 257 301Z"
        fill="var(--binding)"
        strokeWidth="2.4"
      />
      <path
        d="M257 225Q195 179 104 201L47 252Q151 240 251 290L257 290Z"
        fill="var(--paper)"
        strokeWidth="1.5"
      />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            (49 + i * 1.3) +
            " " +
            (250 - i * 2.25) +
            " Q151 " +
            (238 - i * 2.6) +
            " 253 " +
            (289 - i * 2.4)
          }
          strokeWidth={i % 2 ? 0.6 : 0.9}
        />
      ))}
      <path
        d="M256 226Q193 174 110 192L56 233Q161 222 256 275Z"
        fill="var(--paper)"
        strokeWidth="1.5"
      />
      <path
        d="M256 227Q214 173 119 183L66 224Q184 215 256 275Z"
        fill="var(--page)"
        strokeWidth="1.5"
      />
      <path
        d="M256 227Q214 178 134 174L85 209Q179 208 256 275Z"
        fill="var(--paper)"
        strokeWidth="1.7"
      />
      {Array.from({ length: 9 }, (_, i) => (
        <path
          key={i}
          d={
            "M" +
            (144 - i * 4.2) +
            " " +
            (183 + i * 2.55) +
            "q" +
            (52 + i * 1.5) +
            " 3 " +
            (88 + i * 0.6) +
            " " +
            (29 + i * 1.37)
          }
          opacity=".65"
          strokeWidth={i % 4 === 1 ? 1.35 : 0.7}
        />
      ))}
      <path
        d="M244 291Q205 250 131 239M245 293Q181 251 97 247M245 287Q211 252 139 231"
        strokeWidth=".75"
      />
    </g>
  );
}

export default memo(function Folio() {
  return (
    <svg
      viewBox="0 0 512 330"
      className="folio"
      aria-hidden="true"
      fill="none"
      stroke="currentColor"
      focusable="false"
    >
      <g strokeWidth=".95" opacity=".63">
        <ellipse
          cx="256"
          cy="110"
          rx="197"
          ry="56"
          transform="rotate(-13 256 110)"
          strokeDasharray="3 5"
        />
        <path
          d="M256 6V292M71 110H438M123 177 387 35M139 48 390 164"
          strokeDasharray="2 5"
        />
        <circle cx="256" cy="109" r="99" strokeDasharray="1 4" />
        <path d="M159 78a102 102 0 0 1 87-70m108 76a105 105 0 0 1-28 104" />
        <path d="M113 60h14m-7-7v14M404 142h12m-6-6v12m-340-27h10m-5-5v10" />
      </g>
      <g fill="var(--foil)" stroke="none">
        <circle cx="391" cy="40" r="6.5" />
        <circle cx="109" cy="167" r="3.6" />
        <path d="M146 104q1 11 11 12-10 1-11 12-1-11-11-12 10-1 11-12M372 99q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8" />
      </g>
      <g fill="var(--paper)" strokeWidth="1.1">
        {rings.map(({ d, seams }, i) => (
          <g key={i}>
            <path d={d} />
            <path d={seams} fill="none" strokeWidth=".75" />
          </g>
        ))}
      </g>
      <g opacity=".38" strokeWidth=".8">
        {Array.from({ length: 14 }, (_, i) => (
          <path
            key={i}
            d={
              "M" + (22 + i * 13) + " " + (266 + i * 3.4) + "h" + (468 - i * 26)
            }
          />
        ))}
      </g>
      <Leaf />
      <g transform="translate(512 0) scale(-1 1)">
        <Leaf />
      </g>
      <path d="M242 287q14 6 28 0l-2 12q-12 8-24 0Z" fill="var(--binding)" />
      <path d="M256 227v48" strokeWidth="1.5" />
      <path
        d="M329 228q-23 10-27 22l9 67 10-13 14 5-14-61q-1-9 26-25Z"
        stroke="var(--foil)"
        fill="var(--foil)"
      />
      <path
        d="M331 229q-19 8-17 21l13 53"
        stroke="var(--paper)"
        strokeWidth="1"
        opacity=".55"
      />
    </svg>
  );
});
