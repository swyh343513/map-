import { ChevronRight, Utensils } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { CampusPlace } from '../scene/campus'
import type { MapLayout } from '../scene/EditableGroup'
import { nearbyFood, pointOf } from './food'

export function NearbyFood({place,layout}:{place:CampusPlace;layout:MapLayout}) {
  const [first, second] = nearbyFood(pointOf(place,layout),layout)
  return <Link className="map-food" to={`/food?place=${place.id}`}>
    <strong><Utensils size={14}/>附近美食<ChevronRight size={15}/></strong>
    <span>{first.name} · {first.dishes[0]}</span>
    <span>{second.name} · {second.dishes[0]}</span>
  </Link>
}
