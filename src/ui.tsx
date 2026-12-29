import { useCatalogue } from './hooks/useCatalogue'
import { motion } from 'motion/react'
import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Link } from 'react-router-dom'

export function Brand() {
  const { shop } = useCatalogue()
  return (
    <Link to="/home" aria-label="Dusane’s Manasvi Jewellers · मनस्वी ज्वेलर्स" className="vault-brand">
      <motion.img width="54" height="54" src={shop.logo || "/dm.svg"} alt=""
        initial={{ opacity: .35, scale: .85, rotateY: -42 }} animate={{ opacity: 1, scale: 1, rotateY: 0 }}
        transition={{ duration: .94, ease: 'easeOut' }} whileHover={{ scale: 1.06 }} />
      <motion.span initial={{clipPath: 'inset(0 90% 0 0)'}} animate={{clipPath: 'inset(0 0% 0 0)'}}
        transition={{ duration: .84, ease: 'easeOut' }}>
        <small>Dusane’s</small>Manasvi<small>Jewellers</small>
      </motion.span>
    </Link>
  )
}

export function Ornament() {
  return (
    <svg className="ornament" width="88" height="22" viewBox="0 0 88 22" fill="currentColor" aria-hidden="true">
      <path d="M0 11 55 10.3V11.7Z M53 11 56 8 59 11 56 14Z M61 11 69 7 77 11 69 15Z M73 5Q82 5 85 10Q77 10 73 5 M73 17Q82 17 85 12Q77 12 73 17 M81 1Q88 3 87 9Q83 6 81 1 M81 21Q88 19 87 13Q83 16 81 21"/>
    </svg>
  )
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <h2 className="section-title"><Ornament />{children}<Ornament /></h2>
}

export function Modal({ children, close, title }: { children: ReactNode, close: () => void, title: string }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      dialog.close()
      document.body.style.overflow = overflow
    }
  }, [])
  return (
    <dialog ref={ref} aria-label={title} onCancel={close} onClick={event => {
      if (event.target === ref.current) close()
    }}>
      <div className="relative p-6 sm:p-9">
        <button className="icon-button absolute right-3 top-3" aria-label="Close" onClick={close}><X /></button>
        {children}
      </div>
    </dialog>
  )
}
