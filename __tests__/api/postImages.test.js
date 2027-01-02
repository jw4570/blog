/** @jest-environment node */
import handler from '@/pages/api/post-images'
import { fetchGlobalAllData, getPostBlocks } from '@/lib/db/SiteDataApi'
jest.mock('@/lib/db/SiteDataApi', () => ({ fetchGlobalAllData: jest.fn(), getPostBlocks: jest.fn() }))
jest.mock('@/lib/server/postImages', () => ({ collectPostImages: () => ['https://images.example/photo.jpg'] }))
const id = '3ff7633d-9bef-812e-a9cf-e7ff4cf3064e'
const response = () => { const res = { setHeader: jest.fn(), status: jest.fn(), json: jest.fn() }; res.status.mockReturnValue(res); return res }
beforeEach(() => jest.clearAllMocks())

it.each([{ status: 'Invisible' }, { status: 'Private' }, { status: 'Published', password: 'hash' }])('does not expose images from restricted posts: %j', async fields => {
  fetchGlobalAllData.mockResolvedValue({ allPages: [{ id, type: 'Post', ...fields }] })
  const res = response()
  await handler({ method: 'GET', query: { id } }, res)
  expect(res.status).toHaveBeenCalledWith(404)
  expect(getPostBlocks).not.toHaveBeenCalled()
})

it('returns only preview URLs for a public article', async () => {
  fetchGlobalAllData.mockResolvedValue({ allPages: [{ id, type: 'Post', status: 'Published', lastEditedDate: 'version' }] })
  getPostBlocks.mockResolvedValue({ block: {} })
  const res = response()
  await handler({ method: 'GET', query: { id } }, res)
  expect(getPostBlocks).toHaveBeenCalledWith(id, 'post-images', { cacheVersion: 'version' })
  expect(res.json).toHaveBeenCalledWith({ images: ['https://images.example/photo.jpg'] })
})
