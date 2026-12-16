import { Form, Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, ArrowRightIcon, BookIcon, FileIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { courseStatusLabels, formatBytes, formatDateTime } from '../../../lib/format';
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
import type { Category, Course } from '../../../types';
import { courseStatusBadge } from './Index';

type Props = {
    course: Course;
    categories: Category[];
};

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

function EpubReplaceCard({ course }: { course: Course }) {
    const { setData, put, processing, errors, reset } = useForm({
        epub: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/courses/${course.id}/epub`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset('epub'),
        });
    }

    return (
        <div className={`${cardClass} mt-6 space-y-5`}>
            <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                    <FileIcon className="h-4 w-4 text-indigo-600" />
                    EPUB 文件
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    学员在阅读器中直接阅读该 EPUB；替换文件后会自动清空所有读者的阅读进度、书签和划线笔记。
                </p>
            </div>

            {course.epub ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    <span className="font-medium text-slate-800">{course.epub.original_name}</span>
                    <span>{formatBytes(course.epub.size)}</span>
                </div>
            ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    尚未上传 EPUB 文件，上传后才能发布课程。
                </div>
            )}

            <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-5">
                <div>
                    <label htmlFor="replace_epub" className={labelClass}>
                        {course.epub ? '替换 EPUB 文件' : '上传 EPUB 文件'}
                    </label>
                    <input
                        id="replace_epub"
                        type="file"
                        accept=".epub,application/epub+zip"
                        onChange={(event) => setData('epub', event.target.files?.[0] ?? null)}
                        className={fileInputClass}
                    />
                    <p className={hintClass}>
                        仅支持标准 EPUB 文件，最大 200 MB。替换会清空该书已有的阅读进度、书签和笔记，请谨慎操作。
                    </p>
                    {errors.epub && <p className={errorClass}>{errors.epub}</p>}
                </div>
                <div className="flex justify-end">
                    <button type="submit" disabled={processing} className={primaryButton}>
                        {processing ? '上传中…' : course.epub ? '替换 EPUB 文件' : '上传 EPUB 文件'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function CourseForm({ course, categories }: Props) {
    const { data, setData, put, processing, errors } = useForm({
        title: course.title ?? '',
        author: course.author ?? '',
        summary: course.summary ?? '',
        category_id: course.category_id ?? 0,
        is_pinned: course.is_pinned ?? false,
        cover: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/courses/${course.id}`, { forceFormData: true, preserveScroll: true });
    }

    function destroy() {
        if (
            window.confirm(
                `确定删除课程「${course.title}」吗？该操作不可恢复，EPUB 文件、封面以及所有读者的阅读进度、书签和笔记都会一并删除。`,
            )
        ) {
            router.delete(`/admin/courses/${course.id}`);
        }
    }

    return (
        <AdminLayout
            title="编辑课程"
            description="修改课程信息、更换封面或 EPUB 文件，并管理发布状态。"
            actions={
                <Link href="/admin/courses" className={secondaryButton}>
                    <ArrowLeftIcon className="h-4 w-4" />
                    返回列表
                </Link>
            }
        >
            <Head title="编辑课程" />

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
                <form onSubmit={submit} className={`${cardClass} space-y-5`}>
                    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,240px)]">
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
                                maxLength={200}
                            />
                            {errors.title && <p className={errorClass}>{errors.title}</p>}
                        </div>
                        <div>
                            <label htmlFor="author" className={labelClass}>
                                作者
                            </label>
                            <input
                                id="author"
                                type="text"
                                value={data.author}
                                onChange={(event) => setData('author', event.target.value)}
                                className={inputWithError(Boolean(errors.author))}
                                placeholder="例如：张三"
                                maxLength={100}
                            />
                            {errors.author && <p className={errorClass}>{errors.author}</p>}
                        </div>
                    </div>

                    <div>
                        <label htmlFor="summary" className={labelClass}>
                            课程简介
                        </label>
                        <textarea
                            id="summary"
                            rows={5}
                            value={data.summary}
                            onChange={(event) => setData('summary', event.target.value)}
                            className={textareaClass}
                            placeholder="简要介绍这本书的内容与适合人群"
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
                            <p className={hintClass}>
                                {course.cover_file_id
                                    ? '已上传封面，不选择文件则保留当前封面。'
                                    : '可选，支持 JPG/PNG/WebP，5 MB 以内。'}
                            </p>
                            {errors.cover && <p className={errorClass}>{errors.cover}</p>}
                        </div>
                    </div>

                    {course.cover_file_id && (
                        <div>
                            <span className={labelClass}>当前封面</span>
                            <img
                                src={`/media/courses/${course.id}/cover`}
                                alt="课程封面"
                                className="aspect-[3/4] w-36 rounded-xl border border-slate-200 object-cover"
                            />
                        </div>
                    )}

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
                            {processing ? '保存中…' : '保存课程信息'}
                        </button>
                    </div>
                </form>

                <div className="space-y-5">
                    <div className={cardClass}>
                        <h2 className="text-sm font-semibold text-slate-900">发布状态</h2>
                        <div className="mt-3 flex items-center gap-2">
                            <span
                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${courseStatusBadge(course.status)}`}
                            >
                                {courseStatusLabels[course.status] ?? course.status}
                            </span>
                            {course.published_at && (
                                <span className="text-xs text-slate-400">
                                    发布于 {formatDateTime(course.published_at)}
                                </span>
                            )}
                        </div>
                        <p className="mt-2 text-xs leading-relaxed text-slate-500">
                            {course.status === 'published'
                                ? '课程已对全体成员可见。替换 EPUB 文件后会立即生效。'
                                : course.status === 'archived'
                                  ? '课程已下架，成员无法在课程中心看到。'
                                  : course.epub_file_id
                                    ? '课程当前为草稿，仅管理员可预览，发布后成员才可见。'
                                    : '请先在下方上传 EPUB 文件，之后才能发布课程。'}
                        </p>
                        <div className="mt-4">
                            {course.status === 'published' ? (
                                <Form
                                    action={`/admin/courses/${course.id}/archive`}
                                    method="post"
                                    options={{ preserveScroll: true }}
                                >
                                    {({ processing: archiving }) => (
                                        <button
                                            type="submit"
                                            disabled={archiving}
                                            className="inline-flex h-10 w-full items-center justify-center rounded-xl border border-amber-200 bg-amber-50 px-4 text-sm font-medium text-amber-800 transition-colors hover:bg-amber-100 disabled:opacity-60"
                                        >
                                            {archiving ? '处理中…' : '下架课程'}
                                        </button>
                                    )}
                                </Form>
                            ) : (
                                <Form
                                    action={`/admin/courses/${course.id}/publish`}
                                    method="post"
                                    options={{ preserveScroll: true }}
                                >
                                    {({ processing: publishing }) => (
                                        <button
                                            type="submit"
                                            disabled={publishing || !course.epub_file_id}
                                            title={!course.epub_file_id ? '请先上传 EPUB 文件' : undefined}
                                            className={`${primaryButton} w-full`}
                                        >
                                            {publishing
                                                ? '处理中…'
                                                : course.status === 'archived'
                                                  ? '重新发布课程'
                                                  : '发布课程'}
                                        </button>
                                    )}
                                </Form>
                            )}
                        </div>
                    </div>

                    <div className={cardClass}>
                        <h2 className="text-sm font-semibold text-slate-900">快捷操作</h2>
                        <div className="mt-3 space-y-2.5 text-sm">
                            {course.epub_file_id && (
                                <Link
                                    href={`/courses/${course.id}/read`}
                                    className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                >
                                    <span className="inline-flex items-center gap-2">
                                        <BookIcon className="h-4 w-4" />
                                        阅读器预览
                                    </span>
                                    <ArrowRightIcon className="h-4 w-4" />
                                </Link>
                            )}
                            <Link
                                href={`/courses/${course.id}`}
                                className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                            >
                                <span>查看课程页</span>
                                <ArrowRightIcon className="h-4 w-4" />
                            </Link>
                        </div>
                        <div className="mt-4 border-t border-slate-100 pt-4">
                            <button
                                type="button"
                                onClick={destroy}
                                className="text-xs text-rose-500 underline-offset-2 hover:text-rose-700 hover:underline"
                            >
                                删除课程
                            </button>
                        </div>
                    </div>
                </div>
            </div>

            <EpubReplaceCard course={course} />
        </AdminLayout>
    );
}
