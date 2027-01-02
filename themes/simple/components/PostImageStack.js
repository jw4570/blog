import { useEffect, useRef, useState } from 'react'

const pending = new Map()
function loadImages(id, version) {
  const key = `${id}:${version || ''}`
  if (!pending.has(key)) {
    if (pending.size > 100) pending.delete(pending.keys().next().value)
    pending.set(key, fetch(`/api/post-images?id=${encodeURIComponent(id)}`)
      .then(res => res.ok ? res.json() : { images: [] })
      .then(data => data.images || [])
      .catch(() => []))
  }
  return pending.get(key)
}

export default function PostImageStack({ post }) {
  const target = useRef(null)
  const [images, setImages] = useState([])
  const [failed, setFailed] = useState([])
  useEffect(() => {
    if (post.password) return
    let active = true
    const load = () => loadImages(post.id, post.lastEditedDate).then(result => {
      if (active) setImages(result.slice(0, 3))
    })
    if (!window.IntersectionObserver) load()
    const observer = window.IntersectionObserver && new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect()
        load()
      }
    }, { rootMargin: '160px' })
    if (observer && target.current) observer.observe(target.current)
    return () => { active = false; observer?.disconnect() }
  }, [post.id, post.lastEditedDate, post.password])
  const visible = images.filter(src => !failed.includes(src))
  return (
    <span ref={target} className={visible.length ? 'journal-photo-stack' : 'journal-photo-anchor'} aria-hidden='true'>
      {visible.map(src => (
        <img key={src} src={src} alt='' width='112' height='88' loading='lazy' decoding='async'
          referrerPolicy='no-referrer' onError={() => setFailed(previous => [...previous, src])} />
      ))}
    </span>
  )
}
