// The "EA" monogram from the brand toolkit poster: the circle and the letter outlines, copied as paths in the
// poster's own coordinates, so the mark needs no display font file.
const MONOGRAM_VIEWBOX = "358.5 390 90 90";
const MONOGRAM_E =
  "M 2.605 0 L 2.605 -26.25 L 19.305 -26.25 L 19.305 -22.156 L 7.109 -22.156 L 7.109 -15.27 L 18.254 -15.27 L 18.254 -11.18 L 7.109 -11.18 L 7.109 -4.094 L 19.516 -4.094 L 19.516 0 Z";
const MONOGRAM_A =
  "M 0.742 0 L 7.938 -26.25 L 15.801 -26.25 L 22.996 0 L 18.348 0 L 16.777 -5.984 L 6.957 -5.984 L 5.387 0 Z M 8.035 -10.141 L 15.703 -10.141 L 12.188 -23.434 L 11.551 -23.434 Z";

/** The "EA" poster monogram as inline SVG paths (no display font file). */
export function Monogram() {
  return (
    <svg
      className="size-9"
      viewBox={MONOGRAM_VIEWBOX}
      aria-hidden="true"
      focusable="false"
      data-enter="pop"
    >
      <circle className="fill-foreground" cx="403.5" cy="435" r="45" />
      <path className="fill-background" d={MONOGRAM_E} transform="translate(381.375 447.75)" />
      <path className="fill-background" d={MONOGRAM_A} transform="translate(401.485 447.75)" />
    </svg>
  );
}
