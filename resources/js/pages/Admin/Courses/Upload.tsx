import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, BookIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { cardClass, errorClass, hintClass, labelClass, primaryButton, secondaryButton } from '../../../lib/ui';

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

export default function Upload() {
    const { setData, post, processing, errors } = useForm({
        epub: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        post('/admin/courses', { forceFormData: true, preserveScroll: true });
    }

    return (
        <AdminLayout
            title="上传 EPUB 课程"
            description="只需选择一份 EPUB 文件，系统会自动读取书名、作者、简介和封面并保存为草稿。"
            actions={
                <Link href="/admin/courses" className={secondaryButton}>
                    <ArrowLeftIcon className="h-4 w-4" />
                    返回列表
                </Link>
            }
        >
            <Head title="上传 EPUB 课程" />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={submit} className={`${cardClass} space-y-5`}>
                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5">
                        <label htmlFor="epub" className={labelClass}>
                            <span className="inline-flex items-center gap-1.5">
                                <BookIcon className="h-4 w-4 text-indigo-600" />
                                EPUB 文件 <span className="text-rose-500">*</span>
                            </span>
                        </label>
                        <input
                            id="epub"
                            type="file"
                            accept=".epub,application/epub+zip"
                            onChange={(event) => setData('epub', event.target.files?.[0] ?? null)}
                            className={fileInputClass}
                        />
                        <div className={hintClass}>
                            <p>仅支持标准 EPUB 电子书文件，最大 200 MB。</p>
                            <p className="mt-1">
                                上传后自动解析书名、作者、简介，并尝试提取 EPUB 内置封面；解析失败不会创建课程。
                            </p>
                        </div>
                        {errors.epub && <p className={errorClass}>{errors.epub}</p>}
                    </div>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link href="/admin/courses" className={secondaryButton}>
                            取消
                        </Link>
                        <button type="submit" disabled={processing} className={primaryButton}>
                            {processing ? '上传并解析中…' : '上传并保存草稿'}
                        </button>
                    </div>
                </form>

                <aside className={cardClass}>
                    <h2 className="text-sm font-semibold text-slate-900">说明</h2>
                    <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-500">
                        <li>· 课程内容只支持 EPUB 电子书，不再划分课时。</li>
                        <li>· 上传后课程为草稿，仅管理员可预览。</li>
                        <li>· 在编辑页可修改书名/作者/简介、更换封面、替换 EPUB，并发布给成员。</li>
                        <li>· 学员可在阅读器中翻页、搜索、写书签与划线笔记，并自动记住阅读进度。</li>
                    </ul>
                </aside>
            </div>
        </AdminLayout>
    );
}
