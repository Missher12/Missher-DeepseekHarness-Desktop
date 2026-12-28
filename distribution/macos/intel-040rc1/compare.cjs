const {getRawHeader}=require('./source/node_modules/.pnpm/node_modules/@electron/asar')
const {join}=require('node:path')
const assert=require('node:assert/strict')
const {readFileSync}=require('node:fs')
function getFiles(app) {
 const dict=new Map()
 const archive=join(app,'Contents/Resources/app.asar')
 function collect(entries,base=''){
   for(const [name,node] of Object.entries(entries)){
     const key=base+name
     if(node.files)collect(node.files,key+'/')
     else {
       assert.ok(node.integrity?.hash,key)
       dict.set(key,node.integrity.hash)
     }
   }
 }
 collect(getRawHeader(archive).header.files)
 return dict
}
const apps=process.argv.slice(2)
const a=getFiles(apps[0]),b=getFiles(apps[1])
assert.equal(a.size,b.size)
const changes=[...a.keys()].filter(key=>a.get(key)!==b.get(key)).sort()
console.log('compared',a.size,'archive files','differences',changes.slice(0,8))
assert.deepEqual(changes,['lib/main.js','package.json'])
