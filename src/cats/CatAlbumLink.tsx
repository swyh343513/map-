import { ArrowUpRight, PawPrint } from 'lucide-react'
import { Link } from 'react-router-dom'
import shizi from './portraits/shi-zi.webp'
import heidoudou from './portraits/hei-dou-dou.webp'
import bajie from '../dogs/portraits/ba-jie.webp'
import bayi from '../dogs/portraits/ba-yi.webp'
import './album-link.css'

export default function CatAlbumLink() {
  return <div className="pet-album-links">
    <Link className="cat-album-link" to="/cats">
      <img src={shizi} alt="柿子"/><img src={heidoudou} alt="黑豆豆"/>
      <span><b><PawPrint size={16}/>校园猫咪</b>看看猫咪的校园日常</span>
      <ArrowUpRight size={20}/>
    </Link>
    <Link className="dog-album-link" to="/dogs">
      <img src={bajie} alt="八戒"/><img src={bayi} alt="八一"/>
      <span><b><PawPrint size={16}/>校园小狗</b>找找你遇到过的小狗</span>
      <ArrowUpRight size={20}/>
    </Link>
  </div>
}
