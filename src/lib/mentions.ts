/**
 * Utility functions for parsing and handling @mentions in comments
 */

/**
 * Extract all @mentions from text
 * Returns array of usernames (without @)
 */
export function extractMentions(text: string): string[] {
  // Match @username (letters, numbers, underscores, 3-20 chars)
  const mentionRegex = /@([a-zA-Z0-9_]{3,20})/g;
  const matches = text.matchAll(mentionRegex);

  // Remove duplicates
  const usernames = new Set<string>();
  for (const match of matches) {
    usernames.add(match[1].toLowerCase());
  }

  return Array.from(usernames);
}

/**
 * Highlight @mentions in text for display
 * Returns array of text segments with mention flags
 */
export function parseMentionsForDisplay(text: string): Array<{ text: string; isMention: boolean }> {
  const mentionRegex = /(@[a-zA-Z0-9_]{3,20})/g;
  const parts: Array<{ text: string; isMention: boolean }> = [];

  let lastIndex = 0;
  let match;

  while ((match = mentionRegex.exec(text)) !== null) {
    // Add text before mention
    if (match.index > lastIndex) {
      parts.push({
        text: text.substring(lastIndex, match.index),
        isMention: false,
      });
    }

    // Add mention
    parts.push({
      text: match[0],
      isMention: true,
    });

    lastIndex = match.index + match[0].length;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push({
      text: text.substring(lastIndex),
      isMention: false,
    });
  }

  return parts.length > 0 ? parts : [{ text, isMention: false }];
}
