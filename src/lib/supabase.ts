import {createClient} from '@supabase/supabase-js'
import type {Database} from '../types/database.types'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
if (!url || !key?.startsWith('sb_publishable_')) throw Error('Set a Supabase URL and a publishable key.')
// A separate in-memory owner session keeps public catalogue queries anonymous.
export const createShopClient = () => createClient<Database>(url,key, {
  auth:{ persistSession:false, autoRefreshToken:false, detectSessionInUrl:false },
  global:{ fetch:(url, options) => fetch(url,{...options,signal:AbortSignal.timeout(20000)}) }
})
export const supabase = createShopClient()
