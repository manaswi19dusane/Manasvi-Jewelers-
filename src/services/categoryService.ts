import {supabase} from '../lib/supabase'
export async function readCategories() {
  const {data,error}=await supabase.from('categories').select('id,name,slug,image_url,parent_id')
    .eq('is_active',true).order('display_order').order('id')
  if (error) throw error
  return data
}
