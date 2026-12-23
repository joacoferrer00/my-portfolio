// node scripts/compress.mjs
// blender/out/dome.raw.glb -> public/models/dome.glb (Meshopt; normals kept at 16 bits because the refraction
// shader reads them directly and 8-bit normals show up as rings in the image), light-ratio.png -> WebP.
import { NodeIO } from '@gltf-transform/core'
import { ALL_EXTENSIONS } from '@gltf-transform/extensions'
import { dedup, prune, weld, meshopt } from '@gltf-transform/functions'
import { MeshoptEncoder, MeshoptDecoder } from 'meshoptimizer'
import sharp from 'sharp'
import { statSync, writeFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

await MeshoptEncoder.ready
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder, 'meshopt.decoder': MeshoptDecoder })
const doc = await io.read('blender/out/dome.raw.glb')
await doc.transform(dedup(), prune(), weld(), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 16, quantizeNormal: 16 }))
const glb = await io.writeBinary(doc)
writeFileSync('public/models/dome.glb', glb)
await sharp('blender/out/light-ratio.png').resize(768, 768, { kernel: 'lanczos3' }).webp({ quality: 90, smartSubsample: false }).toFile('public/optics/light-ratio.webp')
const kb = (n) => +(n / 1024).toFixed(1)
console.table([
  { file: 'dome.raw.glb', kB: kb(statSync('blender/out/dome.raw.glb').size) },
  { file: 'dome.glb', kB: kb(glb.length), gzip_kB: kb(gzipSync(glb).length) },
  { file: 'light-ratio.webp', kB: kb(statSync('public/optics/light-ratio.webp').size) },
])
