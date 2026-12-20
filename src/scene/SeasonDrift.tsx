import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { Color, MathUtils, Points, ShaderMaterial } from 'three'
import { useSeason } from '../Season'

// One draw call. Wrap a sparse field around the camera, so walking through
// petals gives parallax and no off-screen part of the campus needs particles.
export function SeasonDrift({ dusk }: { dusk: boolean }) {
  const { theme, season } = useSeason()
  const fireflies = season === 'summer'
  const snow = season === 'winter'
  const points = useRef<Points>(null)
  const material = useRef<ShaderMaterial>(null)
  const invalidate = useThree((s) => s.invalidate)
  const motion = useMemo(() => matchMedia('(prefers-reduced-motion: reduce)'), [])
  const seeds = useMemo(() => {
    const values = new Float32Array((snow ? 760 : 360) * 3)
    for (let i = 0; i < values.length; i++)
      values[i] = MathUtils.euclideanModulo(Math.sin(i * 17.4) * 9133, 1)
    return values
  }, [snow])
  useEffect(() => {
    const update = () => invalidate()
    motion.addEventListener('change', update)
    const timer = window.setInterval(() => {
      if (points.current?.visible && !document.hidden && !motion.matches) invalidate()
    }, 65)
    return () => {
      clearInterval(timer)
      motion.removeEventListener('change', update)
    }
  }, [motion, invalidate])
  useFrame(({ camera, clock, gl }) => {
    points.current!.visible = !motion.matches && camera.position.y < 45 && (!fireflies || dusk)
    const u = material.current!.uniforms
    u.time.value = clock.elapsedTime
    u.scale.value = gl.getPixelRatio()
  })
  return (
    <points ref={points} frustumCulled={false} raycast={() => null}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[seeds, 3]} />
      </bufferGeometry>
      <shaderMaterial
        ref={material}
        transparent
        depthWrite={false}
        uniforms={{
          time: { value: 0 },
          scale: { value: 1 },
          tint: { value: new Color(theme.drift) },
          glow: { value: fireflies },
          snow: { value: snow },
        }}
        vertexShader={`
        uniform float time,scale;
        uniform bool glow,snow;
        varying float spin,alpha;
        void main(){
          float phase=position.z*124.;
          spin=phase+time*(.7+position.x);
          float spread=36.+cameraPosition.y*1.6;
          vec3 p=position;
          p.x+=sin(spin)*.024+time*.012;
          p.z+=cos(spin*.67)*.023;
          p.xz=(fract(p.xz-cameraPosition.xz/spread)-.5)*spread+cameraPosition.xz;
          p.y=glow ? .7+position.y*2.8+.4*sin(spin) : fract(p.y-time*(.039+position.x*.042))*max(12.,cameraPosition.y+3.);
          vec4 mv=viewMatrix*vec4(p,1.);
          alpha=smoothstep(.6,2.,-mv.z)*(1.-smoothstep(.32,.51,length(p.xz-cameraPosition.xz)/spread));
          alpha*=glow ? .62+.38*sin(spin) : smoothstep(.0,.55,p.y);
          gl_Position=projectionMatrix*mv;
          gl_PointSize=scale*clamp((glow?145.:snow?28.:57.)/max(1.,-mv.z),2.,glow?18.:12.);
        }`}
        fragmentShader={`
        uniform vec3 tint;
        uniform bool glow,snow;
        varying float spin,alpha;
        void main(){
          vec2 p=gl_PointCoord*2.-1.;
          if(!glow&&!snow){
            p=mat2(cos(spin),-sin(spin),sin(spin),cos(spin))*p;
            p.y*=1.65+.45*sin(spin);
          }
          float a=glow?exp(-4.*dot(p,p))+.65*exp(-24.*dot(p,p)):1.-smoothstep(.48,1.,length(p));
          gl_FragColor=vec4(tint,alpha*a*.88);
          #include <colorspace_fragment>
        }`}
      />
    </points>
  )
}
