import defaults from '../data/showroom.json'
import {supabase} from '../lib/supabase'
import {artwork} from './storageService'
import type {Shop} from '../catalogue'

export async function readShop():Promise<Shop> {
  const {data,error}=await supabase.from('store_settings').select('*').eq('id',1).maybeSingle()
  if (error) throw error
  if (!data) return defaults
  return {name:data.store_name,marathi:data.store_name_marathi ?? undefined,
    phone:data.phone_number ?? '',whatsapp:data.whatsapp_number ?? '',logo:artwork('brand-assets',data.logo_url),
    opening:data.opening_date ? new Date(data.opening_date+'T00:00:00Z').toLocaleDateString('en-GB',{
      timeZone:'UTC',year:'numeric',month:'long',day:'numeric'}) : defaults.opening,
    address:data.address ?? '', hours:data.business_hours ?? '',mapUrl:data.google_maps_url ?? ''}
}
