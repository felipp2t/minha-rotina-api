// Builds an ILIKE "contains" pattern, escaping LIKE wildcards typed by the client.
export function containsPattern(text: string) {
  return `%${text.replace(/[\\%_]/g, '\\$&')}%`
}
