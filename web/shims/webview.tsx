type Props = { source: { html: string } };
/** Notes page: shown in a sandbox with scripts off; links open in a new tab. */
export const WebView = ({ source }: Props) => (
  <iframe title="Notes" sandbox="allow-popups allow-popups-to-escape-sandbox" style={{ flex: 1, background: '#fff' }}
    srcDoc={source.html.replace('<head>', '<head><base target="_blank">')} />
);
