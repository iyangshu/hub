import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import EmptyState from '../../components/EmptyState';
import { ArrowRightIcon, PinIcon, SearchIcon, ShieldIcon } from '../../components/Icons';
import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';
import { formatDate } from '../../lib/format';
import type { Category, Paginator, Standard } from '../../types';

type Props = {
    standards: Paginator<Standard>;
    categories: Category[];
    filters: {
        q: string;
        category: number;
    };
};

export default function Index({ standards, categories, filters }: Props) {
    const [q, setQ] = useState(filters.q ?? '');

    function visit(category: number, keyword: string) {
        const params: Record<string, string | number> = {};
        if (keyword.trim() !== '') {
            params.q = keyword.trim();
        }
        if (category > 0) {
            params.category = category;
        }
        router.get('/standards', params, { preserveState: true, replace: true, preserveScroll: true });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        visit(filters.category ?? 0, q);
    }

    return (
        <AppLayout>
            <Head title="标准中心" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold text-slate-900">标准中心</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            视频发布审核标准与运营规范，仅展示各标准当前的现行版本
                        </p>
                    </div>
                    <form onSubmit={submit} className="relative w-full sm:w-72">
                        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="搜索标准名称或简介"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                        />
                    </form>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => visit(0, q)}
                        className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                            !filters.category
                                ? 'border-indigo-600 bg-indigo-600 font-medium text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                        }`}
                    >
                        全部
                    </button>
                    {categories.map((category) => (
                        <button
                            key={category.id}
                            type="button"
                            onClick={() => visit(category.id, q)}
                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                                filters.category === category.id
                                    ? 'border-indigo-600 bg-indigo-600 font-medium text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                            }`}
                        >
                            {category.name}
                        </button>
                    ))}
                    {(filters.q || filters.category > 0) && (
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                router.get('/standards', {}, { preserveState: true, replace: true });
                            }}
                            className="px-2 py-1.5 text-sm text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                        >
                            清除筛选
                        </button>
                    )}
                </div>

                {standards.data.length === 0 ? (
                    <EmptyState
                        icon={<ShieldIcon className="h-6 w-6" />}
                        title={filters.q || filters.category ? '没有找到匹配的标准' : '暂无现行标准'}
                        description={
                            filters.q || filters.category
                                ? '换个关键词或分类试试，或清除当前筛选条件。'
                                : '管理员发布标准版本后，会显示在这里。'
                        }
                    />
                ) : (
                    <div className="grid gap-4 md:grid-cols-2">
                        {standards.data.map((standard) => (
                            <Link
                                key={standard.id}
                                href={`/standards/${standard.id}`}
                                className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-6"
                            >
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                    {standard.is_pinned && (
                                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                                            <PinIcon className="h-3 w-3" />
                                            置顶
                                        </span>
                                    )}
                                    {standard.category && (
                                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                                            {standard.category.name}
                                        </span>
                                    )}
                                    {standard.current_version && (
                                        <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                                            现行版本 {standard.current_version.version_no}
                                        </span>
                                    )}
                                </div>
                                <h2 className="mt-3 text-lg font-semibold text-slate-900 group-hover:text-indigo-700">
                                    {standard.title}
                                </h2>
                                <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
                                    {standard.summary || '暂无简介'}
                                </p>
                                <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4 text-xs text-slate-400">
                                    <span>生效日期：{formatDate(standard.current_version?.effective_at)}</span>
                                    <span className="inline-flex items-center gap-1 font-medium text-indigo-600">
                                        查看标准
                                        <ArrowRightIcon className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                                    </span>
                                </div>
                            </Link>
                        ))}
                    </div>
                )}

                <Pagination paginator={standards} />
            </div>
        </AppLayout>
    );
}
