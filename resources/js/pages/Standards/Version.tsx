import { Head, Link } from '@inertiajs/react';

import { ArrowLeftIcon } from '../../components/Icons';
import StandardContent from '../../components/StandardContent';
import AppLayout from '../../layouts/AppLayout';
import { formatDate, standardStatusLabels } from '../../lib/format';
import type { Standard, StandardVersion } from '../../types';

type Props = {
    standard: Standard;
    version: StandardVersion;
    canManage: boolean;
};

export default function Version({ standard, version, canManage }: Props) {
    return (
        <AppLayout>
            <Head title={`${standard.title} · ${version.version_no}`} />
            <div className="space-y-6">
                <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Link href="/standards" className="hover:text-indigo-600">
                        标准中心
                    </Link>
                    <span className="text-slate-300">/</span>
                    <Link href={`/standards/${standard.id}`} className="hover:text-indigo-600">
                        {standard.title}
                    </Link>
                    <span className="text-slate-300">/</span>
                    <span className="text-slate-800">{version.version_no}</span>
                </nav>

                {version.status === 'draft' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        当前查看的是草稿版本，仅管理员可见，尚未生效。
                    </div>
                )}

                <section className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                        <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                            {version.version_no}
                        </span>
                        <span
                            className={`rounded-full px-2.5 py-1 font-medium ${
                                version.status === 'effective'
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : version.status === 'draft'
                                      ? 'bg-amber-50 text-amber-700'
                                      : 'bg-slate-100 text-slate-600'
                            }`}
                        >
                            {standardStatusLabels[version.status] ?? version.status}
                        </span>
                    </div>
                    <h1 className="mt-3 text-2xl leading-snug font-semibold text-slate-900">
                        {standard.title} · {version.version_no}
                    </h1>
                    <dl className="mt-5 flex flex-wrap gap-x-10 gap-y-3 border-t border-slate-100 pt-5 text-sm">
                        <div>
                            <dt className="text-xs text-slate-400">生效日期</dt>
                            <dd className="mt-1 text-slate-700">{formatDate(version.effective_at)}</dd>
                        </div>
                        <div>
                            <dt className="text-xs text-slate-400">正文形式</dt>
                            <dd className="mt-1 text-slate-700">
                                {version.content_type === 'pdf' ? 'PDF 文档' : '在线正文'}
                            </dd>
                        </div>
                        {version.change_note && (
                            <div className="min-w-60 flex-1">
                                <dt className="text-xs text-slate-400">变更说明</dt>
                                <dd className="mt-1 text-slate-700">{version.change_note}</dd>
                            </div>
                        )}
                    </dl>
                </section>

                <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
                    <h2 className="mb-5 text-lg font-semibold text-slate-900">标准正文</h2>
                    <StandardContent version={version} />
                </section>

                <div className="flex flex-wrap items-center gap-3">
                    <Link
                        href={`/standards/${standard.id}`}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                    >
                        <ArrowLeftIcon className="h-4 w-4" />
                        返回标准详情
                    </Link>
                    {canManage && version.status === 'draft' && (
                        <Link
                            href={`/admin/standard-versions/${version.id}/edit`}
                            className="inline-flex items-center rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                        >
                            编辑草稿版本
                        </Link>
                    )}
                </div>
            </div>
        </AppLayout>
    );
}
