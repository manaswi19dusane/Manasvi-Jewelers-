import { useReducedMotion } from 'motion/react'

type Device = Navigator & {
  deviceMemory?: number
  connection?: { saveData?: boolean }
}

const device: Device = navigator
export const lightweight = Boolean(device.connection?.saveData ||
  (device.deviceMemory ?? 8) <= 2 || (device.hardwareConcurrency || 8) <= 2)

export function useStaticView() {
  const reduced = useReducedMotion()
  return reduced || lightweight
}
