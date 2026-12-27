import {supabase} from '../lib/supabase'
export async function readCollections(){
  const {data,error}=await supabase.from('collections').select('id,name,slug,cover_image_url')
    .eq('is_active',true).order('display_order').order('id')
  if (error) throw error
  return data
}
