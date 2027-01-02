import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
import { normalizePostId } from '@/lib/utils/publicPost'
import { collectPostImages } from '@/lib/server/postImages'

export const config = { maxDuration: 60 }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET')
    return res.status(405).json({ images: [] })
  }
  const id = typeof req.query.id === 'string' ? normalizePostId(req.query.id) : ''
  if (!/^[a-f0-9]{32}$/i.test(id)) return res.status(400).json({ images: [] })
  try {
    const data = await fetchGlobalAllData({ from: 'post-images', includePasswordHashes: true, requireAvailableData: true })
    const post = data.allPages?.find(page => normalizePostId(page.id) === id)
    if (!post || post.type !== 'Post' || post.status !== 'Published' || post.password) {
      return res.status(404).json({ images: [] })
    }
    const blocks = await getPostBlocks(post.id, 'post-images', { cacheVersion: post.lastEditedDate })
    return res.status(200).json({ images: collectPostImages(blocks, post.id) })
  } catch {
    return res.status(503).json({ images: [] })
  }
}
