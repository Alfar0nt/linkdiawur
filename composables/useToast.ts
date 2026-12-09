export interface Toast {
  id: number
  message: string
}

const toastsKey = 'toasts'
let nextId = 1

export function useToast () : { toasts: Ref<Toast[]>; toast: (message: string) => void } {
  const toasts = useState<Toast[]>(toastsKey, () => [])
  const toast = (message: string) => {
    const item = { id: nextId++, message }
    toasts.value.push(item)
    setTimeout(() => {
      toasts.value = toasts.value.filter(({ id }) => id !== item.id)
    }, 3000)
  }
  return { toasts, toast }
}
