/**
 * Convert [n] citation markers in markdown into [n](#cite-n) links,
 * only when n exists in citations, while leaving code blocks and inline code untouched.
 */
export function linkifyCitations(markdown, citations = []) {
  if (!markdown || !Array.isArray(citations) || citations.length === 0) {
    return markdown || ''
  }

  const validNums = new Set(citations.map((c) => Number(c.n)).filter((n) => Number.isFinite(n)))
  if (validNums.size === 0) return markdown

  // Split by fenced code blocks (```...```) or inline code (`...`)
  const parts = markdown.split(/(```[\s\S]*?```|`[^`\n]+`)/g)
  return parts
    .map((part, idx) => {
      // Odd indices are code segments captured by the regex group
      if (idx % 2 === 1) return part
      return part.replace(/\[(\d+)\]/g, (match, numStr) => {
        const n = Number(numStr)
        return validNums.has(n) ? `[${n}](#cite-${n})` : match
      })
    })
    .join('')
}

/**
 * Find the best-effort [start, end] character range in `text` matching `snippet`
 * (normalizing whitespace and trying up to the first ~80 normalized chars).
 */
export function findHighlightRange(text, snippet) {
  if (!text || !snippet) return null

  // Build normalized string of `text` along with a map from normalized index -> original index
  const normChars = []
  const indexMap = []
  let inSpace = false

  for (let i = 0; i < text.length; i += 1) {
    const ch = text[i]
    if (/\s/.test(ch)) {
      if (normChars.length > 0 && !inSpace) {
        normChars.push(' ')
        indexMap.push(i)
        inSpace = true
      }
    } else {
      normChars.push(ch)
      indexMap.push(i)
      inSpace = false
    }
  }
  if (normChars[normChars.length - 1] === ' ') {
    normChars.pop()
    indexMap.pop()
  }

  const normText = normChars.join('')
  const normTextLower = normText.toLowerCase()
  const normSnippet = snippet.replace(/\s+/g, ' ').trim()
  if (!normSnippet) return null

  const lengthsToTry = [80, 50, 30]
  for (const maxLen of lengthsToTry) {
    const needle = normSnippet.slice(0, maxLen).trim()
    if (needle.length < 8 && normSnippet.length >= 8) continue

    let pos = normText.indexOf(needle)
    if (pos === -1) {
      pos = normTextLower.indexOf(needle.toLowerCase())
    }
    if (pos !== -1) {
      const start = indexMap[pos]
      const endNormIdx = pos + needle.length - 1
      const end = (indexMap[endNormIdx] ?? start) + 1
      return { start, end }
    }
  }

  return null
}
