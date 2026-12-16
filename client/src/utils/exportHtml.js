/**
 * Saves the rendered portfolio as one self-contained HTML file.
 *
 * The portfolio is plain markup styled with Tailwind classes, so the file is
 * the portfolio's HTML plus the page's CSS rules copied inline. It needs no
 * server and no JavaScript, so it can be hosted anywhere (GitHub Pages, Netlify...).
 */
export function buildPortfolioHtml(element, name) {
  const css = [...document.styleSheets]
    .map((sheet) => {
      try {
        return [...sheet.cssRules].map((r) => r.cssText).join('\n');
      } catch {
        return ''; // stylesheets from other origins (e.g. Google Fonts) can't be read; linked below instead
      }
    })
    .join('\n');

  const title = name ? `${name} | Portfolio` : 'Portfolio';
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet">
<style>
${css}
</style>
</head>
<body>
${element.outerHTML}
</body>
</html>`;
}

export function downloadPortfolio(element, name) {
  const html = buildPortfolioHtml(element, name);
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${slugify(name) || 'portfolio'}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

const slugify = (s) =>
  (s ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
