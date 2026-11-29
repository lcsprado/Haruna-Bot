import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../web/'+name,import.meta.url),'utf8')
test('PWA shell version, cache, app and HTML use the same asset release',()=>{
 const {assetVersion}=JSON.parse(read('version.json'))
 assert.match(assetVersion,/^alpha-web-reboot-/)
 const suffix=assetVersion.replace('alpha-web-reboot-','')
 assert.ok(read('sw.js').includes("const CACHE='alpha-rpg-pwa-"+suffix+"'"))
 assert.ok(read('app.js').includes("const WEB_ASSET_ID='"+assetVersion+"'"))
 for(const asset of ['app.js','styles.css'])assert.ok(read('index.html').includes('/'+asset+'?v='+suffix))
})
