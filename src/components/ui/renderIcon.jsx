import { isValidElement } from 'react'

export function renderIcon(icon, className = 'h-5 w-5') {
  if (!icon) return null
  if (isValidElement(icon)) return icon
  if (typeof icon === 'function' || (typeof icon === 'object' && icon.$$typeof)) {
    const Icon = icon
    return <Icon className={className} />
  }
  return icon
}
