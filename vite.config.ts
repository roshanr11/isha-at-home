import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
export default defineConfig({
  plugins: [
    {
      name: 'documentation',
      generateBundle() {
        for (const fileName of [
          'SPEC.md',
          ...readdirSync('research')
            .filter((n) => /\.(md|txt)$/.test(n))
            .map((n) => 'research/' + n),
          ...[
            'routes',
            'plan',
            'landmarks',
            'geo-sources',
            'osm-sample',
            'versions',
            'source-index',
            'timeline',
            'daily',
            'assets',
          ].map((n) => 'data/' + n + '.json'),
        ]) {
          this.emitFile({ type: 'asset', fileName, source: readFileSync(fileName) })
        }
        for (const font of [
          '@fontsource/libre-caslon-display',
          '@fontsource-variable/dm-sans',
          'lucide',
          'three',
        ]) {
          this.emitFile({
            type: 'asset',
            fileName: 'licenses/' + font.split('/').at(-1) + '.txt',
            source: readFileSync('node_modules/' + font + '/LICENSE'),
          })
        }
      },
    },
  ],
  build: { chunkSizeWarningLimit: 1400 },
})
