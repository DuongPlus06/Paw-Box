export async function* readEvents(body) {
  const reader = body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  try {
    while (true) {
      const { value, done } = await reader.read()
      buffer += done ? decoder.decode() : decoder.decode(value, { stream: true })
      buffer = buffer.replace(/\r\n/g, '\n')
      let boundary
      while ((boundary = buffer.indexOf('\n\n')) >= 0) {
        const event = buffer.slice(0, boundary)
        buffer = buffer.slice(boundary + 2)
        const data = event.split('\n').filter(line => line.startsWith('data:')).map(line => line.slice(5).trimStart()).join('\n')
        if (data) yield data
      }
      if (buffer.length > 100000) throw new Error('Stream event too large')
      if (done) break
    }
  } finally {
    await reader.cancel().catch(() => {})
    reader.releaseLock()
  }
}

export function previewAnswer(text) {
  if (!/^\s*\{\s*"in_scope"\s*:\s*true\s*,\s*"answer"\s*:\s*"/.test(text)) return ''
  const start = text.indexOf('"', text.indexOf(':', text.indexOf('"answer"')) + 1) + 1
  let end = start
  while (end < text.length) {
    if (text[end] === '"') break
    if (text[end] === '\\') {
      const length = text[end + 1] === 'u' ? 6 : 2
      if (end + length > text.length) break
      end += length
    } else end++
  }
  try {
    return JSON.parse('"' + text.slice(start, end) + '"')
  } catch {
    return ''
  }
}
