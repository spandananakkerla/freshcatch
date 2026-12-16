/**
 * A small fish that swims while something is happening, with a word that says what (D-089 feedback).
 * Colours come from the theme (--brand body, --ink eye), so it suits every theme. With reduced motion the fish
 * stays still; the words still tell the story, and screen readers hear only the words.
 */
export default function FishBusy({ label }: { label: string }) {
  return (
    <span className="fishbusy">
      <span className="fb-water" aria-hidden="true">
        <svg className="fb-fish" viewBox="0 0 40 20" width="30" height="15" focusable="false">
          <path className="fb-tail" d="M3 10 L11 4.5 Q10 10 11 15.5 Z" />
          <path className="fb-body" d="M10 10 C14 2.5 25 2.5 31 10 C25 17.5 14 17.5 10 10 Z" />
          <path className="fb-fin" d="M17 5.2 Q20 1.5 24 4.8 Q21 6 17 5.2 Z" />
          <path className="fb-belly" d="M14 12.2 Q21 15.6 29 11.4 Q22 17 14 12.2 Z" />
          <circle className="fb-eye" cx="27" cy="8.6" r="1.5" />
          <circle className="fb-shine" cx="27.5" cy="8.1" r=".5" />
        </svg>
        <i className="fb-bub fb-b1" />
        <i className="fb-bub fb-b2" />
      </span>
      <span className="fb-text">{label}</span>
    </span>
  );
}
