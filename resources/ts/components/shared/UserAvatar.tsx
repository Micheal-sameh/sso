import AvatarInitials from '@/components/shared/AvatarInitials'

interface UserAvatarProps {
    name: string
    src: string | null | undefined
    size: number
    alt?: string
    className?: string
}

/** A user's photo, or their initials when they have none. */
export default function UserAvatar({ name, src, size, alt = '', className = 'rounded-circle' }: UserAvatarProps) {
    return src ? <img src={src} alt={alt} width={size} height={size} className={className} /> : <AvatarInitials name={name} size={size} />
}
