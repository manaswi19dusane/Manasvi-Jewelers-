import { createContext } from 'react'

export type Customer = { name: string, phone: string, whatsapp: string, updates: boolean }
export const Visitor = createContext<Customer | null>(null)
