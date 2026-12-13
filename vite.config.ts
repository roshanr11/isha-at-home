import {defineConfig} from 'vite'
import {readFileSync} from 'node:fs'
export default defineConfig({
 plugins:[{
  name:'documentation',
  generateBundle(){
   for(const fileName of ['SPEC.md','research/geo.md','research/isha-tour-MIT.txt','research/terrain.md','research/history.md','data/routes.json','data/landmarks.json','data/geo-sources.json']){
    this.emitFile({type:'asset',fileName,source:readFileSync(fileName)})
   }
   for(const font of ['@fontsource/libre-caslon-display','@fontsource-variable/dm-sans','lucide','three']){
    this.emitFile({type:'asset',fileName:'licenses/'+font.split('/').at(-1)+'.txt',source:readFileSync('node_modules/'+font+'/LICENSE')})
   }
  }
 }],
 build:{chunkSizeWarningLimit:1400}
})
