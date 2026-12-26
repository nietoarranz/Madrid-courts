const test=require('node:test')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const path=require('node:path')
const storage=new Map()
const context=vm.createContext({
 window:{dispatchEvent(){}}, document:{documentElement:{}},location:{pathname:'/estadisticas.html'},
 localStorage:{getItem:key=>storage.get(key),setItem:(key,value)=>storage.set(key,value)},
 Event:class {},console
})
for(const file of ['datos.js','atributos.js','ajustes-publicados.js','catalogo.js','explorar.js','i18n.js','copy.js']){
 vm.runInContext(fs.readFileSync(path.join(__dirname,file),'utf8'),context,{filename:file})
}
const I=context.window.courtsI18n
test('interface dictionaries have matching keys',()=>{
 assert.deepEqual(Object.keys(I.dictionaries['en-GB']).sort(),Object.keys(I.dictionaries['es-ES']).sort())
})
test('published categories have English and Spanish labels',()=>{
 for(const field of ['sp','color','s','tipo','l','a']){
  const values=vm.runInContext('window.pistasGalleryPhotos.flatMap(p=>p.'+field+')',context)
  for(const value of new Set(values)){
   assert.ok(Object.hasOwn(context.window.courtsCopy.labels,value),field+': '+value)
  }
 }
})
test('locale formatting and persistence',()=>{
 assert.equal(I.lang,'en-GB')
 assert.equal(I.number(4125),'4,125')
 I.toggle()
 assert.equal(I.number(4125),'4.125')
 assert.equal(I.number(24.5),'24,5')
 assert.equal(context.document.documentElement.lang,'es-ES')
 assert.equal(storage.get('madrid-courts:language'),'es-ES')
 I.toggle()
 assert.equal(I.lang,'en-GB')
})
