import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, ArrowRightIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatBytes } from '../../../lib/format';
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
import type { Standard, StandardVersion } from '../../../types';

type Props = {
    standard: Standard;
    version: StandardVersion;
};

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

export default function VersionForm({ standard, version }: Props) {
    const isPdf = version.content_type === 'pdf';
    const { data, setData, put, processing, errors } = useForm({
        version_no: version.version_no,
        body_html: version.body_html ?? '',
        change_note: version.change_note ?? '',
        file: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/standard-versions/${version.id}`, { forceFormData: true, preserveScroll: true });
    }

    return (
        <AdminLayout
            title={`编辑草稿版本 · ${version.version_no}`}
            description={`标准：${standard.title}`}
            actions={
                <>
                    <Link href={`/admin/standards/${standard.id}/edit`} className={secondaryButton}>
                        <ArrowLeftIcon className="h-4 w-4" />
                        返回标准
                    </Link>
                    <Link href={`/standards/${standard.id}/versions/${version.id}`} className={secondaryButton}>
                        预览草稿
                        <ArrowRightIcon className="h-4 w-4" />
                    </Link>
                </>
            }
        >
            <Head title={`编辑草稿版本 · ${version.version_no}`} />

            <div className="mb-6 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                这是草稿版本，仅管理员可见。保存后可在标准编辑页将其发布为现行版本，发布后不可再修改，如需修订请新建版本。
            </div>

            <form onSubmit={submit} className={`${cardClass} space-y-5`}>
                <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
                    <div>
                        <label htmlFor="version_no" className={labelClass}>
                            版本号 <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="version_no"
                            type="text"
                            value={data.version_no}
                            onChange={(event) => setData('version_no', event.target.value)}
                            className={inputWithError(Boolean(errors.version_no))}
                            maxLength={50}
                        />
                        {errors.version_no && <p className={errorClass}>{errors.version_no}</p>}
                    </div>
                    <div>
                        <label htmlFor="change_note" className={labelClass}>
                            变更说明
                        </label>
                        <textarea
                            id="change_note"
                            rows={2}
                            value={data.change_note}
                            onChange={(event) => setData('change_note', event.target.value)}
                            className={textareaClass}
                            placeholder="可选，说明本次修订的主要内容"
                        />
                        {errors.change_note && <p className={errorClass}>{errors.change_note}</p>}
                    </div>
                </div>

                {isPdf ? (
                    <div>
                        <span className={labelClass}>PDF 文件</span>
                        {version.file && (
                            <p className="mb-2 text-sm text-slate-600">
                                当前文件：{version.file.original_name}（{formatBytes(version.file.size)}）
                            </p>
                        )}
                        <input
                            id="file"
                            type="file"
                            accept=".pdf,application/pdf"
                            onChange={(event) => setData('file', event.target.files?.[0] ?? null)}
                            className={fileInputClass}
                        />
                        <p className={hintClass}>不选择文件则保留当前 PDF；上传新文件会替换当前文件。最大 200 MB。</p>
                        {errors.file && <p className={errorClass}>{errors.file}</p>}
                    </div>
                ) : (
                    <div>
                        <label htmlFor="body_html" className={labelClass}>
                            标准正文 <span className="text-rose-500">*</span>
                        </label>
                        <textarea
                            id="body_html"
                            rows={18}
                            value={data.body_html}
                            onChange={(event) => setData('body_html', event.target.value)}
                            className={`${textareaClass} font-mono text-[13px]`}
                            placeholder="可直接输入文字，或使用 HTML 标签进行排版（如 <h2>、<p>、<ul>、<table> 等）。"
                        />
                        <p className={hintClass}>
                            保存时会自动过滤不安全的 HTML 标签与属性（如
                            script、iframe、事件属性等），可点击右上角“预览草稿”查看最终效果。
                        </p>
                        {errors.body_html && <p className={errorClass}>{errors.body_html}</p>}
                    </div>
                )}

                <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                    <Link href={`/admin/standards/${standard.id}/edit`} className={secondaryButton}>
                        取消
                    </Link>
                    <button type="submit" disabled={processing} className={primaryButton}>
                        {processing ? '保存中…' : '保存草稿'}
                    </button>
                </div>
            </form>
        </AdminLayout>
    );
}
