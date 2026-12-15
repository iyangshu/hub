import { Head, Link } from '@inertiajs/react';

import EmptyState from '../../components/EmptyState';
import { AlertIcon, ArrowLeftIcon, PinIcon, ShieldIcon } from '../../components/Icons';
import StandardContent from '../../components/StandardContent';
import AppLayout from '../../layouts/AppLayout';
import { formatDate, formatDateTime, standardStatusLabels } from '../../lib/format';
import type { Standard, StandardVersion } from '../../types';

type Props = {
    standard: Standard;
    versions: StandardVersion[];
    canManage: boolean;
};

function statusClass(status: string) {
    if (status === 'effective') {
        return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'draft') {
        return 'bg-amber-50 text-amber-700';
    }

    return 'bg-slate-100 text-slate-600';
}

export default function Show({ standard, versions, canManage }: Props) {
    const current = standard.current_version;
    const hasCurrent = Boolean(current && current.status === 'effective');

    return (
        <AppLayout>
            <Head title={standard.title} />
            <div className="space-y-6">
                <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Link href="/standards" className="inline-flex items-center gap-1 hover:text-indigo-600">
                        <ArrowLeftIcon className="h-3.5 w-3.5" />
                        标准中心
                    </Link>
                    <span className="text-slate-300">/</span>
                    {standard.category && (
                        <>
                            <span>{standard.category.name}</span>
                            <span className="text-slate-300">/</span>
                        </>
                    )}
                    <span className="text-slate-800">{standard.title}</span>
                </nav>

                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        {standard.is_pinned && (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                                <PinIcon className="h-3 w-3" />
                                置顶标准
                            </span>
                        )}
                        {standard.category && (
                            <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                                {standard.category.name}
                            </span>
                        )}
                        {hasCurrent && current && (
                            <span className="rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700">
                                现行版本 {current.version_no}
                            </span>
                        )}
                    </div>
                    <h1 className="mt-4 text-2xl leading-snug font-semibold text-slate-900 sm:text-3xl">
                        {standard.title}
                    </h1>
                    {standard.summary && (
                        <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                            {standard.summary}
                        </p>
                    )}

                    {hasCurrent && current ? (
                        <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-3 border-t border-slate-100 pt-5 text-sm">
                            <div>
                                <dt className="text-xs text-slate-400">现行版本</dt>
                                <dd className="mt-1 font-medium text-slate-800">{current.version_no}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-400">生效日期</dt>
                                <dd className="mt-1 text-slate-700">{formatDate(current.effective_at)}</dd>
                            </div>
                            <div>
                                <dt className="text-xs text-slate-400">正文形式</dt>
                                <dd className="mt-1 text-slate-700">
                                    {current.content_type === 'pdf' ? 'PDF 文档' : '在线正文'}
                                </dd>
                            </div>
                        </dl>
                    ) : (
                        <div className="mt-5 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                            <AlertIcon className="h-4 w-4 shrink-0" />
                            该标准暂无现行版本。
                        </div>
                    )}

                    {canManage && (
                        <div className="mt-6">
                            <Link
                                href={`/admin/standards/${standard.id}/edit`}
                                className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                            >
                                管理标准
                            </Link>
                        </div>
                    )}
                </section>

                <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                        <h2 className="mb-5 text-lg font-semibold text-slate-900">标准正文</h2>
                        {hasCurrent && current ? (
                            <StandardContent version={current} />
                        ) : (
                            <EmptyState
                                icon={<ShieldIcon className="h-6 w-6" />}
                                title="暂无现行正文"
                                description="发布标准版本后，正文会显示在这里。"
                            />
                        )}
                    </section>

                    <aside className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:sticky lg:top-24">
                        <h2 className="text-sm font-semibold text-slate-900">版本记录</h2>
                        <p className="mt-1 text-xs text-slate-400">共 {versions.length} 个版本</p>

                        {versions.length === 0 ? (
                            <p className="mt-4 text-sm text-slate-400">暂无版本记录。</p>
                        ) : (
                            <ol className="mt-4 space-y-3">
                                {versions.map((version) => {
                                    const isCurrent = current?.id === version.id;

                                    return (
                                        <li
                                            key={version.id}
                                            className={`rounded-xl border p-3 text-sm ${
                                                isCurrent
                                                    ? 'border-emerald-200 bg-emerald-50/40'
                                                    : 'border-slate-200 bg-white'
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center gap-2">
                                                <span className="font-medium text-slate-800">{version.version_no}</span>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${statusClass(version.status)}`}
                                                >
                                                    {standardStatusLabels[version.status] ?? version.status}
                                                </span>
                                            </div>
                                            <div className="mt-1.5 text-xs text-slate-400">
                                                生效日期：{formatDate(version.effective_at)}
                                            </div>
                                            {version.change_note && (
                                                <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">
                                                    {version.change_note}
                                                </p>
                                            )}
                                            <div className="mt-2.5 flex flex-wrap gap-2 text-xs">
                                                <Link
                                                    href={`/standards/${standard.id}/versions/${version.id}`}
                                                    className="font-medium text-indigo-600 hover:text-indigo-700"
                                                >
                                                    查看此版本
                                                </Link>
                                                {canManage && version.status === 'draft' && (
                                                    <Link
                                                        href={`/admin/standard-versions/${version.id}/edit`}
                                                        className="text-amber-700 hover:text-amber-800"
                                                    >
                                                        编辑草稿
                                                    </Link>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}

                        <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-relaxed text-slate-400">
                            最近更新：{formatDateTime(standard.updated_at)}
                        </p>
                    </aside>
                </div>
            </div>
        </AppLayout>
    );
}
