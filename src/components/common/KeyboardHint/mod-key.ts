/** Phím modifier theo hệ điều hành (⌘ trên macOS, Ctrl nơi khác). */
export function modKeyLabel(): string {
  return typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform) ? '⌘' : 'Ctrl';
}
