import { Form, Head, Link, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, ArrowRightIcon, BookIcon, CodeIcon } from '../../../components/Icons';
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
    smallLink,
    textareaClass,
} from '../../../lib/ui';
import type { Category, Course, Lesson } from '../../../types';
import { courseStatusBadge } from './Index';

type Props = {
    course: Course | null;
    categories: Category[];
    lesson?: Lesson | null;
    previewUrl?: string;
};

function SingleContentCard({
    course,
    lesson,
    previewUrl,
}: {
    course: Course;
    lesson?: Lesson | null;
    previewUrl?: string;
}) {
    const { setData, put, processing, errors, reset } = useForm({
        package: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/courses/${course.id}/content`, {
            forceFormData: true,
            preserveScroll: true,
            onSuccess: () => reset('package'),
        });
    }

    return (
        <div className={`${cardClass} mt-6 space-y-5`}>
            <div>
                <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
                    <CodeIcon className="h-4 w-4 text-indigo-600" />
                    整课内容
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    整课模式使用一份完整的 HTML 课件 zip 作为课程内容，不划分课时。可先预览，确认后发布。
                </p>
            </div>

            {lesson?.html_package ? (
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
                    <span className="font-medium text-slate-800">{lesson.html_package.original_name}</span>
                    <span>{lesson.html_package.file_count} 个文件</span>
                    <span>{formatBytes(lesson.html_package.total_size)}</span>
                </div>
            ) : (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                    整课课件缺失，请在下方重新上传 HTML 课件 zip。
                </div>
            )}

            {previewUrl && (
                <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                    <iframe
                        src={previewUrl}
                        title="整课课件预览"
                        sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                        referrerPolicy="no-referrer"
                        className="h-[560px] w-full border-0 bg-white"
                    />
                </div>
            )}

            <form onSubmit={submit} className="space-y-3 border-t border-slate-100 pt-5">
                <div>
                    <label htmlFor="replace_package" className={labelClass}>
                        替换整课课件
                    </label>
                    <input
                        id="replace_package"
                        type="file"
                        accept=".zip,application/zip"
                        onChange={(event) => setData('package', event.target.files?.[0] ?? null)}
                        className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                    />
                    <p className={hintClass}>
                        选择新的 zip 后替换当前整课内容并清理旧课件包；不选择文件不会修改。zip 最大 200 MB，根目录需包含{' '}
                        <code className="rounded bg-slate-100 px-1">index.html</code>。
                    </p>
                    {errors.package && <p className={errorClass}>{errors.package}</p>}
                </div>
                <div className="flex justify-end">
                    <button type="submit" disabled={processing} className={primaryButton}>
                        {processing ? '上传中…' : '替换整课课件'}
                    </button>
                </div>
            </form>
        </div>
    );
}

export default function CourseForm({ course, categories, lesson, previewUrl }: Props) {
    const isEdit = Boolean(course);
    const isSingle = course?.mode === 'single';
    const pageTitle = isEdit ? (isSingle ? '编辑整课' : '编辑课程') : '新建课程';
    const { data, setData, post, put, processing, errors } = useForm({
        title: course?.title ?? '',
        summary: course?.summary ?? '',
        category_id: course?.category_id ?? 0,
        is_pinned: course?.is_pinned ?? false,
        cover: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        const options = { forceFormData: true, preserveScroll: true };
        if (course) {
            put(`/admin/courses/${course.id}`, options);
        } else {
            post('/admin/courses', options);
        }
    }

    function destroy() {
        if (!course) {
            return;
        }
        if (window.confirm(`确定删除课程「${course.title}」吗？该操作不可恢复，课程下的课时也会一并删除。`)) {
            router.delete(`/admin/courses/${course.id}`);
        }
    }

    return (
        <AdminLayout
            title={pageTitle}
            description={
                isSingle
                    ? '修改整课基本信息、查看或替换整课课件，并管理发布状态。'
                    : isEdit
                      ? '修改课程基本信息、封面上传与发布状态。'
                      : '创建后课程默认为草稿，可继续添加课时后再发布。'
            }
            actions={
                <Link href="/admin/courses" className={secondaryButton}>
                    <ArrowLeftIcon className="h-4 w-4" />
                    返回列表
                </Link>
            }
        >
            <Head title={pageTitle} />

            <>
                <div className={`grid items-start gap-6 ${isEdit ? 'lg:grid-cols-[minmax(0,1fr)_320px]' : ''}`}>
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
                                placeholder="例如：视频号运营入门"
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
                                rows={5}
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
                                <span className={labelClass}>课程封面</span>
                                <input
                                    type="file"
                                    accept="image/jpeg,image/png,image/gif,image/bmp,image/webp"
                                    onChange={(event) => setData('cover', event.target.files?.[0] ?? null)}
                                    className="block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100"
                                />
                                <p className={hintClass}>
                                    {isEdit && course?.cover_file_id
                                        ? '已上传封面。不选择文件则保留当前封面，支持 JPG/PNG/WebP，5 MB 以内。'
                                        : '可选，建议 16:9 比例，支持 JPG/PNG/WebP，5 MB 以内。'}
                                </p>
                                {errors.cover && <p className={errorClass}>{errors.cover}</p>}
                            </div>
                        </div>

                        {isEdit && course?.cover_file_id && (
                            <div>
                                <span className={labelClass}>当前封面</span>
                                <img
                                    src={`/media/courses/${course.id}/cover`}
                                    alt="课程封面"
                                    className="aspect-video w-56 rounded-xl border border-slate-200 object-cover"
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
                                <span className="mt-0.5 block text-xs text-slate-400">
                                    置顶课程会优先显示在列表和首页
                                </span>
                            </span>
                        </label>

                        <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                            <Link href="/admin/courses" className={secondaryButton}>
                                取消
                            </Link>
                            <button type="submit" disabled={processing} className={primaryButton}>
                                {processing ? '保存中…' : isEdit ? '保存课程信息' : '创建课程'}
                            </button>
                        </div>
                    </form>

                    {isEdit && course && (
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
                                        ? isSingle
                                            ? '整课已对全体成员可见。替换整课课件后会立即生效。'
                                            : '课程已对全体成员可见。修改课时内容会立即生效。'
                                        : course.status === 'archived'
                                          ? '课程已下架，成员无法在课程中心看到。'
                                          : '课程当前为草稿，仅管理员可预览，发布后成员才可见。'}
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
                                                    disabled={publishing}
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
                                    {!isSingle && (
                                        <Link
                                            href={`/admin/courses/${course.id}/lessons`}
                                            className="flex items-center justify-between rounded-xl border border-slate-200 px-3.5 py-2.5 text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                        >
                                            <span className="inline-flex items-center gap-2">
                                                <BookIcon className="h-4 w-4" />
                                                管理课时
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

                            {!isSingle && (
                                <p className="text-xs leading-relaxed text-slate-400">
                                    提示：课时内容在
                                    <Link
                                        href={`/admin/courses/${course.id}/lessons`}
                                        className={`${smallLink} mx-1 text-xs`}
                                    >
                                        课时管理
                                    </Link>
                                    中维护。
                                </p>
                            )}
                        </div>
                    )}
                </div>

                {isSingle && course && <SingleContentCard course={course} lesson={lesson} previewUrl={previewUrl} />}
            </>
        </AdminLayout>
    );
}
