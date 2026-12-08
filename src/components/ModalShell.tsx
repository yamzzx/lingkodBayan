import { useEffect, useId, useRef, type ReactNode } from 'react'

interface ModalShellProps {
  title: string
  onClose: () => void
  children: ReactNode
  backgroundImage?: string
  backdropClassName?: string
}

/** Shared accessible behavior for the app's modal workflows. */
export function ModalShell({ title, onClose, children, backgroundImage, backdropClassName }: ModalShellProps) {
  const titleId = useId()
  const dialogRef = useRef<HTMLElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
    const focusable = () =>
      Array.from(
        dialogRef.current?.querySelectorAll<HTMLElement>(
          'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])',
        ) ?? [],
      ).filter((element) => element.getAttribute('aria-hidden') !== 'true')

    const initialFocus =
      dialogRef.current?.querySelector<HTMLElement>(
        'input:not(:disabled), select:not(:disabled), textarea:not(:disabled)',
      ) ?? focusable()[0]
    initialFocus?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCloseRef.current()
        return
      }
      if (event.key !== 'Tab') return

      const elements = focusable()
      const first = elements[0]
      const last = elements[elements.length - 1]
      if (!first || !last) return
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault()
        last.focus()
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus?.focus()
    }
  }, [])

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-y-auto p-3 backdrop-blur-sm sm:p-6 ${backdropClassName ?? (backgroundImage ? 'bg-cover bg-center' : 'bg-slate-950')}`}
      style={
        backgroundImage
          ? {
              backgroundImage: `linear-gradient(rgba(16, 40, 71, 0.58), rgba(16, 40, 71, 0.58)), url('${backgroundImage}')`,
            }
          : undefined
      }
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="my-auto max-h-[calc(100dvh-1.5rem)] w-full overflow-y-auto overscroll-contain sm:max-h-[calc(100dvh-3rem)]"
      >
        <h2 id={titleId} className="sr-only">
          {title}
        </h2>
        {children}
      </section>
    </div>
  )
}
