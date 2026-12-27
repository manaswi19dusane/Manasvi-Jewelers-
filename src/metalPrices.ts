// USD per troy ounce to INR per gram. XAU and XAG are troy-ounce units.
const grams = 31.1034768
export type Quote = { gold: number, silver: number, date: string, time?: number }
export type Exchange = { date: string, inr: { usd: number, xau: number, xag: number } }
type Price = { currency: string, symbol: string, price: number, updatedAt: string }

const positive = (value: number) => Number.isFinite(value) && value > 0
export function daily(data: Exchange): Quote {
  if (!/^\d{4}-\d\d-\d\d$/.test(data.date) || !Number.isFinite(Date.parse(data.date)) ||
      ![data.inr.xau, data.inr.xag, data.inr.usd].every(positive)) throw Error('Invalid exchange rates')
  return { gold: 1 / (data.inr.xau * grams), silver: 1 / (data.inr.xag * grams), date: data.date }
}

export function spot(data: Exchange, gold: Price, silver: Price): Quote {
  daily(data)
  const time = Math.min(Date.parse(gold.updatedAt), Date.parse(silver.updatedAt))
  if (gold.symbol !== 'XAU' || silver.symbol !== 'XAG' || gold.currency !== 'USD' || silver.currency !== 'USD' ||
    ![time, gold.price, silver.price].every(positive) || time > Date.now() + 60000 ||
    Math.abs(time - Date.parse(data.date)) > 3 * 86400000) throw Error('Invalid spot prices')
  const divisor = data.inr.usd * grams
  return { gold: gold.price / divisor, silver: silver.price / divisor, date: data.date, time }
}

export function usable(quote: Quote) {
  if (!quote || !positive(quote.gold) || !positive(quote.silver)) return false
  const age = Date.now() - (quote.time ?? Date.parse(quote.date))
  return age >= -60000 && age <= 4 * 86400000
}

async function get(url: string) {
  const response = await fetch(url, { signal: AbortSignal.timeout(5500), referrerPolicy: 'no-referrer', cache: 'no-store' })
  if (!response.ok) throw Error('Price feed unavailable')
  return response.json()
}

export async function getQuote(): Promise<Quote> {
  const [fx, gold, silver] = await Promise.allSettled([
    get('https://latest.currency-api.pages.dev/v1/currencies/inr.json')
      .then(data => { daily(data); return data })
      .catch(() => get('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/inr.json')),
    get('https://api.gold-api.com/price/XAU'),
    get('https://api.gold-api.com/price/XAG'),
  ])
  if (fx.status === 'rejected') throw Error('INR unavailable')
  const fallback = daily(fx.value)
  if (!usable(fallback)) throw Error('Outdated rate feed')
  if (gold.status === 'fulfilled' && silver.status === 'fulfilled') {
    try {
      const quote = spot(fx.value, gold.value, silver.value)
      if (quote.time! > Date.parse(fallback.date) - 86400000) return quote
    } catch { /* Use the dated daily feed if either spot price is invalid. */ }
  }
  return fallback
}
