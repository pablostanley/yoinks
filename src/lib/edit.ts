/**
 * Cursor math for the single-line editor.
 *
 * Positions are indexes into a JS string, which counts UTF-16 code units. A
 * character outside the BMP (an emoji, some CJK) is two units, so moving or
 * deleting by one unit can land between its halves and leave a lone surrogate
 * behind: it renders as a replacement glyph and no later edit can repair it.
 * Everything here moves whole code points instead.
 */

const isHigh = (unit: number): boolean => unit >= 0xd800 && unit <= 0xdbff
const isLow = (unit: number): boolean => unit >= 0xdc00 && unit <= 0xdfff
const clamp = (text: string, at: number): number => Math.max(0, Math.min(text.length, at))

/** One code point left of `at`; a stale position inside a pair goes to its start. */
export function stepLeft(text: string, at: number): number {
  const i = clamp(text, at)
  if (i === 0) return 0
  if (isLow(text.charCodeAt(i)) && isHigh(text.charCodeAt(i - 1))) return i - 1
  if (isLow(text.charCodeAt(i - 1)) && i >= 2 && isHigh(text.charCodeAt(i - 2))) return i - 2
  return i - 1
}

/** One code point right of `at`; a stale position inside a pair goes to its end. */
export function stepRight(text: string, at: number): number {
  const i = clamp(text, at)
  if (i >= text.length) return text.length
  if (isLow(text.charCodeAt(i)) && isHigh(text.charCodeAt(i - 1))) return i + 1
  if (isHigh(text.charCodeAt(i)) && isLow(text.charCodeAt(i + 1))) return i + 2
  return i + 1
}

/** The code point before `at`, removed; `at` is where the cursor ends up. */
export function deleteBefore(text: string, at: number): {text: string; at: number} {
  const i = clamp(text, at)
  if (i === 0) return {text, at: i}
  const start = stepLeft(text, i)
  // A position inside a pair deletes the whole code point it sits in.
  const end = isLow(text.charCodeAt(i)) && isHigh(text.charCodeAt(i - 1)) ? i + 1 : i
  return {text: text.slice(0, start) + text.slice(end), at: start}
}

/** The code point at `at`, removed; the cursor does not move. */
export function deleteAt(text: string, at: number): {text: string; at: number} {
  const i = clamp(text, at)
  if (i >= text.length) return {text, at: i}
  const end = stepRight(text, i)
  const start = isLow(text.charCodeAt(i)) && isHigh(text.charCodeAt(i - 1)) ? i - 1 : i
  return {text: text.slice(0, start) + text.slice(end), at: start}
}

const isWord = (char: string | undefined): boolean => char !== undefined && /\w/.test(char)

/** Start of the word (or run of punctuation) before `at`. */
export function wordLeft(text: string, at: number): number {
  let i = clamp(text, at)
  while (i > 0 && !isWord(text[i - 1])) i--
  while (i > 0 && isWord(text[i - 1])) i--
  return i
}

/** End of the word (or run of punctuation) after `at`. */
export function wordRight(text: string, at: number): number {
  let i = clamp(text, at)
  while (i < text.length && !isWord(text[i])) i++
  while (i < text.length && isWord(text[i])) i++
  return i
}
