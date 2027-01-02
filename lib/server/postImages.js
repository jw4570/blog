import { compressImage, mapImgUrl } from '@/lib/db/notion/mapImage'

const unwrap = entry => entry?.value?.value || entry?.value || entry

// Follow this article's content order; recordMap can also contain unrelated pages.
export function collectPostImages(recordMap, postId, limit = 3) {
  const blocks = new Map(Object.entries(recordMap?.block || {}).map(([id, entry]) => [id.replaceAll('-', ''), unwrap(entry)]))
  const images = []
  const sources = new Set()
  const visited = new Set()
  function visit(id, root = false) {
    const key = String(id).replaceAll('-', '')
    if (visited.has(key) || images.length >= limit) return
    visited.add(key)
    const block = blocks.get(key)
    if (!block || block.alive === false) return
    if (!root && ['page', 'collection_view', 'collection_view_page'].includes(block.type)) return
    if (block.type === 'image') {
      const source = block.properties?.source?.[0]?.[0] || block.format?.display_source
      if (typeof source === 'string' && /^(https?:\/\/|attachment:|\/)/i.test(source) && !sources.has(source)) {
        sources.add(source)
        images.push(compressImage(mapImgUrl(source, block), 320))
      }
    }
    for (const child of block.content || []) visit(child)
  }
  visit(postId, true)
  return images
}
