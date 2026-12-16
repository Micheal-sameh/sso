export interface JsonResult<T = unknown> {
    ok: boolean
    status: number
    data: T | null
}

/** A same-origin JSON request with the CSRF token, for the small endpoints that are not Inertia visits. */
export async function sendJson<T = unknown>(method: string, url: string, csrfToken: string, body?: unknown): Promise<JsonResult<T>> {
    const response = await fetch(url, {
        method,
        credentials: 'same-origin',
        headers: {
            'X-CSRF-TOKEN': csrfToken,
            Accept: 'application/json',
            ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
        },
        body: body === undefined ? undefined : JSON.stringify(body),
    })

    let data: T | null = null
    try {
        data = (await response.json()) as T
    } catch {
        // No JSON body (e.g. an empty 204).
    }

    return { ok: response.ok, status: response.status, data }
}
