import { usePage } from '@inertiajs/react';

import type { SharedProps, User } from '../types';

export function useSharedProps(): SharedProps {
    return usePage().props as unknown as SharedProps;
}

export function useAuthUser(): User | null {
    return useSharedProps().auth?.user ?? null;
}

export function useErrors(): Record<string, string> {
    return useSharedProps().errors ?? {};
}
