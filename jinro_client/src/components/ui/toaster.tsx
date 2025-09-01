"use client"

import React from "react";
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from "./toast"
import { useToast } from "./use-toast"

function AutoDismiss({ id, duration }: { id: string; duration?: number }) {
  const { dismiss } = useToast();
  React.useEffect(() => {
    if (duration === 0) return; // 永続表示
    const timeout = setTimeout(() => dismiss(id), duration ?? 4000);
    return () => clearTimeout(timeout);
  }, [id, duration, dismiss]);
  return null;
}

export function Toaster() {
  const { toasts, dismiss } = useToast()

  return (
    <ToastProvider>
      {toasts.map(function ({ id, title, description, action, ...props }) {
        return (
          <Toast key={id} id={id} {...props}>
            <AutoDismiss id={id} duration={props.duration} />
            <div className="grid gap-1">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && (
                <ToastDescription>{description}</ToastDescription>
              )}
            </div>
            {action}
            <ToastClose onClick={() => dismiss(id)} />
          </Toast>
        )
      })}
      <ToastViewport />
    </ToastProvider>
  )
}
