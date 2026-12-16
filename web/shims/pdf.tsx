/** The browser's own PDF viewer. */
export default function Pdf({ source }: { source: { uri: string } }) {
  return <iframe title="PDF" src={source.uri} style={{ flex: 1 }} />;
}
