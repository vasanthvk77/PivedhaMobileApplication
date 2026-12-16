import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const shim = name => fileURLToPath(new URL(`./shims/${name}`, import.meta.url));

// browser versions of library files (*.web.js) come first
const extensions = ['.web.tsx', '.web.ts', '.web.jsx', '.web.js', '.tsx', '.ts', '.jsx', '.mjs', '.js', '.json'];

// Runs the same app in a browser. Phone-only libraries are swapped for the files in web/shims.
export default defineConfig(({ command }) => ({
  root: fileURLToPath(new URL('.', import.meta.url)),
  plugins: [react()],
  define: { __DEV__: JSON.stringify(command === 'serve'), global: 'globalThis' },
  resolve: {
    extensions,
    alias: [
      { find: /^react-native$/, replacement: shim('react-native.ts') },
      { find: 'react-native-webview', replacement: shim('webview.tsx') },
      { find: 'react-native-pdf', replacement: shim('pdf.tsx') },
      { find: 'react-native-keychain', replacement: shim('keychain.ts') },
      { find: 'react-native-image-picker', replacement: shim('image-picker.ts') },
      { find: 'react-native-blob-util', replacement: shim('blob-util.ts') },
      { find: 'react-native-razorpay', replacement: shim('razorpay.ts') },
      { find: '@react-native-documents/picker', replacement: shim('documents-picker.ts') },
      { find: '@react-native-async-storage/async-storage', replacement: shim('async-storage.ts') },
      { find: '@react-native-clipboard/clipboard', replacement: shim('clipboard.ts') },
      { find: '@react-native-google-signin/google-signin', replacement: shim('google-signin.ts') },
    ],
  },
  optimizeDeps: { rolldownOptions: { resolve: { extensions } } },
  // The backend only accepts browser calls from localhost:3000 and 3001, so /backend passes them on under an accepted address.
  server: {
    port: 3002, strictPort: true, fs: { allow: ['..'] },
    proxy: {
      '/backend': {
        target: 'http://localhost:8083', changeOrigin: true, ws: true,
        headers: { origin: 'http://localhost:3001' }, rewrite: path => path.replace(/^\/backend/, ''),
      },
    },
  },
  build: { outDir: 'dist', emptyOutDir: true },
}));
