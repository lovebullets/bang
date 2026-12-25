// glass4.js — Liquid Glass 4.0.3 (MIT · github.com/bilalgursen/liquid-glass) 를 React 없는 화면에서 쓰게 묶은 파일
// 엔진(engine · dom-snapshot · glass-layer · glass-adapt · glass-surface)은 원본 그대로 · 이 파일은 붙이는 다리만
//   mount(el) = 이 칸을 유리로 (안에 든 버튼은 그대로) · sweep() = 화면에서 없어진 칸 정리 · sweep(true) = 전부 떼기 (밝게 ↔ 어둡게 바뀔 때 새로 붙이려고)
import { createElement as h } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { createPortal } from 'react-dom'
import { GlassLayer } from './glass-layer'

const roots = new Map<HTMLElement, Root>()
export const ok = (() => { try { const g = document.createElement('canvas').getContext('webgl2'); g?.getExtension('WEBGL_lose_context')?.loseContext(); return !!g } catch (e) { return false } })()
export function mount(el: HTMLElement) {
  if (!ok || roots.has(el)) return
  el.setAttribute('data-glass-host', '')
  const root = createRoot(document.createElement('span'))
  root.render(createPortal(h(GlassLayer, { material: 'clear', surface: 'hybrid', pull: false } as any), el))
  roots.set(el, root)
}
export function sweep(all?: boolean) {
  roots.forEach((root, el) => {
    if (!all && el.isConnected) return
    root.unmount(); roots.delete(el)
    ;['data-glass-host', 'data-glass-ready', 'data-glass-tone'].forEach(a => el.removeAttribute(a))
  })
}
