export interface Stage {
    id: number
    name: string
    code: string
    sort_order: number
    users_count?: number
}

export interface UserStageSummary {
    id: number
    name: string
    code: string
}

export interface GroupMember {
    id: number
    name: string
    email: string | null
    membership_code: string
}

export interface GroupMemberOption extends GroupMember {
    is_member: boolean
}

export interface Group {
    id: number
    name: string
    abbreviation: string | null
    description: string | null
    users_count?: number
    users?: GroupMember[]
}

export interface UserGroupSummary {
    id: number
    name: string
}

export interface FamilyMemberSummary {
    id: number
    name: string
    membership_code: string
}

export interface Family {
    id: number
    display_name: string
    users_count?: number
    father: FamilyMemberSummary | null
    mother: FamilyMemberSummary | null
    children?: FamilyMemberSummary[]
}

export interface FamilyMemberOption {
    id: number
    name: string
    email: string | null
    membership_code: string
    current_role: 'father' | 'mother' | 'child' | null
    current_family_name: string | null
}

export interface UserFamilyRef {
    id: number
    role: 'father' | 'mother' | 'child' | null
    father: { id: number; name: string } | null
    mother: { id: number; name: string } | null
    children: { id: number; name: string }[]
}

export interface UserGroupOption {
    id: number
    name: string
    is_member: boolean
}

export interface User {
    id: number
    uuid: string
    membership_code: string
    name: string
    email: string | null
    phone: string | null
    date_of_birth: string | null
    gender: 'male' | 'female' | null
    avatar: string | null
    role: 'superadmin' | 'admin' | 'secretary' | 'user'
    is_active: boolean
    requires_data_update: boolean
    is_admin: boolean
    mfa_enabled: boolean
    mfa_enabled_at: string | null
    mfa_recovery_codes_remaining: number | null
    mfa_recovery_codes_total: number
    /** What an admin chose; null = default (authenticator app). */
    mfa_method: 'authenticator' | 'email' | null
    /** What is actually in force (email only while the address is verified). */
    mfa_method_active: 'authenticator' | 'email'
    can_manage_admin_access: boolean
    stage: UserStageSummary
    email_verified_at: string | null
    created_at: string | null
    updated_at: string | null
    groups: UserGroupSummary[]
    family: UserFamilyRef | null
}

/** Slim user shared with every page (UserDTO::sharedArray). */
export type SharedUser = Pick<
    User,
    'id' | 'name' | 'email' | 'membership_code' | 'avatar' | 'role' | 'is_admin' | 'can_manage_admin_access'
>

export interface PasskeySummary {
    id: number
    name: string
    last_used_at: string | null
    created_at: string | null
}

export interface UserMfa {
    id: number
    is_enabled: boolean
}

export interface OAuthClient {
    id: string
    name: string
    redirect_uris: string[]
    personal_access_client: boolean
    password_client: boolean
    grant_types: string[]
    revoked: boolean
}

export interface ClientMeta {
    id: number
    oauth_client_id: string
    app_name: string
    app_logo_url: string | null
    homepage_url: string | null
    logout_uri: string | null
    is_internal: boolean
    is_verified: boolean
    access_mode: 'all' | 'stage' | 'specific' | 'group' | 'all_except_users' | 'service' | 'selected'
    /** With access_mode 'service' or 'selected': limit to one role; null means servants and students both. */
    service_role?: ServiceRole | null
    /** The user fields this app is sent; null while never customised (the defaults for internal / external apps). */
    shared_claims?: string[] | null
    oauth_client: OAuthClient
    stages?: Stage[]
    allowed_users?: { id: number }[]
    groups?: Group[]
    services?: Service[]
    excluded_users?: { id: number }[]
}

export interface SpecificClientAccess {
    id: string
    app_name: string
    has_access: boolean
}

export interface LiteUser {
    id: number
    name: string
    email: string | null
    membership_code: string
    stage_id: number
}

export interface Token {
    id: string
    user_id: number
    client_id: string
    name: string | null
    scopes: string[]
    revoked: boolean
    created_at: string
    expires_at: string
    client: OAuthClient
    user?: User
}

export interface PaginatedData<T> {
    data: T[]
    current_page: number
    last_page: number
    per_page: number
    total: number
    links: { url: string | null; label: string; active: boolean }[]
}

export interface FlashMessage {
    type: 'success' | 'error' | 'warning' | 'info' | null
    message: string | null
}

export interface SharedProps {
    [key: string]: unknown
    auth: { user: SharedUser | null }
    other_accounts: { id: number; name: string; email: string | null; membership_code: string }[]
    flash: FlashMessage
    csrf_token: string
    errors: Record<string, string>
    locale: string
    direction: 'ltr' | 'rtl'
    turnstile_site_key: string | null
    /** Signed in without a passkey: offer to set one up. */
    passkey_prompt: boolean
}

export type ServiceRole = 'servant' | 'student'

export interface Service {
    id: number
    name: string
    abbreviation: string | null
    description: string | null
    servants_count?: number
    students_count?: number
}

/** A service on a user's page; `role` is null while the user is not in it. */
export interface UserServiceOption {
    id: number
    name: string
    role: ServiceRole | null
}

/** A user on a service's page; `role` is null while they are not in the service. */
export interface ServiceMemberOption {
    id: number
    name: string
    email: string | null
    membership_code: string
    stage_id: number | null
    group_ids: number[]
    role: ServiceRole | null
}
