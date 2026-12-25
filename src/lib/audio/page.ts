// Safari can report a hidden document even while the selected tab still has focus.
export function isInBackground() {
  return document.hidden && !document.hasFocus()
}

export function bindPageSilence(silence: () => void) {
  function silenceIfHidden() {
    if (document.hidden) silence()
  }

  document.addEventListener('visibilitychange', silenceIfHidden)
  // An already hidden document may only receive blur when leaving the tab.
  window.addEventListener('blur', silenceIfHidden)
  window.addEventListener('pagehide', silence)
}
