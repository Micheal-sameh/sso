import { useTranslation } from 'react-i18next'
import ZoomableImage from '@/components/shared/ZoomableImage'

interface PartnersBannerProps {
    /** How wide the banner renders, so the browser can pick the smallest file that fits. */
    sizes: string
    className?: string
}

/** Bottom-of-page strip with the logos of the church services. Lazy-loaded since it sits below the fold. */
export default function PartnersBanner({ sizes, className = '' }: PartnersBannerProps) {
    const { t } = useTranslation('common')

    return (
        <ZoomableImage src="/images/partners-banner-1376.webp" alt={t('welcome.partnersAlt')} width={1376} height={246}>
            <img
                src="/images/partners-banner-1376.webp"
                srcSet="/images/partners-banner-768.webp 768w, /images/partners-banner-1376.webp 1376w"
                sizes={sizes}
                width={1376}
                height={246}
                alt={t('welcome.partnersAlt')}
                loading="lazy"
                decoding="async"
                className={`hero-image ${className}`.trim()}
            />
        </ZoomableImage>
    )
}
