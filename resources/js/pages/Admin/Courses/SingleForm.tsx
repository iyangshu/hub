import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, CodeIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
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
import type { Category } from '../../../types';

type Props = {
    categories: Category[];
};

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

export default function SingleForm({ categories }: Props) {
    const { data, setData, post, processing, errors } = useForm({
        title: '',
        summary: '',
        category_id: 0,
        is_pinned: false,
        cover: null as File | null,
        package: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        post('/admin/courses/single', { forceFormData: true, preserveScroll: true });
    }

    return (
        <AdminLayout
            title="上传完整课程"
            description="整课模式：上传一份完整的 HTML 课件 zip 即为一门课程，无需划分课时。保存后为草稿，可预览后发布。"
            actions={
                <Link href="/admin/courses" className={secondaryButton}>
                    <ArrowLeftIcon className="h-4 w-4" />
                    返回列表
                </Link>
            }
        >
            <Head title="上传完整课程" />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={submit} className={`${cardClass} space-y-5`}>
                    <div>
                        <label htmlFor="title" className={labelClass}>
                            课程名称 <span className="text-rose-500">*</span>
                        </label>
                        <input
                            id="title"
                            type="text"
                            value={data.title}
                            onChange={(event) => setData('title', event.target.value)}
                            className={inputWithError(Boolean(errors.title))}
                            placeholder="例如：视频号运营实战（完整课件）"
                            maxLength={200}
                        />
                        {errors.title && <p className={errorClass}>{errors.title}</p>}
                    </div>

                    <div>
                        <label htmlFor="summary" className={labelClass}>
                            课程简介
                        </label>
                        <textarea
                            id="summary"
                            rows={4}
                            value={data.summary}
                            onChange={(event) => setData('summary', event.target.value)}
                            className={textareaClass}
                            placeholder="简要介绍课程内容、适合人群与学习目标"
                        />
                        {errors.summary && <p className={errorClass}>{errors.summary}</p>}
                    </div>

                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="category_id" className={labelClass}>
                                课程分类
                            </label>
                            <select
                                id="category_id"
                                value={data.category_id}
                                onChange={(event) => setData('category_id', Number(event.target.value))}
                                className={inputWithError(Boolean(errors.category_id))}
                            >
                                <option value={0}>未分类</option>
                                {categories.map((category) => (
                                    <option key={category.id} value={category.id}>
                                        {category.name}
                                    </option>
                                ))}
                            </select>
                            {errors.category_id && <p className={errorClass}>{errors.category_id}</p>}
                        </div>

                        <div>
                            <label htmlFor="cover" className={labelClass}>
                                课程封面
                            </label>
                            <input
                                id="cover"
                                type="file"
                                accept="image/jpeg,image/png,image/gif,image/bmp,image/webp"
                                onChange={(event) => setData('cover', event.target.files?.[0] ?? null)}
                                className={fileInputClass}
                            />
                            <p className={hintClass}>可选，建议 16:9 比例，支持 JPG/PNG/WebP，5 MB 以内。</p>
                            {errors.cover && <p className={errorClass}>{errors.cover}</p>}
                        </div>
                    </div>

                    <div className="rounded-2xl border border-indigo-100 bg-indigo-50/40 p-4 sm:p-5">
                        <label htmlFor="package" className={labelClass}>
                            <span className="inline-flex items-center gap-1.5">
                                <CodeIcon className="h-4 w-4 text-indigo-600" />
                                HTML 课件 zip 包 <span className="text-rose-500">*</span>
                            </span>
                        </label>
                        <input
                            id="package"
                            type="file"
                            accept=".zip,application/zip"
                            onChange={(event) => setData('package', event.target.files?.[0] ?? null)}
                            className={fileInputClass}
                        />
                        <div className={hintClass}>
                            <p>
                                zip 根目录必须包含 <code className="rounded bg-white px-1">index.html</code>
                                ，可包含图片、CSS、JS、字体、音视频等网页资源。
                            </p>
                            <p className="mt-1">
                                zip 最大 200 MB，解压后最大 500 MB、最多 2000 个文件；整课模式仅支持 HTML 课件。
                            </p>
                        </div>
                        {errors.package && <p className={errorClass}>{errors.package}</p>}
                    </div>

                    <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-slate-200 px-3.5 py-3">
                        <input
                            type="checkbox"
                            checked={data.is_pinned}
                            onChange={(event) => setData('is_pinned', event.target.checked)}
                            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-indigo-600"
                        />
                        <span>
                            <span className="block text-sm font-medium text-slate-700">在课程中心置顶</span>
                            <span className="mt-0.5 block text-xs text-slate-400">置顶课程会优先显示在列表和首页</span>
                        </span>
                    </label>

                    <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link href="/admin/courses" className={secondaryButton}>
                            取消
                        </Link>
                        <button type="submit" disabled={processing} className={primaryButton}>
                            {processing ? '上传中…' : '上传并保存草稿'}
                        </button>
                    </div>
                </form>

                <aside className="space-y-4">
                    <div className={cardClass}>
                        <h2 className="text-sm font-semibold text-slate-900">整课模式说明</h2>
                        <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-500">
                            <li>· 一整套 HTML 课件作为一门完整课程，学员直接进入学习，不再划分课时目录。</li>
                            <li>· 上传后课程默认为草稿，仅管理员可预览，确认无误后再发布给成员。</li>
                            <li>· 提交后可在课程编辑页预览课件、替换整课内容和发布课程。</li>
                            <li>· 需要视频、PDF 或多个课时组合的课程，请使用“新建课程”创建分课时课程。</li>
                        </ul>
                    </div>
                </aside>
            </div>
        </AdminLayout>
    );
}
