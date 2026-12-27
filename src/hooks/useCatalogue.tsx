import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { catalogue, type Catalogue } from '../catalogue'
import defaults from '../data/showroom.json'

const blank = catalogue([], [], defaults)
const Context = createContext<Catalogue>(blank)
export const useCatalogue = () => useContext(Context)
const configured = import.meta.env.VITE_SUPABASE_URL || import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
let pending: Promise<Catalogue> | undefined

function read(): Promise<Catalogue> {
  if (configured) return import('../services/productService').then(api => api.readCatalogue())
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
    <img src="/m.svg" width="55" alt="Manasvi Jewellers"/><div/><div/><div/>
  </main>
  return <Context value={data}>{children}</Context>
}
