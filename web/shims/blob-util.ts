import { dataUrl } from './file-input';

export default {
  fs: {
    async readFile(uri: string) {
      // a chosen file is only held until the page is reloaded
      const blob = await fetch(uri).then(r => r.blob()).catch(() => { throw new Error('Your PDF is no longer loaded. Remove it, choose it again and submit.'); });
      return (await dataUrl(blob)).split(',')[1];
    },
  },
};
