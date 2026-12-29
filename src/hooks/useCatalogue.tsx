import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { catalogue, withShowcase, type Catalogue } from '../catalogue'
import defaults from '../data/showroom.json'

const blank = catalogue([], [], defaults)
const Context = createContext<Catalogue>(blank)
const RefreshContext = createContext<() => void>(()=>{})
export const useRefreshCatalogue = () => useContext(RefreshContext)
export const useCatalogue = () => useContext(Context)
export const configured = Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
let pending: Promise<Catalogue> | undefined

async function read(): Promise<Catalogue> {
  if (configured) {
    const live = import('../services/productService').then(api => api.readCatalogue())
    if (import.meta.env.MODE !== 'showcase') return live
    const [base, extra] = await Promise.all([import('../demo'), live.catch(() => null)])
    return extra ? withShowcase(base.demo, extra) : base.demo
  }
  if (import.meta.env.DEV || import.meta.env.MODE === 'showcase') return import('../demo').then(module => module.demo)
  return Promise.resolve(blank)
}

export function CatalogueProvider({children}: {children: ReactNode}) {
  const [data,setData] = useState<Catalogue>()
  const [error,setError] = useState(false)
  const [attempt,setAttempt] = useState(0)
  useEffect(() => {
    let active=true
    pending ??= read()
    pending.then(result => { if(active) setData(result) }).catch(() => { if(active) setError(true) })
    return () => {active=false}
  },[attempt])
  if (error) return <main className="empty shell subpage" role="alert">
    <h1 className="page-title">The catalogue is unavailable</h1>
    <button className="button" onClick={()=>{pending=undefined;setError(false);setAttempt(attempt+1)}}>Try again</button>
  </main>
  if (!data) return <main className="loading-vault" aria-busy="true" aria-label="Loading catalogue">
    <img src="/dm.svg" width="55" height="55" alt="Dusane’s Manasvi Jewellers"/><div/><div/><div/>
  </main>
  function refresh() {
    pending = undefined
    setAttempt(n=>n+1)
  }
  return <Context value={data}><RefreshContext value={refresh}>{children}</RefreshContext></Context>
}
