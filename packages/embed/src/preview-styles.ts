const DOCUMENT_SELECTOR = /(^|[\s,}])(?::root|html|body|main)(?=[\s,{])/g;

export function scopeStylesheet(css: string): string {
  return css.replace(DOCUMENT_SELECTOR, '$1:host');
}

export const PREVIEW_STYLES = `
:host{display:block;position:relative;height:100%;line-height:1.5}
.pv{position:relative;width:100%;height:100%;overflow:hidden;border-radius:12px;background:var(--muted);container-type:inline-size}
.pv .r{position:absolute;right:16px;bottom:16px;left:auto;max-width:calc(100% - 32px)}
.pv .r[data-side=left]{right:auto;left:16px}
.pv .p{position:relative;inset:auto;width:min(340px,calc(100cqw - 32px));height:380px;border-radius:16px}
`;
