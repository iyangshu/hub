import { Form, Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, ArrowRightIcon, PinIcon, PlusIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatDate, formatDateTime, standardStatusLabels } from '../../../lib/format';
import {
    cardClass,
    errorClass,
    hintClass,
    inputWithError,
    labelClass,
    primaryButton,
    secondaryButton,
    textareaClass,
} from '../../../lib/ui';
import type { Category, Standard, StandardVersion } from '../../../types';
import { versionStatusBadge } from './Index';

type Props = {
    standard: Standard | null;
    categories: Category[];
    versions: StandardVersion[];
};

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

export default function StandardForm({ standard, categories, versions }: Props) {
    const isEdit = Boolean(standard);
    const metaForm = useForm({
        title: standard?.title ?? '',
        summary: standard?.summary ?? '',
        category_id: standard?.category_id ?? 0,
        is_pinned: standard?.is_pinned ?? false,
    });
    const versionForm = useForm({
        version_no: '',
        content_type: 'richtext' as 'richtext' | 'pdf',
        body_html: '',
        change_note: '',
        file: null as File | null,
    });

    function submitMeta(event: FormEvent) {
        event.preventDefault();
        if (standard) {
            metaForm.put(`/admin/standards/${standard.id}`, { preserveScroll: true });
        } else {
            metaForm.post('/admin/standards');
        }
    }

    function submitVersion(event: FormEvent) {
        event.preventDefault();
        if (!standard) {
            return;
        }
        versionForm.post(`/admin/standards/${standard.id}/versions`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => {
                versionForm.reset('version_no', 'body_html', 'change_note', 'file');
            },
        });
    }

    function destroyStandard() {
        if (!standard) {
            return;
        }
        if (window.confirm(`确定删除标准「${standard.title}」吗？该操作不可恢复，所有版本记录也会一并删除。`)) {
            router.delete(`/admin/standards/${standard.id}`);
        }
    }

    function destroyVersion(version: StandardVersion) {
        if (window.confirm(`确定删除草稿版本 ${version.version_no} 吗？`)) {
            router.delete(`/admin/standard-versions/${version.id}`, { preserveScroll: true });
        }
    }

    return (
        <AdminLayout
            title={isEdit ? '编辑标准' : '新建标准'}
            description={
                isEdit
                    ? '维护标准基本信息，并在下方管理各版本：编辑草稿、发布为现行版本或查看历史版本。'
                    : '先填写标准基本信息，创建后再添加首个版本并发布。'
            }
            actions={
                <>
                    <Link href="/admin/standards" className={secondaryButton}>
                        <ArrowLeftIcon className="h-4 w-4" />
                        返回列表
                    </Link>
                    {standard?.current_version?.status === 'effective' && (
                        <Link href={`/standards/${standard.id}`} className={secondaryButton}>
                            查看标准页
                        </Link>
                    )}
                </>
            }
        >
            <Head title={isEdit ? '编辑标准' : '新建标准'} />

            <div className="space-y-6">
                <form onSubmit={submitMeta} className={`${cardClass} space-y-5`}>
                    <div>
                        <label htmlFor="title" className={labelClass}>
                            标准名称 <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="title"
                            type="text"
                            value={metaForm.data.title}
                            onChange={(event) => metaForm.setData('title', event.target.value)}
                            className={inputWithError(Boolean(metaForm.errors.title))}
                            placeholder="例如：视频发布审核标准"
                            maxLength={200}
                        />
                        {metaForm.errors.title && <p className={errorClass}>{metaForm.errors.title}</p>}
                    </div>

                    <div>
                        <label htmlFor="summary" className={labelClass}>
                            标准简介
                        </label>
                        <textarea
                            id="summary"
                            rows={3}
                            value={metaForm.data.summary}
                            onChange={(event) => metaForm.setData('summary', event.target.value)}
                            className={textareaClass}
                            placeholder="简要说明该标准的适用范围与主要内容"
                        />
                        {metaForm.errors.summary && <p className={errorClass}>{metaForm.errors.summary}</p>}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="category_id" className={labelClass}>
                                标准分类
                            </label>
                            <select
                                id="category_id"
                                value={metaForm.data.category_id}
                                onChange={(event) => metaForm.setData('category_id', Number(event.target.value))}
                                className={inputWithError(Boolean(metaForm.errors.category_id))}
                            >
                                <option value={0}>未分类</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            {metaForm.errors.category_id && <p className={errorClass}>{metaForm.errors.category_id}</p>}
                        </div>

                        <label className="flex cursor-pointer items-start gap-2.5 self-end rounded-xl border border-slate-200 px-3.5 py-3">
                            <input
                                type="checkbox"
                                checked={metaForm.data.is_pinned}
                                onChange={(event) => metaForm.setData('is_pinned', event.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600"
                            />
                            <span>
                                <span className="block text-sm font-medium text-slate-700">置顶显示</span>
                                <span className="mt-0.5 block text-xs text-slate-400">优先显示在标准中心与首页</span>
                            </span>
                        </label>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                        {isEdit ? (
                            <button
                                type="button"
                                onClick={destroyStandard}
                                className="text-xs text-rose-500 underline-offset-2 hover:text-rose-700 hover:underline"
                            >
                                删除标准
                            </button>
                        ) : (
                            <span />
                        )}
                        <div className="flex items-center gap-3">
                            <Link href="/admin/standards" className={secondaryButton}>
                                取消
                            </Link>
                            <button type="submit" disabled={metaForm.processing} className={primaryButton}>
                                {metaForm.processing ? '保存中…' : isEdit ? '保存基本信息' : '创建标准'}
                            </button>
                        </div>
                    </div>
                </form>

                {isEdit && standard && (
                    <>
                        <section className={cardClass}>
                            <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                                <div>
                                    <h2 className="text-base font-semibold text-slate-900">版本记录</h2>
                                    <p className="mt-0.5 text-sm text-slate-500">
                                        发布新版本后自动成为现行版本，原现行版本自动归档；草稿与归档版本对成员不可见（草稿仅管理员可见）。
                                    </p>
                                </div>
                            </div>

                            {versions.length === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
                                    还没有版本，请在下方添加首个版本草稿。
                                </div>
                            ) : (
                                <div className="space-y-3">
                                    {versions.map((version) => (
                                        <div
                                            key={version.id}
                                            className={`flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between ${
                                                version.status === 'effective'
                                                    ? 'border-emerald-200 bg-emerald-50/40'
                                                    : 'border-slate-200 bg-white'
                                            }`}
                                        >
                                            <div className="min-w-0">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="text-sm font-semibold text-slate-800">
                                                        {version.version_no}
                                                    </span>
                                                    <span
                                                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-medium ${versionStatusBadge(version.status)}`}
                                                    >
                                                        {standardStatusLabels[version.status] ?? version.status}
                                                    </span>
                                                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] text-slate-500">
                                                        {version.content_type === 'pdf' ? 'PDF 文档' : '在线正文'}
                                                    </span>
                                                    {version.effective_at && (
                                                        <span className="text-xs text-slate-400">
                                                            生效于 {formatDate(version.effective_at)}
                                                        </span>
                                                    )}
                                                </div>
                                                {version.change_note && (
                                                    <p className="mt-1.5 text-sm text-slate-600">
                                                        {version.change_note}
                                                    </p>
                                                )}
                                                <p className="mt-1 text-xs text-slate-400">
                                                    {version.file ? `文件：${version.file.original_name}` : ''}
                                                    {version.file ? ' · ' : ''}
                                                    创建于 {formatDateTime(version.created_at)}
                                                </p>
                                            </div>

                                            <div className="flex shrink-0 flex-wrap items-center gap-2">
                                                {version.status === 'draft' ? (
                                                    <>
                                                        <Link
                                                            href={`/admin/standard-versions/${version.id}/edit`}
                                                            className={secondaryButton}
                                                        >
                                                            编辑草稿
                                                        </Link>
                                                        <Form
                                                            action={`/admin/standard-versions/${version.id}/publish`}
                                                            method="post"
                                                            options={{ preserveScroll: true }}
                                                            onSubmit={(event) => {
                                                                if (
                                                                    !window.confirm(
                                                                        `确定将版本 ${version.version_no} 发布为现行版本吗？`,
                                                                    )
                                                                ) {
                                                                    event.preventDefault();
                                                                }
                                                            }}
                                                        >
                                                            {({ processing }) => (
                                                                <button
                                                                    type="submit"
                                                                    disabled={processing}
                                                                    className={primaryButton}
                                                                >
                                                                    {processing ? '发布中…' : '发布为现行版本'}
                                                                </button>
                                                            )}
                                                        </Form>
                                                        <button
                                                            type="button"
                                                            onClick={() => destroyVersion(version)}
                                                            className="inline-flex h-10 items-center rounded-xl px-2.5 text-sm text-rose-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                                                        >
                                                            删除
                                                        </button>
                                                    </>
                                                ) : (
                                                    <Link
                                                        href={`/standards/${standard.id}/versions/${version.id}`}
                                                        className={secondaryButton}
                                                    >
                                                        查看此版本
                                                        <ArrowRightIcon className="h-4 w-4" />
                                                    </Link>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </section>

                        <form onSubmit={submitVersion} className={`${cardClass} space-y-5`}>
                            <div>
                                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                                    <PlusIcon className="h-4 w-4 text-indigo-600" />
                                    新建版本草稿
                                </h2>
                                <p className="mt-1 text-sm text-slate-500">
                                    每次修订建议新建版本，保留完整的历史记录。
                                </p>
                            </div>

                            <div className="grid gap-5 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="version_no" className={labelClass}>
                                        版本号 <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="version_no"
                                        type="text"
                                        value={versionForm.data.version_no}
                                        onChange={(event) => versionForm.setData('version_no', event.target.value)}
                                        className={inputWithError(Boolean(versionForm.errors.version_no))}
                                        placeholder="例如：V1.0 或 2026.12"
                                        maxLength={50}
                                    />
                                    {versionForm.errors.version_no && (
                                        <p className={errorClass}>{versionForm.errors.version_no}</p>
                                    )}
                                </div>

                                <div>
                                    <span className={labelClass}>
                                        正文形式 <span className="text-rose-500">*</span>
                                    </span>
                                    <div className="grid grid-cols-2 gap-2">
                                        {(
                                            [
                                                { value: 'richtext', label: '在线正文' },
                                                { value: 'pdf', label: 'PDF 文档' },
                                            ] as const
                                        ).map((option) => (
                                            <label
                                                key={option.value}
                                                className={`flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl border text-sm transition-colors ${
                                                    versionForm.data.content_type === option.value
                                                        ? 'border-indigo-500 bg-indigo-50 font-medium text-indigo-700'
                                                        : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200'
                                                }`}
                                            >
                                                <input
                                                    type="radio"
                                                    name="content_type"
                                                    className="sr-only"
                                                    checked={versionForm.data.content_type === option.value}
                                                    onChange={() => versionForm.setData('content_type', option.value)}
                                                />
                                                {option.label}
                                            </label>
                                        ))}
                                    </div>
                                    {versionForm.errors.content_type && (
                                        <p className={errorClass}>{versionForm.errors.content_type}</p>
                                    )}
                                </div>
                            </div>

                            {versionForm.data.content_type === 'richtext' ? (
                                <div>
                                    <label htmlFor="body_html" className={labelClass}>
                                        标准正文 <span className="text-rose-500">*</span>
                                    </label>
                                    <textarea
                                        id="body_html"
                                        rows={10}
                                        value={versionForm.data.body_html}
                                        onChange={(event) => versionForm.setData('body_html', event.target.value)}
                                        className={`${textareaClass} font-mono text-[13px]`}
                                        placeholder="可直接输入文字，或使用 HTML 标签进行排版（如 <h2>、<p>、<ul>、<table> 等）。不安全的标签与属性会在保存时自动过滤。"
                                    />
                                    {versionForm.errors.body_html && (
                                        <p className={errorClass}>{versionForm.errors.body_html}</p>
                                    )}
                                    <p className={hintClass}>创建后仍可在草稿状态继续编辑正文。</p>
                                </div>
                            ) : (
                                <div>
                                    <label htmlFor="version_file" className={labelClass}>
                                        PDF 文件 <span className="text-rose-500">*</span>
                                    </label>
                                    <input
                                        id="version_file"
                                        type="file"
                                        accept=".pdf,application/pdf"
                                        onChange={(event) =>
                                            versionForm.setData('file', event.target.files?.[0] ?? null)
                                        }
                                        className={fileInputClass}
                                    />
                                    {versionForm.errors.file && <p className={errorClass}>{versionForm.errors.file}</p>}
                                    <p className={hintClass}>支持 PDF，最大 200 MB。</p>
                                </div>
                            )}

                            <div>
                                <label htmlFor="change_note" className={labelClass}>
                                    变更说明
                                </label>
                                <textarea
                                    id="change_note"
                                    rows={2}
                                    value={versionForm.data.change_note}
                                    onChange={(event) => versionForm.setData('change_note', event.target.value)}
                                    className={textareaClass}
                                    placeholder="可选，说明本次修订的主要内容"
                                />
                                {versionForm.errors.change_note && (
                                    <p className={errorClass}>{versionForm.errors.change_note}</p>
                                )}
                            </div>

                            <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                                <button type="submit" disabled={versionForm.processing} className={primaryButton}>
                                    {versionForm.processing ? '创建中…' : '创建草稿版本'}
                                </button>
                            </div>
                        </form>
                    </>
                )}

                {!isEdit && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-indigo-100 bg-indigo-50/60 px-4 py-3 text-sm text-indigo-800">
                        <PinIcon className="mt-0.5 h-4 w-4 shrink-0" />
                        <span>创建标准后，你可以在编辑页添加版本草稿；发布版本后，成员才能在标准中心看到该标准。</span>
                    </div>
                )}
            </div>
        </AdminLayout>
    );
}
