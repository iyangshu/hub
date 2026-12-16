function readCookie(name: string): string | null {
    const prefix = `${name}=`;
    for (const part of document.cookie.split('; ')) {
        if (part.startsWith(prefix)) {
            return decodeURIComponent(part.slice(prefix.length));
        }
    }

    return null;
}

type RequestOptions = {
    keepalive?: boolean;
};

// jsonRequest calls the app's JSON endpoints with the session cookie and CSRF token.
export async function jsonRequest<T>(
    method: 'POST' | 'PUT' | 'PATCH' | 'DELETE',
    url: string,
    body?: unknown,
    options: RequestOptions = {},
): Promise<T> {
    const headers: Record<string, string> = {
        Accept: 'application/json',
        'X-Requested-With': 'XMLHttpRequest',
    };
    if (body !== undefined) {
        headers['Content-Type'] = 'application/json';
    }
    const token = readCookie('XSRF-TOKEN');
    if (token) {
        headers['X-XSRF-TOKEN'] = token;
    }

    const response = await fetch(url, {
        method,
        headers,
        credentials: 'same-origin',
        keepalive: options.keepalive,
        body: body !== undefined ? JSON.stringify(body) : undefined,
    });

    if (!response.ok) {
        let message = `请求失败（${response.status}）`;
        try {
            const data = (await response.json()) as { message?: string; errors?: Record<string, string[]> };
            if (data.errors) {
                const first = Object.values(data.errors)[0];
                if (first && first.length > 0) {
                    message = first[0];
                }
            } else if (data.message) {
                message = data.message;
            }
        } catch {
            // keep the generic message when the body is not JSON
        }
        throw new Error(message);
    }

    if (response.status === 204) {
        return undefined as T;
    }

    return (await response.json()) as T;
}
