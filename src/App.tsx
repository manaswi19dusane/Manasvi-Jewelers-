import { lazy, Suspense, useLayoutEffect, useState, useRef } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { ArrowRight } from 'lucide-react'
import { TrayProvider } from './Tray'
import { Header, Footer } from './Header'
import Home from './Home'
import { Collections, DesignPage, Missing } from './Gallery'
import Studio from './Studio'
import { TrayPage, SharedPage, ComparePage } from './Selections'
import { ShowroomInfo } from './ShowroomInfo'
import { picture } from './catalogue'
import { Welcome, Preferences } from './Welcome'
import { contactServiceEnabled, Visitor, type Customer } from './visitor'

const Owner = lazy(() => import('./Owner'))

function Story() {
  return (
    <section className="shell split subpage">
      <img className="story-photo" src={picture('mayur-haar')} alt="Mayur Haar necklace with gold peacocks and a ruby-red centre" />
      <div>
        <p className="eyebrow">Manasvi Jewellers</p>
        <h1>Our Story</h1>
        <p>Jewellery can bring a moment back in an instant. The sound of bangles as a saree is pleated. A nath carefully lifted from its box. A mother fastening a thushi around her daughter’s neck.</p>
        <p>At Manasvi Jewellers, those moments inspire our designs. We draw on the forms of Maharashtrian jewellery, from the curves of a peacock to the close rows of gold beads in a thushi.</p>
        <p>Our custom work begins with your own memories and the details you’d like to carry forward.</p>
        <Link to="/studio" className="button">Explore Custom Jewellery <ArrowRight size={18} /></Link>
      </div>
    </section>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const [visitor, setVisitor] = useState<Customer | null>(null)
  const [preferences, setPreferences] = useState(false)
  const previous = useRef('')
  useLayoutEffect(() => {
    if (!pathname.startsWith('/collections') || previous.current.split('/')[2] !== pathname.split('/')[2]) window.scrollTo(0, 0)
    previous.current = pathname
    setPreferences(false)
    const title = pathname === '/owner' ? 'Owner studio' : document.querySelector('main h1')?.textContent
    document.title = ['/', '/home', '/welcome'].includes(pathname) || !title
      ? 'Dusane’s Manasvi Jewellers | मनस्वी ज्वेलर्स'
      : title + ' | Dusane’s Manasvi Jewellers'
  }, [pathname])

  if (pathname === '/welcome') return <Welcome onEnter={setVisitor} />

  return (
    <Visitor value={visitor}>
      <Showroom openSettings={() => setPreferences(true)} />
      {contactServiceEnabled && preferences && <Preferences close={() => setPreferences(false)} save={setVisitor} />}
    </Visitor>
  )
}

function Showroom({ openSettings }: { openSettings: () => void }) {
  const { pathname, search } = useLocation()
  return (
    <TrayProvider>
      <Header openSettings={openSettings} />
      <main key={pathname.startsWith('/collections') ? 'collections' : pathname + search} className="showroom">
        <Routes>
          <Route index element={<Home />} />
          <Route path="home" element={<Home />} />
          <Route path="owner" element={<Suspense fallback={<p className="subpage text-center">Opening owner studio…</p>}><Owner /></Suspense>} />
          <Route path="collections/:slug?/:filter?" element={<Collections />} />
          <Route path="design/:id" element={<DesignPage />} />
          <Route path="custom-jewellery" element={<Studio />} />
          <Route path="our-story" element={<Story />} />
          <Route path="studio" element={<Studio />} />
          <Route path="showroom" element={<ShowroomInfo standalone />} />
          <Route path="tray" element={<TrayPage />} />
          <Route path="favourites" element={<Navigate to="/tray" replace />} />
          <Route path="shared" element={<SharedPage />} />
          <Route path="compare" element={<ComparePage />} />
          <Route path="*" element={<Missing />} />
        </Routes>
      </main>
      <Footer openSettings={openSettings} />
    </TrayProvider>
  )
}
