/**
 * Lightweight, XSS-safe JSON syntax highlighter using the editorial palette.
 */
const TOKEN_REGEX =
  /("(?:\\u[a-fA-F0-9]{4}|\\[^u]|[^\\"])*"(\s*:)?|\b(?:true|false|null)\b|-?\d+(?:\.\d*)?(?:[eE][+-]?\d+)?)/g;

export function highlightJson(jsonText) {
  if (!jsonText) return null;

  const nodes = [];
  let lastIndex = 0;
  let match;
  let keyCounter = 0;

  TOKEN_REGEX.lastIndex = 0;
  while ((match = TOKEN_REGEX.exec(jsonText)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(jsonText.slice(lastIndex, match.index));
    }

    const token = match[0];
    let className = "text-ink";

    if (/^"/.test(token)) {
      if (/:$/.test(token)) {
        // Object key
        className = "font-medium text-[#2c4a5e]";
      } else {
        // String value
        className = "text-[#a8553b]";
      }
    } else if (/^(true|false)$/.test(token)) {
      className = "font-semibold text-[#7a5a2c]";
    } else if (token === "null") {
      className = "italic text-muted";
    } else {
      // Number
      className = "font-semibold text-[#5c5144]";
    }

    nodes.push(
      <span key={keyCounter++} className={className}>
        {token}
      </span>
    );

    lastIndex = match.index + token.length;
  }

  if (lastIndex < jsonText.length) {
    nodes.push(jsonText.slice(lastIndex));
  }

  return nodes;
}
