"use client"

import * as React from "react"

const TOAST_LIMIT = 3

type Toast = {
  id: string
  title?: React.ReactNode
  description?: React.ReactNode
  action?: React.ReactElement
  duration?: number
  onOpenChange?: (open: boolean) => void
  variant?: "default" | "destructive" | "success"
}

type State = {
  toasts: Toast[]
}

type Action =
  | { type: "ADD_TOAST"; toast: Toast }
  | { type: "UPDATE_TOAST"; toast: Partial<Toast> }
  | { type: "DISMISS_TOAST"; toastId?: Toast["id"] }
  | { type: "REMOVE_TOAST"; toastId?: Toast["id"] }

const reducer = (state: State, action: Action): State => {
  switch (action.type) {
    case "ADD_TOAST":
      return { ...state, toasts: [action.toast, ...state.toasts].slice(0, TOAST_LIMIT) }

    case "UPDATE_TOAST":
      return { ...state, toasts: state.toasts.map((t) => (t.id === action.toast.id ? { ...t, ...action.toast } : t)) }

    case "DISMISS_TOAST": {
      const { toastId } = action
      // ライブラリ依存の open 状態がないため、即時削除する
      if (toastId) {
        return { ...state, toasts: state.toasts.filter((t) => t.id !== toastId) }
      }
      return { ...state, toasts: [] }
    }
    case "REMOVE_TOAST":
      return { ...state, toasts: state.toasts.filter((t) => t.id !== action.toastId) }
    default:
      return state
  }
}

const listeners: Array<(state: State) => void> = []

let memoryState: State = { toasts: [] }

function dispatch(action: Action) {
  memoryState = reducer(memoryState, action)
  listeners.forEach((listener) => listener(memoryState))
}

type ToastFn = (toast: Omit<Toast, "id">) => { id: string }

type UseToast = {
  toast: ToastFn
  dismiss: (toastId?: string) => void
  toasts: Toast[]
}

function useToast(): UseToast {
  const [state, setState] = React.useState<State>(memoryState)

  React.useEffect(() => {
    listeners.push(setState)
    return () => {
      const index = listeners.indexOf(setState)
      if (index > -1) {
        listeners.splice(index, 1)
      }
    }
  }, [state])

  return {
    ...state,
    toast: React.useCallback((toast: Omit<Toast, "id">) => {
      const id = Math.random().toString(36).substring(2, 9)

      dispatch({ type: "ADD_TOAST", toast: { ...toast, id } })

      return { id }
    }, []),
    dismiss: React.useCallback((toastId?: string) => {
      dispatch({ type: "DISMISS_TOAST", toastId })
    }, []),
  }
}

export { useToast, reducer }
