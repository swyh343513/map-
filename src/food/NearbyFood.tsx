import { ChevronRight, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CampusPlace } from '../scene/campus'
import type { MapLayout } from '../scene/EditableGroup'
import { nearbyFood, nearestAreas, pointOf } from './food'

export function NearbyFood({place,layout}:{place:CampusPlace;layout:MapLayout}) {
  const list = nearbyFood(pointOf(place,layout),layout)
  return <Link className="map-food" to={`/food?place=${place.id}`}>
    <strong><Utensils size={14}/>附近美食 · 查看全部 {list.length} 处<ChevronRight size={15}/></strong>
    {nearestAreas(list).map(spot=>
      <span key={spot.id}>{spot.name} · {spot.dishes.slice(0,2).join('、')}</span>
    )}
  </Link>
}
