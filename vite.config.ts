import { defineConfig } from 'vite'
import { readFileSync, readdirSync } from 'node:fs'
export default defineConfig({
  server:{watch:{ignored:['**/.cache/**','**/release/**']}},
  plugins: [
    {
      name: 'documentation',
      generateBundle() {
        for (const fileName of [
          'SPEC.md',
          ...readdirSync('research')
            .filter((n) => /\.(md|txt|svg)$/.test(n))
            .map((n) => 'research/' + n),
          ...readdirSync('data')
            .filter((n) => n.endsWith('.json'))
            .map((n) => 'data/' + n),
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
