import { Form, Link, usePage } from '@inertiajs/react';
import { useEffect, useState, type ReactNode } from 'react';

import { AlertIcon, CheckIcon, KeyIcon, LogoutIcon } from '../components/Icons';
import { useAuthUser, useSharedProps } from '../lib/page';

type NavItem = {
    href: string;
    label: string;
    active: (path: string) => boolean;
};

const navItems: NavItem[] = [
    { href: '/', label: '工作台', active: (path) => path === '/' },
    { href: '/courses', label: '课程中心', active: (path) => path.startsWith('/courses') },
    { href: '/standards', label: '标准中心', active: (path) => path.startsWith('/standards') },
];

function navClass(isActive: boolean) {
    return `rounded-lg px-3 py-2 text-sm transition-colors ${
        isActive ? 'bg-indigo-50 font-medium text-indigo-700' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
    }`;
}

export default function AppLayout({ children }: { children: ReactNode }) {
    const user = useAuthUser();
    const shared = useSharedProps();
    const path = usePage().url.split('?')[0];
    const toast = typeof shared.flash?.toast === 'string' ? shared.flash.toast : null;
    const toastType = shared.flash?.toastType === 'error' ? 'error' : 'success';
    const [toastVisible, setToastVisible] = useState(false);

    useEffect(() => {
        if (!toast) {
            return;
        }
        setToastVisible(true);
        const timer = window.setTimeout(() => setToastVisible(false), 4500);

        return () => window.clearTimeout(timer);
    }, [toast]);

    const isAdmin = user?.role === 'admin';
    const items = isAdmin
        ? [...navItems, { href: '/admin/courses', label: '管理后台', active: (p: string) => p.startsWith('/admin') }]
        : navItems;

    return (
        <div className="flex min-h-screen flex-col">
            <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
                <div className="mx-auto flex h-16 w-full max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
                    <Link href="/" className="flex shrink-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white shadow-sm">
                            H
                        </span>
                        <span className="flex flex-col leading-tight">
                            <span className="text-base font-semibold text-slate-900">{shared.name || 'Hub'}</span>
                            <span className="hidden text-[11px] text-slate-400 sm:block">内容创作与运营中心</span>
                        </span>
                    </Link>

                    <nav className="ml-4 hidden items-center gap-1 md:flex">
                        {items.map((item) => (
                            <Link key={item.href} href={item.href} className={navClass(item.active(path))}>
                                {item.label}
                            </Link>
                        ))}
                    </nav>

                    {user && (
                        <div className="ml-auto flex items-center gap-1.5 sm:gap-3">
                            <div className="flex items-center gap-2">
                                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-sm font-medium text-slate-600">
                                    {user.name.slice(0, 1)}
                                </span>
                                <div className="hidden leading-tight sm:block">
                                    <div className="text-sm font-medium text-slate-800">{user.name}</div>
                                    <div className="text-[11px] text-slate-400">
                                        {user.role === 'admin' ? '管理员' : '成员'}
                                    </div>
                                </div>
                            </div>
                            <Link
                                href="/account/password"
                                className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-800"
                                title="修改密码"
                                aria-label="修改密码"
                            >
                                <KeyIcon className="h-4.5 w-4.5" />
                            </Link>
                            <Form action="/logout" method="post">
                                {({ processing }) => (
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                                        title="退出登录"
                                        aria-label="退出登录"
                                    >
                                        <LogoutIcon className="h-4.5 w-4.5" />
                                    </button>
                                )}
                            </Form>
                        </div>
                    )}
                </div>

                <div className="flex gap-1 overflow-x-auto border-t border-slate-100 px-4 py-2 md:hidden">
                    {items.map((item) => (
                        <Link key={item.href} href={item.href} className={`${navClass(item.active(path))} shrink-0`}>
                            {item.label}
                        </Link>
                    ))}
                </div>
            </header>

            {toast && toastVisible && (
                <div className="pointer-events-none fixed inset-x-0 top-20 z-50 flex justify-center px-4">
                    <div
                        role="status"
                        className={`pointer-events-auto flex items-center gap-2 rounded-xl border bg-white px-4 py-3 text-sm shadow-lg ${
                            toastType === 'error'
                                ? 'border-rose-200 text-rose-700'
                                : 'border-emerald-200 text-emerald-700'
                        }`}
                    >
                        {toastType === 'error' ? (
                            <AlertIcon className="h-4.5 w-4.5 shrink-0" />
                        ) : (
                            <CheckIcon className="h-4.5 w-4.5 shrink-0" />
                        )}
                        <span>{toast}</span>
                        <button
                            type="button"
                            onClick={() => setToastVisible(false)}
                            className="ml-2 text-xs text-slate-400 hover:text-slate-600"
                        >
                            关闭
                        </button>
                    </div>
                </div>
            )}

            <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6 lg:px-8">{children}</main>

            <footer className="border-t border-slate-200 bg-white py-5 text-center text-xs text-slate-400">
                内部系统 · 仅限公司员工使用
            </footer>
        </div>
    );
}
