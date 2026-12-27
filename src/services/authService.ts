import {supabase} from '../lib/supabase'

// For the future dashboard. RLS independently checks every database operation.
export async function currentAdministrator() {
  const {data:{user}, error} = await supabase.auth.getUser()
  if (error || !user) return null
  const profile = await supabase.from('admin_profiles').select('full_name,role,user_id')
    .eq('user_id',user.id).eq('is_active',true).maybeSingle()
  if (profile.error) throw profile.error
  return profile.data
}
