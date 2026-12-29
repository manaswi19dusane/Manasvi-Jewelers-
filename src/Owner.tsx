import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Camera, CheckCircle2, ImagePlus, LockKeyhole, LogOut, Upload } from 'lucide-react'
import { configured, useRefreshCatalogue } from './hooks/useCatalogue'
import type { OwnerSession } from './services/ownerService'
import { preparePhoto } from './ownerPhoto'

function message(error: unknown) {
  return error instanceof Error ? error.message : 'Check your connection and try again.'
}

export default function Owner() {
  const [session,setSession] = useState<OwnerSession>()
  const [error,setError] = useState('')
  const [busy,setBusy] = useState(false)
  const active = useRef(true)
  useEffect(() => {
    active.current = true
    return () => { active.current = false }
  },[])
  useEffect(() => {
    if (!session) return
    const clear = () => setSession(undefined)
    window.addEventListener('pagehide',clear)
    const expiry = window.setTimeout(clear, 30 * 60 * 1000)
    return () => {
      window.removeEventListener('pagehide',clear)
      window.clearTimeout(expiry)
      void session.client.auth.signOut({scope:'local'})
    }
  },[session])
  async function login(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (busy || !configured) return
    const fields = new FormData(e.currentTarget)
    e.currentTarget.reset()
    setBusy(true)
    setError('')
    try {
      const api = await import('./services/ownerService')
      const signed = await api.signIn(String(fields.get('email')).trim(), String(fields.get('password')))
      if (active.current) setSession(signed)
      else await signed.client.auth.signOut({scope:'local'})
    } catch (e) { setError(message(e)) }
    finally { setBusy(false) }
  }
  return <section className="shell subpage">
    <div className="mx-auto max-w-3xl">
      <p className="eyebrow flex items-center justify-center gap-2"><LockKeyhole size={15}/> Owner studio</p>
      <h1 className="page-title">{session ? 'Add a jewellery design' : 'Owner sign-in'}</h1>
      {!configured ? <div className="mx-auto max-w-md border-y border-gold/50 py-7 text-center">
        <p role="status">Publishing is off. Connect the shop’s Supabase project and assign the owner account to enable uploads.</p>
      </div> : session ? <Editor session={session} logout={()=>setSession(undefined)} /> :
      <form onSubmit={login} className="mx-auto grid max-w-md gap-5 rounded-lg border border-gold/40 bg-white p-6 sm:p-9">
        <label>Email address<input required name="email" type="email" autoComplete="username"/></label>
        <label>Password<input required name="password" type="password" autoComplete="current-password"/></label>
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button className="button" disabled={busy}>{busy ? 'Checking access…' : 'Sign in'}</button>
        <p className="text-sm text-stone-600">Only the shop owner can publish photos. Leaving this page signs you out.</p>
      </form>}
    </div>
  </section>
}

function Editor({session, logout}: {session:OwnerSession, logout:()=>void}) {
  const refresh = useRefreshCatalogue()
  const camera = useRef<HTMLInputElement>(null)
  const library = useRef<HTMLInputElement>(null)
  const [photo,setPhoto] = useState<{src:string, blob:Blob}>()
  const [busy,setBusy] = useState('')
  const [error,setError] = useState('')
  const [result,setResult] = useState<{slug:string,code:string}>()
  useEffect(()=>()=>{if (photo) URL.revokeObjectURL(photo.src)},[photo])
  async function choose(input:HTMLInputElement) {
    const file = input.files?.[0]
    if (!file || busy) return
    input.value = ''
    setBusy('Preparing photo…')
    setPhoto(undefined)
    setError('')
    try {
      const blob = await preparePhoto(file)
      setPhoto({src:URL.createObjectURL(blob),blob})
    } catch (e) { setError(message(e)) }
    finally { setBusy('') }
  }
  async function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!photo || busy) return
    const data = new FormData(e.currentTarget)
    setError('')
    setBusy('Publishing…')
    try {
      const {publish} = await import('./services/ownerService')
      setResult(await publish(session,{
        name:String(data.get('name')),description:String(data.get('description')),
        metal:String(data.get('metal')),categoryId:String(data.get('category')),
        arrival:data.has('arrival'),photo:photo.blob
      }))
      refresh()
      setPhoto(undefined)
    } catch (e) { setError(message(e)) }
    finally { setBusy('') }
  }
  return <>
    {result ? <div className="grid justify-items-center gap-6 rounded-lg bg-white p-8 text-center">
      <CheckCircle2 size={36}/>
      <h2 className="text-2xl" role="status">Design {result.code} published</h2>
      <a className="button" href={'/design/'+result.slug}>View on website</a>
      <button className="underline" onClick={()=>setResult(undefined)}>Add another design</button>
    </div> : <form onSubmit={submit}>
      <fieldset disabled={!!busy} className="grid min-w-0 gap-6 rounded-lg border border-gold/40 bg-white p-5 sm:grid-cols-2 sm:p-8">
        <div className="flex flex-col gap-3">
          <div className="grid aspect-square place-items-center overflow-hidden rounded bg-emerald text-ivory">
            {photo ? <img className="size-full min-h-0 object-contain" src={photo.src} alt="Preview of jewellery before publishing"/> :
              <div className="grid justify-items-center gap-2"><Camera size={36}/><span>Jewellery photo</span></div>}
          </div>
          <input style={{display:'none'}} ref={camera} type="file" accept="image/*" capture="environment" aria-label="Camera photo" onChange={e=>choose(e.currentTarget)}/>
          <input style={{display:'none'}} ref={library} type="file" accept="image/*" aria-label="Saved photo" onChange={e=>choose(e.currentTarget)}/>
          <button type="button" className="button outline-button" onClick={()=>camera.current?.click()}><Camera size={18}/>Take photo</button>
          <button type="button" className="button outline-button" onClick={()=>library.current?.click()}><ImagePlus size={18}/>Choose from gallery</button>
          <p className="text-sm text-stone-600">Up to 20 MB. Use a clear product photo without people, prices or tags.</p>
        </div>
        <div className="grid content-start gap-4">
          <label>Design name<input required name="name" maxLength={90} pattern=".*\S.*" placeholder="e.g. Floral Jodve"/></label>
          <label>Metal<select name="metal" defaultValue="" required>
            <option value="" disabled>Select metal</option><option>Gold</option><option>Silver</option>
          </select></label>
          <label>Category<select name="category" defaultValue="" required>
            <option value="" disabled>Select category</option>
            {session.categories.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}
          </select></label>
          <label>Description (optional)<textarea name="description" rows={3} maxLength={600}/></label>
          <label className="flex items-center gap-2"><input type="checkbox" style={{width:'auto',margin:0}} name="arrival" defaultChecked/>Show in New Arrivals</label>
          <label className="flex items-start gap-2 text-sm"><input type="checkbox" style={{width:'auto',marginTop:3}} required/>I’ve checked this photo and it’s ready to share publicly.</label>
          <button type="submit" className="button disabled:opacity-50" disabled={!photo || !!busy}><Upload size={18}/>{busy || 'Publish to website'}</button>
        </div>
        {error && <p role="alert" className="text-red-800 sm:col-span-2">{error}</p>}
      </fieldset>
    </form>}
    <button className="mx-auto mt-6 flex items-center gap-2" onClick={logout} disabled={!!busy}><LogOut size={17}/>Sign out</button>
  </>
}
