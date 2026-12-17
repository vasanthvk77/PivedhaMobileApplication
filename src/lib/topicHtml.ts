import katex from 'katex';
import { colors } from '../theme';

const decode = (s: string) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const ATTRS = `(?:"[^"]*"|'[^']*'|[^'">])*`;
const MATH = new RegExp(`<(span|div)\\b(${ATTRS})>[^<]*</\\1>`, 'g');

/** Formulas are drawn as MathML here, so the page needs no script, no font download and no network. */
function drawFormulas(html: string) {
  return html.replace(MATH, (whole, tag, attrs) => {
    const type = /data-type="(inline|block)-math"/.exec(attrs)?.[1];
    if (!type) return whole;
    const latex = decode(/data-latex="([^"]*)"/.exec(attrs)?.[1] || '');
    let out = escape(latex);
    try {
      out = katex.renderToString(latex, { output: 'mathml', throwOnError: false, trust: false, strict: 'ignore', displayMode: type === 'block' });
    } catch { /* keep the plain formula text */ }
    return type === 'block' ? `<div class="math">${out}</div>` : `<${tag}>${out}</${tag}>`;
  });
}

/** The server sanitises topic HTML; the page is also shown with JavaScript off and limited by the policy below. */
export function topicPage(contentHtml: string, selectable = true) {
  const body = drawFormulas(contentHtml)
    .replace(/<table/g, '<div class="scroll"><table')
    .replace(/<\/table>/g, '</table></div>');
  return `<!doctype html><html><head><meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; img-src * data:; style-src 'unsafe-inline'">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=3">
<style>
*{box-sizing:border-box}
html{scrollbar-width:none}${selectable ? '' : '*{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}@media print{body{display:none}}'}
body{margin:0;padding:16px 16px 32px;font:16px/1.65 sans-serif;color:${colors.ink};background:#fff;overflow-wrap:break-word}
h1,h2,h3,h4{line-height:1.3;color:${colors.ink};margin:1.4em 0 .5em}h1{font-size:1.4em}h2{font-size:1.25em}h3{font-size:1.1em}
body>:first-child{margin-top:0}
p{margin:0 0 1em}img{max-width:100%;height:auto;border-radius:8px}a{color:${colors.primary}}
ul,ol{padding-left:1.3em}li{margin:.3em 0}li p{margin:0}
blockquote{margin:1em 0;padding:12px 16px;background:${colors.amberSoft};border-radius:12px}blockquote p:last-child{margin:0}
.scroll{overflow-x:auto;margin:1em 0}table{border-collapse:collapse;min-width:100%}td,th{border:1px solid ${colors.border};padding:8px 10px;text-align:left;vertical-align:top}th{background:${colors.primarySoft}}
pre{overflow-x:auto;background:${colors.fill};padding:12px;border-radius:8px}.math{overflow-x:auto;padding:6px 0;text-align:center}
.ct-cols{display:block}.ct-col{width:auto!important;margin-bottom:1em}
</style></head><body>${body}</body></html>`;
}
