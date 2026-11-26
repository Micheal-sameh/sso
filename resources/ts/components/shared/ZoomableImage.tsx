import { useCallback, useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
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

    const close = useCallback(() => setOpen(false), [])

    const openViewer = () => {
        setZoom(MIN_ZOOM)
        setBaseWidth(fitWidth(width, height))
        setOpen(true)
    }

    useEffect(() => {
        if (!open) {
            return
        }

        const onKey = (e: KeyboardEvent) => {
            if (e.key === 'Escape') close()
            if (e.key === '+' || e.key === '=') setZoom((z) => clampZoom(z * ZOOM_STEP))
            if (e.key === '-') setZoom((z) => clampZoom(z / ZOOM_STEP))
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
        }
    }, [open, width, height, close])

    // Native listeners: Ctrl + wheel must be non-passive to stop the browser zooming the whole page,
    // and mouse drag pans the zoomed image (touch screens already pan by scrolling).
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
    }, [open])

    return (
        <>
            <button type="button" className="zoomable-image" onClick={openViewer} aria-label={t('actions.zoomImage')}>
                {children}
            </button>

            {open &&
                createPortal(
                    <div className="image-lightbox" role="dialog" aria-modal="true" aria-label={alt} onClick={close}>
                        <div className="image-lightbox-toolbar" onClick={(e) => e.stopPropagation()}>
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
                            <button type="button" className="image-lightbox-button ms-2" aria-label={t('actions.close')} onClick={close} autoFocus>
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
                                onClick={(e) => e.stopPropagation()}
                                onDoubleClick={() => setZoom((z) => (z > MIN_ZOOM ? MIN_ZOOM : 2))}
                            />
                        </div>
                    </div>,
                    document.body,
                )}
        </>
    )
}
