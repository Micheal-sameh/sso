import ZoomableImage from '@/components/shared/ZoomableImage'

interface HeroImageProps {
    alt: string
    /** How wide the image renders, so the browser can pick the smallest file that fits. */
    sizes: string
    className?: string
}

// Keep in sync with the preload in resources/views/app.blade.php.
export const HERO_IMAGE_SRCSET = '/images/hero-banner-768.webp 768w, /images/hero-banner-1376.webp 1376w'

/** The above-the-fold banner: small WebP variants, fetched with high priority, with space reserved before it loads. */
export default function HeroImage({ alt, sizes, className = '' }: HeroImageProps) {
    return (
        <ZoomableImage src="/images/hero-banner-1376.webp" alt={alt} width={1376} height={768}>
            <img
                src="/images/hero-banner-1376.webp"
                srcSet={HERO_IMAGE_SRCSET}
                sizes={sizes}
                width={1376}
                height={768}
                alt={alt}
                fetchPriority="high"
                className={`hero-image ${className}`.trim()}
            />
        </ZoomableImage>
    )
}
