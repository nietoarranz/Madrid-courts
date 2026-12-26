import { createRequire } from 'node:module'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const require = createRequire(process.env.GRID_DEPENDENCIES
  ? resolve(process.env.GRID_DEPENDENCIES, 'package.json')
  : import.meta.url)

export default {
  root,
  resolve: {
    alias: [
      { find: /^react-dom\/client$/, replacement: require.resolve('react-dom/client') },
      { find: /^react-dom$/, replacement: require.resolve('react-dom') },
      { find: /^react\/jsx-runtime$/, replacement: require.resolve('react/jsx-runtime') },
      { find: /^react$/, replacement: require.resolve('react') }
    ]
  },
  define: { 'process.env.NODE_ENV': JSON.stringify('production') },
  build: {
    outDir: resolve(root, '../vendor'),
    emptyOutDir: false,
    lib: { entry: resolve(root, 'gallery.jsx'), name: 'PistasGallery', formats: ['iife'], fileName: () => 'thiings-gallery.js' }
  }
}
