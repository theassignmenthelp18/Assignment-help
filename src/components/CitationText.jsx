// Renders a formatted reference, with italic parts where the style needs them.
export default function CitationText({ parts = [] }) {
  return (
    <>
      {parts.map((p, i) =>
        p.italic ? (
          // eslint-disable-next-line react/no-array-index-key
          <em key={i}>{p.text}</em>
        ) : (
          // eslint-disable-next-line react/no-array-index-key
          <span key={i}>{p.text}</span>
        )
      )}
    </>
  );
}
