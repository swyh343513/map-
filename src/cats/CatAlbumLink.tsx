import { ArrowUpRight, PawPrint } from 'lucide-react'
import { Link } from 'react-router-dom'
import shizi from './portraits/shi-zi.webp'
import heidoudou from './portraits/hei-dou-dou.webp'
import './album-link.css'

export default function CatAlbumLink() {
  return <Link className="cat-album-link" to="/cats">
    <img src={shizi} alt="柿子"/><img src={heidoudou} alt="黑豆豆"/>
    <span><b><PawPrint size={16}/>校园猫咪</b>按名字找猫，分享你拍到的照片</span>
    <ArrowUpRight size={20}/>
  </Link>
}
