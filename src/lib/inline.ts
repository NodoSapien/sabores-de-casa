function escapeHtml(text: string): string {
  return text
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;');
}

/**
 * Renderiza el énfasis mínimo de Markdown (**fuerte** y *cursiva*)
 * presente en los textos cortos del frontmatter (`clave`, `note`).
 * Escapa todo lo demás para poder usarlo con `set:html` sin riesgo.
 */
export function renderInlineMarkdown(text: string): string {
  return escapeHtml(text)
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');
}
