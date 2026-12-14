import OpenLocationButton from "./OpenLocationButton";

/** Shown instead of data when no delivery location is chosen: stock, slots and prices depend on the store. */
export default function LocationRequired({ title, text, headingLevel = 2 }: { title: string; text: string; headingLevel?: 1 | 2 }) {
  const H = headingLevel === 1 ? "h1" : "h2";
  return (
    <section className="card pad" style={{ textAlign: "center", padding: "40px 20px" }}>
      <H style={{ fontSize: 30 }}>{title}</H>
      <p className="muted" style={{ margin: "10px auto 18px", maxWidth: 520 }}>{text}</p>
      <OpenLocationButton />
    </section>
  );
}
