import { useEffect, useState, type AnchorHTMLAttributes } from 'react'

export interface Route {
  segments: string[]
  query: URLSearchParams
}

export function parsePath(raw: string): Route {
  const [path, qs = ''] = raw.replace(/^#/, '').split('?')
  return { segments: path.split('/').filter(Boolean), query: new URLSearchParams(qs) }
}

const current = () => window.location.hash.replace(/^#/, '') || '/'

export function useRoute(): Route {
  const [raw, setRaw] = useState(current())
  useEffect(() => {
    const h = () => {
      setRaw(current())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', h)
    return () => window.removeEventListener('hashchange', h)
  }, [])
  return parsePath(raw)
}

export function go(path: string) {
  window.location.hash = path
}

export function Link({ to, ...rest }: { to: string } & AnchorHTMLAttributes<HTMLAnchorElement>) {
  return <a href={`#${to}`} {...rest} />
}
