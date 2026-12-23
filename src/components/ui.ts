export function element<T extends HTMLElement = HTMLElement>(selector: string) {
  const result = document.querySelector<T>(selector)
  if (!result) throw new Error(`Missing element: ${selector}`)
  return result
}

export const check = '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24"><path d="m4 12 5 5L20 6"/></svg>'
export const swipe = `<svg class="icon" aria-hidden="true" viewBox="0 0 24 24">
  <path d="M7 12H2l3-3m-3 3 3 3m12-3h5l-3-3m3 3-3 3M10 5v14m4-14v14"/>
</svg>`
