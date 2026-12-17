/** The browser's own PDF viewer, without its download and print buttons. */
export default function Pdf({ source }: { source: { uri: string } }) {
  return <iframe title="PDF" src={`${source.uri}#toolbar=0&navpanes=0`} style={{ flex: 1 }} />;
}
