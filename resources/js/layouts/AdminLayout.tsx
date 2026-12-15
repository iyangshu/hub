import { Link, usePage } from '@inertiajs/react';
import type { ReactNode } from 'react';

import AppLayout from './AppLayout';

type Props = {
    title: string;
    description?: string;
    actions?: ReactNode;
    children: ReactNode;
};

const tabs = [
    {
        href: '/admin/courses',
        label: '课程管理',
        active: (path: string) => path.startsWith('/admin/courses') || path.startsWith('/admin/lessons'),
    },
    {
        href: '/admin/standards',
        label: '标准管理',
        active: (path: string) => path.startsWith('/admin/standards') || path.startsWith('/admin/standard-versions'),
    },
    { href: '/admin/categories', label: '分类管理', active: (path: string) => path.startsWith('/admin/categories') },
    { href: '/admin/users', label: '账号管理', active: (path: string) => path.startsWith('/admin/users') },
];

export default function AdminLayout({ title, description, actions, children }: Props) {
    const path = usePage().url.split('?')[0];

    return (
        <AppLayout>
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-xs font-medium tracking-wider text-indigo-600 uppercase">管理后台</p>
                        <h1 className="mt-1 text-2xl font-semibold text-slate-900">{title}</h1>
                        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
                    </div>
                    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
                </div>

                <nav className="flex gap-1 overflow-x-auto rounded-xl border border-slate-200 bg-white p-1.5">
                    {tabs.map((tab) => (
                        <Link
                            key={tab.href}
                            href={tab.href}
                            className={`shrink-0 rounded-lg px-3.5 py-2 text-sm transition-colors ${
                                tab.active(path)
                                    ? 'bg-indigo-600 font-medium text-white'
                                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                            }`}
                        >
                            {tab.label}
                        </Link>
                    ))}
                </nav>

                {children}
            </div>
        </AppLayout>
    );
}
