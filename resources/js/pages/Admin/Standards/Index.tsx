import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import EmptyState from '../../../components/EmptyState';
import { PlusIcon, SearchIcon, ShieldIcon } from '../../../components/Icons';
import Pagination from '../../../components/Pagination';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatDate, formatDateTime, standardStatusLabels } from '../../../lib/format';
import { inputClass, primaryButton, secondaryButton, smallLink } from '../../../lib/ui';
import type { Paginator, Standard } from '../../../types';

type Props = {
    standards: Paginator<Standard>;
    filters: {
        q: string;
    };
};

export function versionStatusBadge(status?: string): string {
    if (status === 'effective') {
        return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'draft') {
        return 'bg-amber-50 text-amber-700';
    }

    return 'bg-slate-100 text-slate-500';
}

export default function Index({ standards, filters }: Props) {
    const [q, setQ] = useState(filters.q ?? '');

    function submit(event: FormEvent) {
        event.preventDefault();
        const params: Record<string, string> = {};
        if (q.trim() !== '') {
            params.q = q.trim();
        }
        router.get('/admin/standards', params, { preserveState: true, replace: true, preserveScroll: true });
    }

    return (
        <AdminLayout
            title="标准管理"
            description="管理视频发布审核标准与运营规范，按版本发布，历史版本自动归档保留。"
            actions={
                <Link href="/admin/standards/create" className={primaryButton}>
                    <PlusIcon className="h-4 w-4" />
                    新建标准
                </Link>
            }
        >
            <Head title="标准管理" />

            <form
                onSubmit={submit}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                <div className="relative min-w-56 flex-1">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={q}
                        onChange={(event) => setQ(event.target.value)}
                        placeholder="搜索标准名称"
                        className={`${inputClass} pl-9`}
                    />
                </div>
                <button type="submit" className={secondaryButton}>
                    搜索
                </button>
                {filters.q && (
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            router.get('/admin/standards', {}, { preserveState: true, replace: true });
                        }}
                        className="text-sm text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                    >
                        重置
                    </button>
                )}
            </form>

            {standards.data.length === 0 ? (
                <EmptyState
                    icon={<ShieldIcon className="h-6 w-6" />}
                    title={filters.q ? '没有找到匹配的标准' : '还没有标准'}
                    description={
                        filters.q ? '换个关键词试试。' : '点击右上角“新建标准”，创建第一个审核标准或运营规范。'
                    }
                    action={
                        !filters.q ? (
                            <Link href="/admin/standards/create" className={primaryButton}>
                                <PlusIcon className="h-4 w-4" />
                                新建标准
                            </Link>
                        ) : undefined
                    }
                />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[860px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">标准名称</th>
                                    <th className="px-4 py-3 font-medium">分类</th>
                                    <th className="px-4 py-3 font-medium">现行版本</th>
                                    <th className="px-4 py-3 font-medium">生效日期</th>
                                    <th className="px-4 py-3 font-medium">最近更新</th>
                                    <th className="px-5 py-3 text-right font-medium">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {standards.data.map((standard) => {
                                    const current = standard.current_version;
                                    const effective = current?.status === 'effective';

                                    return (
                                        <tr key={standard.id} className="hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <Link
                                                        href={`/admin/standards/${standard.id}/edit`}
                                                        className="font-medium text-slate-800 hover:text-indigo-700"
                                                    >
                                                        {standard.title}
                                                    </Link>
                                                    {standard.is_pinned && (
                                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                            置顶
                                                        </span>
                                                    )}
                                                </div>
                                                {standard.summary && (
                                                    <p className="mt-1 line-clamp-1 max-w-md text-xs text-slate-400">
                                                        {standard.summary}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-slate-600">
                                                {standard.category?.name ?? (
                                                    <span className="text-slate-300">未分类</span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                {effective && current ? (
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${versionStatusBadge(current.status)}`}
                                                    >
                                                        现行 · {current.version_no}
                                                    </span>
                                                ) : current ? (
                                                    <span
                                                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${versionStatusBadge(current.status)}`}
                                                    >
                                                        {standardStatusLabels[current.status] ?? current.status} ·{' '}
                                                        {current.version_no}
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-500">
                                                        未发布
                                                    </span>
                                                )}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500">
                                                {formatDate(current?.effective_at)}
                                            </td>
                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500">
                                                {formatDateTime(standard.updated_at)}
                                            </td>
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                                                    <Link
                                                        href={`/admin/standards/${standard.id}/edit`}
                                                        className={smallLink}
                                                    >
                                                        编辑
                                                    </Link>
                                                    {effective && (
                                                        <Link
                                                            href={`/standards/${standard.id}`}
                                                            className="text-sm text-slate-500 hover:text-slate-700"
                                                        >
                                                            查看
                                                        </Link>
                                                    )}
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <Pagination paginator={standards} />
        </AdminLayout>
    );
}
