import { useCallback, useEffect, useRef, useState } from 'react'
import type { Dispatch, ReactNode, RefObject, SetStateAction } from 'react'
import { createPortal } from 'react-dom'
import { useTranslation } from 'react-i18next'

interface ZoomableImageProps {
    /** Full-resolution file shown in the viewer. */
    src: string
    alt: string
    /** Natural size of `src`, used to fit it to the screen before zooming. */
    width: number
    height: number
    /** The inline image the user taps. */
    children: ReactNode
}

const MIN_ZOOM = 1
const MAX_ZOOM = 4
const ZOOM_STEP = 1.5
// Room kept around the image: the toolbar above it and a gutter on each side.
const TOOLBAR_SPACE = 80 // 64px top padding (clears the toolbar) + 16px bottom, see .image-lightbox-scroll
const GUTTER = 16

const clampZoom = (zoom: number) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, zoom))

/** Width that fits the whole image on screen, never enlarged past its natural size. */
function fitWidth(width: number, height: number): number {
    const availableWidth = window.innerWidth - GUTTER * 2
    const availableHeight = window.innerHeight - TOOLBAR_SPACE - GUTTER

    return Math.max(1, Math.min(width, availableWidth, (availableHeight * width) / height))
}

/**
 * Tap an image to open it full screen, fitted to the screen. Zoom with the +/− buttons,
 * a double click or tap, Ctrl + mouse wheel, or a pinch on touch screens; when zoomed in,
 * scroll or drag to move around the image.
 */
export default function ZoomableImage({ src, alt, width, height, children }: ZoomableImageProps) {
    const { t } = useTranslation('common')
    const [open, setOpen] = useState(false)
    const [zoom, setZoom] = useState(MIN_ZOOM)
    const [baseWidth, setBaseWidth] = useState(width)
    const scrollRef = useRef<HTMLDivElement>(null)
    const triggerRef = useRef<HTMLButtonElement>(null)
    const dialogRef = useRef<HTMLDivElement>(null)
    const closeRef = useRef<HTMLButtonElement>(null)

    const close = useCallback(() => setOpen(false), [])

    const openViewer = () => {
        setZoom(MIN_ZOOM)
        setBaseWidth(fitWidth(width, height))
        setOpen(true)
    }

    useViewerWindow({
        open,
        size: { width, height },
        actions: { close, setZoom, setBaseWidth },
        refs: { dialog: dialogRef, trigger: triggerRef, close: closeRef },
    })
    usePointerZoomAndPan(open, scrollRef, setZoom)
    useCloseOnBackdropClick(open, dialogRef, scrollRef, close)

    return (
        <>
            <button
                ref={triggerRef}
                type="button"
                className="zoomable-image"
                onClick={openViewer}
                aria-label={`${t('actions.zoomImage')}: ${alt}`}
            >
                {children}
            </button>

            {open &&
                createPortal(
                    <div ref={dialogRef} className="image-lightbox" role="dialog" aria-modal="true" aria-label={alt}>
                        <div className="image-lightbox-toolbar">
                            <button
                                type="button"
                                className="image-lightbox-button"
                                aria-label={t('actions.zoomOut')}
                                disabled={zoom <= MIN_ZOOM}
                                onClick={() => setZoom((z) => clampZoom(z / ZOOM_STEP))}
                            >
                                <i className="bi bi-zoom-out" />
                            </button>
                            <span className="image-lightbox-level">{Math.round(zoom * 100)}%</span>
                            <button
                                type="button"
                                className="image-lightbox-button"
                                aria-label={t('actions.zoomIn')}
                                disabled={zoom >= MAX_ZOOM}
                                onClick={() => setZoom((z) => clampZoom(z * ZOOM_STEP))}
                            >
                                <i className="bi bi-zoom-in" />
                            </button>
                            <button type="button" className="image-lightbox-button ms-2" aria-label={t('actions.close')} onClick={close} ref={closeRef}>
                                <i className="bi bi-x-lg" />
                            </button>
                        </div>
                        <div className="image-lightbox-scroll" ref={scrollRef}>
                            <img
                                src={src}
                                alt={alt}
                                draggable={false}
                                style={{ width: baseWidth * zoom }}
                                className={zoom > MIN_ZOOM ? 'is-zoomed' : ''}
                                onDoubleClick={() => setZoom((z) => (z > MIN_ZOOM ? MIN_ZOOM : 2))}
                            />
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    )
}

type ZoomSetter = Dispatch<SetStateAction<number>>

/** Keys that zoom the open viewer, and what each does to the zoom level. */
const KEY_ZOOM: Record<string, (zoom: number) => number> = {
    '+': (z) => clampZoom(z * ZOOM_STEP),
    '=': (z) => clampZoom(z * ZOOM_STEP),
    '-': (z) => clampZoom(z / ZOOM_STEP),
}

/** Keeps Tab inside the dialog: wraps from the last button to the first and back. */
function trapTabFocus(e: KeyboardEvent, dialog: HTMLElement) {
    const focusable = Array.from(dialog.querySelectorAll<HTMLButtonElement>('button:not([disabled])'))
    if (focusable.length === 0) return
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    const active = document.activeElement
    if (!dialog.contains(active)) {
        e.preventDefault()
        first.focus()
    } else if (e.shiftKey && active === first) {
        e.preventDefault()
        last.focus()
    } else if (!e.shiftKey && active === last) {
        e.preventDefault()
        first.focus()
    }
}

interface ViewerWindowOptions {
    open: boolean
    /** Natural size of the image, used to refit it when the window resizes. */
    size: { width: number; height: number }
    actions: ViewerActions
    refs: ViewerRefs
}

/** State setters and callbacks the viewer's keyboard and resize handlers call. */
interface ViewerActions {
    close: () => void
    setZoom: ZoomSetter
    setBaseWidth: (width: number) => void
}

/** The viewer's dialog, the image button that opened it, and its close button. */
interface ViewerRefs {
    dialog: RefObject<HTMLDivElement | null>
    trigger: RefObject<HTMLButtonElement | null>
    close: RefObject<HTMLButtonElement | null>
}

/**
 * While the viewer is open: keyboard shortcuts (Escape, Tab trap, +/−), refit on resize,
 * and no page scrolling behind it. Focus moves to the close button when it opens and
 * returns to the trigger when it closes.
 */
function useViewerWindow({ open, size, actions, refs }: ViewerWindowOptions) {
    // Pull the values out so the effect depends on the stable values and ref objects,
    // not the wrapper objects, which are new every render.
    const { width, height } = size
    const { close, setZoom, setBaseWidth } = actions
    const { dialog: dialogRef, trigger: triggerRef, close: closeRef } = refs

    useEffect(() => {
        if (!open) {
            return
        }

        const trigger = triggerRef.current
        closeRef.current?.focus()

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close()
            // Keep Tab inside the viewer while it is open.
            if (e.key === 'Tab' && dialogRef.current) trapTabFocus(e, dialogRef.current)
            const zoomBy = KEY_ZOOM[e.key]
            if (zoomBy) setZoom(zoomBy)
        }
        const onResize = () => setBaseWidth(fitWidth(width, height))
        const previousOverflow = document.body.style.overflow

        document.body.style.overflow = 'hidden'
        window.addEventListener('keydown', onKey)
        window.addEventListener('resize', onResize)

        return () => {
            document.body.style.overflow = previousOverflow
            window.removeEventListener('keydown', onKey)
            window.removeEventListener('resize', onResize)
            // Hand focus back to the image that opened the viewer.
            trigger?.focus()
        }
    }, [open, width, height, close, setZoom, setBaseWidth, dialogRef, triggerRef, closeRef])
}

/**
 * A click on the dark backdrop around the image closes the viewer; clicks on the image or
 * the toolbar do not. (Keyboard users close it with Escape or the close button.)
 */
function useCloseOnBackdropClick(
    open: boolean,
    dialogRef: RefObject<HTMLDivElement | null>,
    scrollRef: RefObject<HTMLDivElement | null>,
    close: () => void,
) {
    useEffect(() => {
        const dialog = dialogRef.current
        if (!open || !dialog) {
            return
        }

        const onClick = (e: MouseEvent) => {
            if (e.target === dialog || e.target === scrollRef.current) close()
        }

        dialog.addEventListener('click', onClick)
        return () => dialog.removeEventListener('click', onClick)
    }, [open, dialogRef, scrollRef, close])
}

/**
 * Native listeners: Ctrl + wheel must be non-passive to stop the browser zooming the whole page,
 * and mouse drag pans the zoomed image (touch screens already pan by scrolling).
 */
function usePointerZoomAndPan(open: boolean, scrollRef: RefObject<HTMLDivElement | null>, setZoom: ZoomSetter) {
    useEffect(() => {
        const scroller = scrollRef.current
        if (!open || !scroller) {
            return
        }

        const onWheel = (e: WheelEvent) => {
            // Plain wheel scrolls; Ctrl + wheel (also how browsers report a trackpad pinch) zooms.
            if (!e.ctrlKey) return
            e.preventDefault()
            setZoom((z) => clampZoom(z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)))
        }

        let drag: { x: number; y: number; left: number; top: number } | null = null
        let moved = false

        const onPointerDown = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse' || e.button !== 0) return
            drag = { x: e.clientX, y: e.clientY, left: scroller.scrollLeft, top: scroller.scrollTop }
            moved = false
        }
        const onPointerMove = (e: PointerEvent) => {
            if (!drag) return
            const dx = e.clientX - drag.x
            const dy = e.clientY - drag.y
            if (Math.abs(dx) + Math.abs(dy) > 4) moved = true
            scroller.scrollLeft = drag.left - dx
            scroller.scrollTop = drag.top - dy
        }
        const onPointerUp = () => {
            drag = null
        }
        // A drag that ends over the backdrop must not count as a click that closes the viewer.
        const onClickCapture = (e: MouseEvent) => {
            if (moved) {
                e.stopPropagation()
                moved = false
            }
        }

        scroller.addEventListener('wheel', onWheel, { passive: false })
        scroller.addEventListener('pointerdown', onPointerDown)
        window.addEventListener('pointermove', onPointerMove)
        window.addEventListener('pointerup', onPointerUp)
        scroller.addEventListener('click', onClickCapture, true)

        return () => {
            scroller.removeEventListener('wheel', onWheel)
            scroller.removeEventListener('pointerdown', onPointerDown)
            window.removeEventListener('pointermove', onPointerMove)
            window.removeEventListener('pointerup', onPointerUp)
            scroller.removeEventListener('click', onClickCapture, true)
        }
    }, [open, scrollRef, setZoom])
}
