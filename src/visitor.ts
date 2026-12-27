import { createContext } from 'react'

export const contactServiceEnabled = import.meta.env.MODE !== 'showcase'

export type Customer = { name: string, phone: string, whatsapp: string, updates: boolean }
export const Visitor = createContext<Customer | null>(null)
