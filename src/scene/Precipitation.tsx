import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ShaderMaterial } from 'three'

// A single screen-space particle layer in the WebGL frame, also visible on exported postcards.
export function Precipitation({ snow, low }: { snow: boolean; low: boolean }) {
  const mat = useRef<ShaderMaterial>(null)
  const invalidate = useThree((s) => s.invalidate)
  const seeds = useMemo(() => {
    const array = new Float32Array((low ? 420 : 970) * 3)
    for (let i = 0; i < array.length; i++) {
      const n = Math.sin(i * 127.2) * 9713
      array[i] = n - Math.floor(n)
    }
    return array
  }, [low])
  const motion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  useEffect(() => {
    const id = setInterval(
      () => {
        if (!document.hidden && !motion.matches) invalidate()
      },
      low ? 80 : 48,
    )
    return () => clearInterval(id)
  }, [motion, low, invalidate])
  useFrame(({ clock, gl }) => {
    const u = mat.current!.uniforms
    if (!motion.matches) u.elapsed.value = clock.elapsedTime
    u.dpr.value = gl.getPixelRatio()
  })
  return (
    <points frustumCulled={false} raycast={() => null} renderOrder={600}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[seeds, 3]} />
      </bufferGeometry>
      <shaderMaterial
        transparent
        depthTest={false}
        depthWrite={false}
        ref={mat}
        uniforms={{ elapsed: { value: 0 }, dpr: { value: 1 }, snow: { value: snow } }}
        vertexShader={`uniform float elapsed,dpr;uniform bool snow;varying float alpha;
 void main(){
   float k=position.z;
   float t=elapsed*(0.65+k);
   vec2 a=position.xy;
   a.y-=t*(snow?.095:.86);
   a.x+=snow?sin(position.y*30.+t)*.017+t*.006:t*.073;
   gl_Position=vec4((fract(a)-.5)*2.05,0.,1.);
   gl_PointSize=dpr*(snow?2.+k*5.:6.+k*13.);
   alpha=.28+.6*k;
 }`}
        fragmentShader={`uniform bool snow;varying float alpha;
 void main(){
   vec2 p=gl_PointCoord*2.-1.;
   if(!snow)p.x=(p.x-p.y*.21)*9.;
   float a=1.-smoothstep(.12,1.,length(p));
   gl_FragColor=vec4(.91,.97,1.,alpha*a*(snow?1.:.63));
 }`}
      />
    </points>
  )
}
