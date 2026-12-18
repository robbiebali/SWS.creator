// One atomic document for the small pilot catalogue. Keep this adapter replaceable.
export const schema = `CREATE TABLE IF NOT EXISTS studio (
  id INTEGER PRIMARY KEY CHECK(id=1), version INTEGER NOT NULL, data TEXT NOT NULL
)`

export function storage(db) {
  return {
    async load() {
      const row = await db.prepare('SELECT data FROM studio WHERE id=1').first()
      return row ? JSON.parse(row.data) : null
    },
    async save(previous, next) {
      if (next.version !== previous+1) throw new Error('Unexpected revision')
      const data = JSON.stringify(next)
      if (new TextEncoder().encode(data).length > 1800000) throw new Error('Pilot capacity reached')
      const result = previous === 0
        ? await db.prepare('INSERT OR IGNORE INTO studio VALUES(1,?,?)').bind(next.version,data).run()
        : await db.prepare('UPDATE studio SET version=?, data=? WHERE id=1 AND version=?').bind(next.version,data,previous).run()
      return result.meta.changes === 1
    }
  }
}

export async function hash(data) {
  const bytes = typeof data === 'string' ? new TextEncoder().encode(data) : data
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),x=>x.toString(16).padStart(2,'0')).join('')
}

export function snapshots(renderer, bucket) {
  if (!renderer || !bucket) return undefined
  return async (source,metadata) => {
    // One immutable PDF per share/draft, exact edition and UTC day.
    const sourceHash = await hash(source)
    const identity = [metadata.share,metadata.draft,metadata.revision,metadata.priceRevision,
      metadata.created.slice(0,10),sourceHash]
    const key = 'snapshots/'+await hash(JSON.stringify(identity))+'.pdf'
    const cached = await bucket.get(key)
    if (cached) return cached.arrayBuffer()
    const pdf = await renderer(source)
    const sha256 = await hash(pdf)
    const saved = await bucket.put(key,pdf,{
      onlyIf:{etagDoesNotMatch:'*'},httpMetadata:{contentType:'application/pdf'},
      customMetadata:{...metadata,sourceHash,sha256}
    })
    if (saved) return pdf
    // Concurrent renders must serve the same bytes as the winning write.
    return (await bucket.get(key)).arrayBuffer()
  }
}
