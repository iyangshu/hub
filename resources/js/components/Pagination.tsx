import { Link } from '@inertiajs/react';

import type { Paginator } from '../types';

type Props = {
    paginator: Pick<
        Paginator<unknown>,
        'current_page' | 'last_page' | 'prev_page_url' | 'next_page_url' | 'links' | 'total'
    >;
};

export default function Pagination({ paginator }: Props) {
    if (!paginator || paginator.last_page <= 1) {
        return null;
    }

    const pages = (paginator.links ?? []).filter((link) => typeof link.page === 'number' && /^\d+$/.test(link.label));

    const base =
        'inline-flex h-9 min-w-9 items-center justify-center rounded-lg border px-3 text-sm transition-colors select-none';

    return (
        <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label="分页">
            <p className="text-sm text-slate-500">
                共 {paginator.total} 条，第 {paginator.current_page} / {paginator.last_page} 页
            </p>
            <div className="flex flex-wrap items-center gap-1.5">
                {paginator.prev_page_url ? (
                    <Link
                        href={paginator.prev_page_url}
                        className={`${base} border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600`}
                    >
                        上一页
                    </Link>
                ) : (
                    <span className={`${base} border-slate-100 bg-slate-50 text-slate-300`}>上一页</span>
                )}

                {pages.map((link, index) =>
                    link.url ? (
                        <Link
                            key={`${link.label}-${index}`}
                            href={link.url}
                            className={`${base} ${
                                link.active
                                    ? 'border-indigo-600 bg-indigo-600 font-medium text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600'
                            }`}
                            aria-current={link.active ? 'page' : undefined}
                        >
                            {link.label}
                        </Link>
                    ) : (
                        <span key={`${link.label}-${index}`} className={`${base} border-transparent text-slate-400`}>
                            {link.label}
                        </span>
                    ),
                )}

                {paginator.next_page_url ? (
                    <Link
                        href={paginator.next_page_url}
                        className={`${base} border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-600`}
                    >
                        下一页
                    </Link>
                ) : (
                    <span className={`${base} border-slate-100 bg-slate-50 text-slate-300`}>下一页</span>
                )}
            </div>
        </nav>
    );
}
