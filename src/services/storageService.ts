import {supabase} from '../lib/supabase'
type PublicBucket = 'jewellery-images' | 'collection-images' | 'brand-assets'
export function publicPhoto(bucket:PublicBucket,path:string) {
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}
export function artwork(bucket:PublicBucket,value:string|null) {
  if (!value) return
  const prefix=publicPhoto(bucket,'')
  if (value.startsWith(prefix)) return value
  if (/^[a-z0-9_/-]+[.](webp|avif|png)$/i.test(value)) return publicPhoto(bucket,value)
}
