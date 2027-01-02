/** @jest-environment node */
import { collectPostImages } from '@/lib/server/postImages'
jest.mock('@/lib/db/notion/mapImage', () => ({ mapImgUrl: src => src, compressImage: src => src }))
const image = (id, source = `https://images.example/${id}.jpg`) => ({ value: { id, type: 'image', properties: { source: [[source]] } } })

it('collects up to three unique article images in content order', () => {
  const recordMap = { block: {
    root: { value: { id: 'root', type: 'page', content: ['group', 'duplicate', 'three', 'four'] } },
    group: { value: { type: 'callout', content: ['one', 'two'] } },
    one: image('one'), two: image('two'), duplicate: image('duplicate', 'https://images.example/one.jpg'),
    three: image('three'), four: image('four'), unrelated: image('unrelated')
  } }
  expect(collectPostImages(recordMap, 'root')).toEqual(['one', 'two', 'three'].map(id => `https://images.example/${id}.jpg`))
})

it('does not read images from linked subpages or cyclic content', () => {
  const recordMap = { block: {
    root: { value: { type: 'page', content: ['child', 'loop'] } },
    child: { value: { type: 'page', content: ['hidden'] } },
    loop: { value: { type: 'callout', content: ['root'] } }, hidden: image('hidden')
  } }
  expect(collectPostImages(recordMap, 'root')).toEqual([])
})
