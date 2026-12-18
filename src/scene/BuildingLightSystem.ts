import { Color,MeshStandardMaterial } from 'three'
import { lighting } from './LightingConfig'

// Patch only glass. For merged and instanced meshes identify panes from the
// original colour attribute, before lighting and tone mapping.
export function illuminate(m:MeshStandardMaterial,phase:{value:number},kind:keyof typeof lighting.occupancy){
 const probability=lighting.occupancy[kind]
 const mask=kind==='dorm'?'distance(instanceColor,vec3('+new Color('#648b91').toArray().join(',')+'))<.001':
  m.vertexColors?'distance(color.rgb,vec3('+new Color('#547f88').toArray().join(',')+'))<.001':'true'
 m.customProgramCacheKey=()=>kind+mask
 m.onBeforeCompile=shader=>{
  shader.uniforms.night=phase
  shader.vertexShader='varying vec3 room;\nvarying float pane;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    pane=${mask}?1.:0.;
    room=position;
    #ifdef USE_INSTANCING
      room=instanceMatrix[3].xyz;
    #endif
    room+=floor(modelMatrix[3].xyz*0.5)*13.;
  `)
  shader.fragmentShader='uniform float night; varying vec3 room; varying float pane;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
    #include <emissivemap_fragment>
    if(pane>.99 && night>.27){
      vec3 id=floor(room*vec3(.84,1.7,.87)+.48);
      vec3 r=fract(sin(vec3(dot(id,vec3(.35,4.19,9.78)),dot(id,vec3(4.85,3.34,.29)),dot(id,vec3(1.6,6.4,3.2))))*14752.);
      float f=.27+.57*r.y;
      float lit=step(r.x,${probability})*smoothstep(f,f+.16,night);
      vec3 warm=mix(vec3(1.,.34,.065),vec3(1.,.73,.37),r.z);
      totalEmissiveRadiance+=lit*(r.z>.95?vec3(.84,.9,1.):warm)*(.49+.53*r.x)*${lighting.windowPower};
    }
  `)
 }
}
