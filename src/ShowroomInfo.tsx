import { useCatalogue } from './hooks/useCatalogue'
import { useState } from 'react'
import { CalendarDays, MessageCircle } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EnquiryDialog } from './Enquiry'

export function ShowroomInfo({ standalone = false }: { standalone?: boolean }) {
  const {shop} = useCatalogue()
  const [open, setOpen] = useState(false)
  const Title = standalone ? 'h1' : 'h2'
  return <section className="visit featured text-center">
    <div className="shell">
      <CalendarDays className="mx-auto mb-4 text-gold" size={30}/>
      <Title className="page-title">Visit Our Showroom</Title>
      <p className="mb-5 mt-3 font-display text-2xl">Grand opening · {shop.opening}</p>
      <p>{shop.address || 'Enquire with us for the showroom location and visiting hours.'}</p>
      {shop.phone && <p>{shop.phone}</p>}
      {shop.hours && <p>{shop.hours}</p>}
      {shop.mapUrl && <a href={shop.mapUrl} className="underline">Directions</a>}
      <div className="actions mt-7 justify-center">
        <button className="button" onClick={() => setOpen(true)}><MessageCircle size={18}/>Enquire about a visit</button>
        <Link className="tool" to="/our-story">Our story</Link>
      </div>
      {open && <EnquiryDialog close={() => setOpen(false)} subject="Showroom visit" />}
    </div>
  </section>
}
