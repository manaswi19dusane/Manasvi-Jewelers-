import { useEffect, useState } from 'react'
import { Calculator, ChevronRight, RefreshCw } from 'lucide-react'
import { getQuote, usable, type Quote } from './metalPrices'
import { Modal } from './ui'

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 })
const format = (n: number) => rupees.format(n).replace(/\.00$/, '')
function displayTime(quote: Quote) {
  return new Date(quote.time || quote.date).toLocaleString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Asia/Kolkata',
    ...(quote.time && { hour: 'numeric', minute: '2-digit', timeZoneName: 'short' }),
  })
}
let last: Quote | undefined
const cacheKey = 'manasvi.metalQuote'
function readQuote(): Quote | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(cacheKey) ?? 'null')
    if (usable(saved)) return saved
  } catch { /* Storage may be blocked. */ }
}
let requested = 0
let inflight: Promise<Quote> | undefined
function refresh() {
  if (!inflight) {
    requested = Date.now()
    inflight = getQuote().then(data => {
      last = data
      try { localStorage.setItem(cacheKey, JSON.stringify(data)) } catch { /* Memory cache only. */ }
      return data
    }).finally(() => { inflight = undefined })
  }
  return inflight
}

export function Rates({ compact = false }: { compact?: boolean }) {
  const [quote, setQuote] = useState(() => last ?? readQuote())
  const [loading, setLoading] = useState(!last)
  const [offline, setOffline] = useState(false)
  const [open, setOpen] = useState(false)
  const [weight, setWeight] = useState('10')
  const [metal, setMetal] = useState(0)
  function reload() {
    setLoading(true)
    refresh().then(next => {
      setQuote(next)
      setOffline(false)
    }).catch(() => {
      setQuote(old => old && usable(old) ? old : undefined)
      setOffline(true)
    }).finally(() => setLoading(false))
  }
  useEffect(() => {
    const check = () => {
      if (!document.hidden && (!last || Date.now() - requested > 60000)) reload()
    }
    check()
    const timer = setInterval(check, 65000)
    document.addEventListener('visibilitychange', check)
    window.addEventListener('online', reload)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', check)
      window.removeEventListener('online', reload)
    }
  }, [])
  const rows = quote ? [
    { name: '24K Gold', price: quote.gold },
    { name: '22K Gold', price: quote.gold * 22 / 24 },
    { name: 'Silver', price: quote.silver },
  ] : []
  const valid = Number(weight) > 0 && Number(weight) <= 100000
  const status = loading && !last ? 'Checking rates' : !quote ? 'Rates unavailable' : offline ? 'Offline reference' :
    quote.time ? (Date.now() - quote.time < 15 * 60000 ? 'Spot rates' : 'Last quote') :
    Date.now() - Date.parse(quote.date) > 36 * 3600000 ? 'Last quote' : 'Daily rates'
  const stamp = quote ? status + ' · ' + displayTime(quote) : status + ' · Gold & silver'
  return (
    <>
      {compact ? <button className="rate-trigger" onClick={() => setOpen(true)}>
        Gold &amp; silver rates <ChevronRight size={14}/>
      </button> : <button className="rate-bar" onClick={() => setOpen(true)}
        aria-label="View metal rates and weight calculator" type="button">
        <span className="rate-stamp"><i className={offline || status === 'Last quote' ? 'stale' : ''} />{stamp}</span>
        {!quote && <span className="col-span-3 text-sm">{loading ? 'Fetching market prices…' : 'Tap for refresh options'}</span>}
        {rows.map(({ name, price }, index) => (
          <span className="metal" key={name}>
            <span>{name}</span>
            <b key={price}>{format(price)}<small>/g</small></b>
            {index === 2 && <ChevronRight size={15} />}
          </span>
        ))}
      </button>}
      {open && (
        <Modal title="Metal rates" close={() => setOpen(false)}>
          <h2 className="text-3xl">Metal rates</h2>
          <div className="mt-2 flex items-center justify-between gap-2 text-sm">
            <span role="status">{stamp}</span>
            <button className="icon-button" aria-label="Refresh rates" onClick={reload} disabled={loading}>
              <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
            </button>
          </div>
          {!quote ? <p className="my-5">{loading ? 'Fetching market prices…' : 'No recent rates available. Check your connection and tap refresh.'}</p> : <>
          <div className="my-5 grid grid-cols-3 gap-1">
            {rows.map(({ name, price }, i) => (
              <button className="metal-choice" key={name} aria-pressed={metal === i} onClick={() => setMetal(i)}>
                {name}<b className="block">{format(price)}/g</b>
              </button>
            ))}
          </div>
          <h3 className="flex items-center gap-2 text-xl"><Calculator size={19} /> Metal value calculator</h3>
          <label className="mt-4 block text-sm">Weight in grams
            <input type="number" inputMode="decimal" min="0.001" max="100000" step="any" value={weight}
              onChange={e => setWeight(e.target.value)} />
          </label>
          <output className="my-4 block rounded-lg bg-emerald p-4 text-ivory">
            {valid ? <>{weight} g of {rows[metal].name} <b className="block text-2xl">{format(Number(weight) * rows[metal].price)}</b></> : 'Enter a weight above zero, up to 1,00,000 g.'}
          </output>
          <p className="text-sm text-stone-600">Indicative international metal values in INR. Local shop rates may differ. Taxes, duties and making charges are excluded.</p>
          <p className="mt-3 text-xs text-stone-600">
            {quote.time && <><a href="https://gold-api.com/" className="underline" target="_blank" rel="noreferrer">Gold API</a> · </>}
            <a href="https://github.com/fawazahmed0/exchange-api" className="underline" target="_blank" rel="noreferrer">Currency API</a> · INR on {quote.date}
          </p>
          </>}
        </Modal>
      )}
    </>
  )
}
