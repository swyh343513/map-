import {MeshoptEncoder} from 'meshoptimizer'

// Each exporter view contains one accessor. Keep float positions and normals
// lossless, and use the index sequence codec to preserve exact triangle order.
export async function pack(raw){
  await MeshoptEncoder.ready
  const source=Buffer.from(raw), end=20+source.readUInt32LE(12)
  const doc=JSON.parse(source.subarray(20,end).toString())
  const chunks=[]
  let offset=0
  for(const [i,v] of doc.bufferViews.entries()){
    const a=doc.accessors.find(item=>item.bufferView===i)
    const mode=v.target===34963?'INDICES':'ATTRIBUTES'
    const byteStride=v.byteStride??(a.componentType===5123?2:4)
    const start=end+8+(v.byteOffset??0)
    const bytes=MeshoptEncoder.encodeGltfBuffer(source.subarray(start,start+a.count*byteStride),a.count,byteStride,mode)
    v.buffer=1
    v.extensions={EXT_meshopt_compression:{buffer:0,byteOffset:offset,byteLength:bytes.length,byteStride,count:a.count,mode}}
    const pad=Buffer.alloc((4-bytes.length%4)%4)
    chunks.push(bytes,pad)
    offset+=bytes.length+pad.length
  }
  doc.buffers[0].extensions={EXT_meshopt_compression:{fallback:true}}
  doc.buffers.unshift({byteLength:offset})
  doc.extensionsRequired=['EXT_meshopt_compression']
  doc.extensionsUsed=[...doc.extensionsUsed??[],'EXT_meshopt_compression']
  const json=Buffer.from(JSON.stringify(doc)),size=Math.ceil(json.length/4)*4
  const header=Buffer.alloc(28+size,32)
  source.copy(header,0,0,20)
  header.writeUInt32LE(header.length+offset,8)
  header.writeUInt32LE(size,12)
  json.copy(header,20)
  header.writeUInt32LE(offset,20+size)
  header.writeUInt32LE(0x004e4942,24+size)
  return Buffer.concat([header,...chunks])
}
