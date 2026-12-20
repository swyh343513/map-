import { ArrowUpRight, PawPrint } from 'lucide-react'
import { Link } from 'react-router-dom'
import nap from './photos/nap.webp'
import blanket from './photos/blanket.webp'
import './album-link.css'

export default function CatAlbumLink() {
  return <Link className="cat-album-link" to="/cats">
    <img src={nap} alt=""/><img src={blanket} alt=""/>
    <span><b><PawPrint size={16}/>校园猫咪</b>看看照片，分享你遇到的小猫</span>
    <ArrowUpRight size={20}/>
  </Link>
}
