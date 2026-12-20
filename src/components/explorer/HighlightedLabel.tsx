import { highlightParts } from '../../lib/highlight';

interface Props {
  text: string;
  query: string;
}

/** Renders a sidebar label with the matched search text highlighted. */
export default function HighlightedLabel({ text, query }: Props) {
  const parts = highlightParts(text, query);

  return (
    <>
      {parts.map((part, index) =>
        part.match ? (
          <mark
            key={index}
            class="rounded-sm bg-accent-soft px-0.5 text-accent-text"
          >
            {part.text}
          </mark>
        ) : (
          <span key={index}>{part.text}</span>
        ),
      )}
    </>
  );
}
