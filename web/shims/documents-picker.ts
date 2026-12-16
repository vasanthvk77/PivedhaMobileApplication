import { chooseFile } from './file-input';

export const types = { pdf: 'application/pdf' };
export const errorCodes = { OPERATION_CANCELED: 'OPERATION_CANCELED' };
export const isErrorWithCode = (e: unknown): e is Error & { code: string } => e instanceof Error && 'code' in e;
export async function pick({ type }: { type: string[] }) {
  const f = await chooseFile(type.join(','));
  if (!f) throw Object.assign(new Error('Cancelled'), { code: errorCodes.OPERATION_CANCELED });
  return [{ uri: URL.createObjectURL(f), name: f.name, size: f.size, type: f.type }];
}
export const keepLocalCopy = async ({ files }: { files: { uri: string }[] }) => files.map(f => ({ status: 'success' as const, sourceUri: f.uri, localUri: f.uri }));
