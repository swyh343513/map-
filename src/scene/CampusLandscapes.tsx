import { places } from './campus'
import { BakedBuilding } from './BakedBuilding'
import { EditableGroup, type MapLayout } from './EditableGroup'

function CrownPavilion() {
  return <group>
    <mesh position={[0, 0.2, 0]} receiveShadow><cylinderGeometry args={[2, 2.2, 0.4, 6]}/><meshStandardMaterial color="#c8baa0"/></mesh>
    {Array.from({ length: 6 }, (_, index) => {
      const angle = index * Math.PI / 3
      return <group key={index} position={[Math.sin(angle) * 1.5, 0, Math.cos(angle) * 1.5]}>
        <mesh position={[0, 1.5, 0]} castShadow><cylinderGeometry args={[0.09, 0.12, 2.8, 8]}/><meshStandardMaterial color="#ab7d56"/></mesh>
      </group>
    })}
    <mesh position={[0, 3.2, 0]} castShadow><coneGeometry args={[2.5, 1.15, 6]}/><meshStandardMaterial color="#8fa69e"/></mesh>
    <mesh position={[0, 3.8, 0]} castShadow><sphereGeometry args={[0.13, 8, 8]}/><meshStandardMaterial color="#c7b586"/></mesh>
    {[0, 1, 2].map(segment => <group key={segment} position={[-1.48 - segment * 1.34, 0, 2.7 + segment * 2.45]} rotation={[0, -0.5, 0]}>
      <mesh position={[0, 0.5, 0]} receiveShadow><boxGeometry args={[1.8, 0.16, 2.8]}/><meshStandardMaterial color="#b48f69"/></mesh>
      {[-1, 1].map(side => <group key={side}>
        <mesh position={[side * 0.83, 1.1, 0]}><boxGeometry args={[0.07, 0.09, 2.8]}/><meshStandardMaterial color="#956e4c"/></mesh>
        {[-1.2, 0, 1.2].map(z => <mesh key={z} position={[side * 0.83, 0.85, z]}><boxGeometry args={[0.09, 0.85, 0.09]}/><meshStandardMaterial color="#956e4c"/></mesh>)}
      </group>)}
      {Array.from({ length: 9 }, (_, plank) => <mesh key={plank} position={[0, 0.59, -1.2 + plank * 0.3]}><boxGeometry args={[1.8, 0.02, 0.025]}/><meshStandardMaterial color="#d0b392"/></mesh>)}
    </group>)}
  </group>
}

export function ReusablePavilion() { return <CrownPavilion/> }

function FlowerGarden() {
  return <group>
    <mesh position={[0, 0.15, 0]} receiveShadow><cylinderGeometry args={[2.8, 3, 0.3, 24]}/><meshStandardMaterial color="#d7caac"/></mesh>
    <mesh position={[0, 0.34, 0]}><cylinderGeometry args={[2.6, 2.6, 0.15, 24]}/><meshStandardMaterial color="#83a573"/></mesh>
    {Array.from({ length: 18 }, (_, index) => {
      const angle = index * 2.4
      const radius = 0.5 + index % 4 * 0.55
      return <mesh key={index} position={[Math.cos(angle) * radius, 0.6, Math.sin(angle) * radius]} scale={[1, 0.7, 1]}>
        <icosahedronGeometry args={[0.5, 1]}/><meshStandardMaterial color={['#dfa3ad', '#ecbdc5', '#dda8bb'][index % 3]}/>
      </mesh>
    })}
    {[-4, 4].map(x => <group key={x}>
      <mesh position={[x, 0.6, 0]} castShadow><boxGeometry args={[0.6, 0.16, 2]}/><meshStandardMaterial color="#b08d65"/></mesh>
      {[-0.7, 0.7].map(z => <mesh key={z} position={[x, 0.3, z]}><boxGeometry args={[0.4, 0.55, 0.12]}/><meshStandardMaterial color="#778a70"/></mesh>)}
    </group>)}
  </group>
}

function RecreationPlaza() {
  return <group>
    <mesh position={[0, 0.08, 0]} receiveShadow>
      <boxGeometry args={[7, 0.16, 7]}/><meshStandardMaterial color="#ded3b9"/>
    </mesh>
    <mesh position={[0, 0.18, 0]} receiveShadow>
      <cylinderGeometry args={[1.65, 1.65, 0.04, 32]}/><meshStandardMaterial color="#c3b18e"/>
    </mesh>
    {[-1, 1].map(side => <group key={side}>
      <mesh position={[side * 2.6, 0.5, 0]} castShadow>
        <boxGeometry args={[0.65, 0.15, 2.6]}/><meshStandardMaterial color="#b18b64"/>
      </mesh>
      {[-0.9, 0.9].map(z => <mesh key={z} position={[side * 2.6, 0.28, z]} castShadow>
        <boxGeometry args={[0.45, 0.45, 0.12]}/><meshStandardMaterial color="#7d8b79"/>
      </mesh>)}
      <mesh position={[side * 2.5, 0.4, -2.5]} castShadow>
        <boxGeometry args={[1.35, 0.55, 1]}/><meshStandardMaterial color="#c8ba9a"/>
      </mesh>
      <mesh position={[side * 2.5, 0.85, -2.5]}>
        <sphereGeometry args={[0.65, 12, 8]}/><meshStandardMaterial color="#8ca979"/>
      </mesh>
    </group>)}
    {[-2.4, 2.4].map(x => <mesh key={x} position={[x, 1.2, 2.5]} castShadow>
      <boxGeometry args={[0.13, 2.3, 0.13]}/><meshStandardMaterial color="#9d896d"/>
    </mesh>)}
    {Array.from({length: 9}, (_, index) => <mesh key={index} position={[-2.6 + index * 0.65, 2.4, 2.5]} castShadow>
      <boxGeometry args={[0.14, 0.16, 1.4]}/><meshStandardMaterial color="#b69e78"/>
    </mesh>)}
    <mesh position={[0, 2.28, 2.5]} castShadow>
      <boxGeometry args={[5.5, 0.15, 0.16]}/><meshStandardMaterial color="#9d896d"/>
    </mesh>
  </group>
}

const gardens = places.filter(place => ['plum', 'azalea', 'pomegranate'].includes(place.id))
const crown = places.find(place => place.id === 'crown')!
const recreationPlaza = places.find(place => place.id === 'sports-culture')!

export function CampusLandscapes({ onSelect, editMode = false, layout = {}, onChange = () => {}, onPick = () => {}, onDragStart = () => {} }: { onSelect: (id: string) => void; editMode?: boolean; layout?: MapLayout; onChange?: (id: string, value: MapLayout[string]) => void; onPick?: (id: string, title: string) => void; onDragStart?: () => void }) {
  return <group>
    <group position={recreationPlaza.position} onClick={event => { event.stopPropagation(); onSelect(recreationPlaza.id) }}>
      <BakedBuilding model={RecreationPlaza}/>
    </group>
    <EditableGroup id={crown.id} title={crown.name} position={crown.position} editMode={editMode} layout={layout} onChange={onChange} onPick={onPick} onDragStart={onDragStart}>
      <group rotation={[0,-.96,0]} scale={[0.65, 0.8, 0.65]} onClick={event => { event.stopPropagation(); onSelect(crown.id) }}><BakedBuilding model={CrownPavilion}/></group>
    </EditableGroup>
    {gardens.map(place => <group key={place.id} position={place.position} scale={[place.footprint[0] / 10, 1, place.footprint[1] / 8]}
      onClick={event => { event.stopPropagation(); onSelect(place.id) }}>
      <BakedBuilding model={FlowerGarden}/>
    </group>)}
  </group>
}
