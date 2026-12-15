import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon, CodeIcon, FileIcon, PlayIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatBytes, formatDuration, lessonTypeLabels } from '../../../lib/format';
import {
    cardClass,
    errorClass,
    hintClass,
    inputWithError,
    labelClass,
    primaryButton,
    secondaryButton,
} from '../../../lib/ui';
import type { Course, Lesson } from '../../../types';

type Props = {
    course: Course;
    lesson: Lesson | null;
    previewUrl: string;
};

const typeOptions = [
    {
        value: 'video' as const,
        title: '视频课程',
        description: '上传 MP4 / WebM / MOV 视频文件，最大 1 GB',
        icon: <PlayIcon className="h-5 w-5" />,
    },
    {
        value: 'pdf' as const,
        title: 'PDF 书籍',
        description: '上传 PDF 文件，站内使用阅读器打开，最大 200 MB',
        icon: <FileIcon className="h-5 w-5" />,
    },
    {
        value: 'html' as const,
        title: 'HTML 课件',
        description: '上传 zip 压缩包，根目录包含 index.html，最大 200 MB',
        icon: <CodeIcon className="h-5 w-5" />,
    },
];

const fileInputClass =
    'block w-full text-sm text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-indigo-50 file:px-3 file:py-2 file:text-sm file:font-medium file:text-indigo-700 hover:file:bg-indigo-100';

export default function Form({ course, lesson, previewUrl }: Props) {
    const isEdit = Boolean(lesson);
    const { data, setData, post, put, processing, errors } = useForm({
        title: lesson?.title ?? '',
        type: lesson?.type ?? ('video' as 'video' | 'pdf' | 'html'),
        sort: lesson?.sort ?? 0,
        duration_seconds: lesson?.duration_seconds ?? 0,
        video: null as File | null,
        pdf: null as File | null,
        package: null as File | null,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        const options = { forceFormData: true, preserveScroll: true };
        if (lesson) {
            put(`/admin/lessons/${lesson.id}`, options);
        } else {
            post(`/admin/courses/${course.id}/lessons`, options);
        }
    }

    const existingFileSameType = isEdit && lesson?.type === data.type ? lesson.file : undefined;
    const existingPackage = isEdit && lesson?.type === 'html' && data.type === 'html' ? lesson.html_package : undefined;

    return (
        <AdminLayout
            title={isEdit ? '编辑课时' : '添加课时'}
            description={`课程：${course.title}`}
            actions={
                <>
                    <Link href={`/admin/courses/${course.id}/lessons`} className={secondaryButton}>
                        <ArrowLeftIcon className="h-4 w-4" />
                        返回课时列表
                    </Link>
                    {lesson && (
                        <Link href={`/courses/${course.id}/lessons/${lesson.id}`} className={secondaryButton}>
                            查看学员页面
                        </Link>
                    )}
                </>
            }
        >
            <Head title={isEdit ? '编辑课时' : '添加课时'} />

            <form onSubmit={submit} className="space-y-6">
                <div className={`${cardClass} space-y-5`}>
                    <div className="grid gap-5 sm:grid-cols-[minmax(0,1fr)_160px]">
                        <div>
                            <label htmlFor="title" className={labelClass}>
                                课时标题 <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="title"
                                type="text"
                                value={data.title}
                                onChange={(event) => setData('title', event.target.value)}
                                className={inputWithError(Boolean(errors.title))}
                                placeholder="例如：第一课：账号定位与选题"
                                maxLength={200}
                            />
                            {errors.title && <p className={errorClass}>{errors.title}</p>}
                        </div>

                        <div>
                            <label htmlFor="sort" className={labelClass}>
                                排序
                            </label>
                            <input
                                id="sort"
                                type="number"
                                min={0}
                                value={data.sort}
                                onChange={(event) => setData('sort', Number(event.target.value))}
                                className={inputWithError(Boolean(errors.sort))}
                            />
                            {errors.sort && <p className={errorClass}>{errors.sort}</p>}
                        </div>
                    </div>

                    <div>
                        <span className={labelClass}>
                            课时类型 <span className="text-rose-500">*</span>
                        </span>
                        <div className="grid gap-3 sm:grid-cols-3">
                            {typeOptions.map((option) => {
                                const active = data.type === option.value;

                                return (
                                    <label
                                        key={option.value}
                                        className={`flex cursor-pointer gap-3 rounded-xl border p-3.5 transition-colors ${
                                            active
                                                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100'
                                                : 'border-slate-200 bg-white hover:border-indigo-200'
                                        }`}
                                    >
                                        <input
                                            type="radio"
                                            name="type"
                                            value={option.value}
                                            checked={active}
                                            onChange={() => setData('type', option.value)}
                                            className="sr-only"
                                        />
                                        <span
                                            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${
                                                active ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-500'
                                            }`}
                                        >
                                            {option.icon}
                                        </span>
                                        <span>
                                            <span className="block text-sm font-medium text-slate-800">
                                                {option.title}
                                            </span>
                                            <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                                                {option.description}
                                            </span>
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        {errors.type && <p className={errorClass}>{errors.type}</p>}
                    </div>

                    {data.type === 'video' && (
                        <div className="grid gap-5 sm:grid-cols-[220px_minmax(0,1fr)]">
                            <div>
                                <label htmlFor="duration_seconds" className={labelClass}>
                                    视频时长（秒）
                                </label>
                                <input
                                    id="duration_seconds"
                                    type="number"
                                    min={0}
                                    value={data.duration_seconds}
                                    onChange={(event) => setData('duration_seconds', Number(event.target.value))}
                                    className={inputWithError(Boolean(errors.duration_seconds))}
                                />
                                <p className={hintClass}>
                                    可选，用于目录展示
                                    {data.duration_seconds > 0 ? `（${formatDuration(data.duration_seconds)}）` : ''}
                                </p>
                                {errors.duration_seconds && <p className={errorClass}>{errors.duration_seconds}</p>}
                            </div>
                            <div>
                                <label htmlFor="video" className={labelClass}>
                                    视频文件
                                </label>
                                <input
                                    id="video"
                                    type="file"
                                    accept=".mp4,.webm,.mov,video/mp4,video/webm,video/quicktime"
                                    onChange={(event) => setData('video', event.target.files?.[0] ?? null)}
                                    className={fileInputClass}
                                />
                                <p className={hintClass}>
                                    支持 MP4、WebM、MOV，最大 1 GB。
                                    {existingFileSameType
                                        ? `当前文件：${existingFileSameType.original_name}（${formatBytes(existingFileSameType.size)}），不选择文件则保留。`
                                        : '请选择要上传的视频文件。'}
                                </p>
                                {errors.video && <p className={errorClass}>{errors.video}</p>}
                            </div>
                        </div>
                    )}

                    {data.type === 'pdf' && (
                        <div>
                            <label htmlFor="pdf" className={labelClass}>
                                PDF 文件
                            </label>
                            <input
                                id="pdf"
                                type="file"
                                accept=".pdf,application/pdf"
                                onChange={(event) => setData('pdf', event.target.files?.[0] ?? null)}
                                className={fileInputClass}
                            />
                            <p className={hintClass}>
                                支持 PDF，最大 200 MB。
                                {existingFileSameType
                                    ? `当前文件：${existingFileSameType.original_name}（${formatBytes(existingFileSameType.size)}），不选择文件则保留。`
                                    : '请选择要上传的 PDF 文件。'}
                            </p>
                            {errors.pdf && <p className={errorClass}>{errors.pdf}</p>}
                        </div>
                    )}

                    {data.type === 'html' && (
                        <div>
                            <label htmlFor="package" className={labelClass}>
                                HTML 课件 zip 包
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
                                    zip 根目录必须包含 <code className="rounded bg-slate-100 px-1">index.html</code>
                                    ，可包含图片、CSS、JS、字体、音视频等网页资源。zip 最大 200 MB，解压后最大 500
                                    MB、最多 2000 个文件。
                                </p>
                                {existingPackage && (
                                    <p className="mt-1 text-slate-500">
                                        当前课件包：{existingPackage.original_name}（{existingPackage.file_count}{' '}
                                        个文件，
                                        {formatBytes(existingPackage.total_size)}），不选择文件则保留。
                                    </p>
                                )}
                            </div>
                            {errors.package && <p className={errorClass}>{errors.package}</p>}
                        </div>
                    )}
                </div>

                {previewUrl && data.type === 'html' && (
                    <div className={cardClass}>
                        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                            <div>
                                <h2 className="text-sm font-semibold text-slate-900">当前课件预览</h2>
                                <p className="mt-0.5 text-xs text-slate-400">
                                    保存新上传的课件包后，预览会更新为新课件。
                                </p>
                            </div>
                            <a
                                href={previewUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                            >
                                新窗口打开
                            </a>
                        </div>
                        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                            <iframe
                                src={previewUrl}
                                title="课件预览"
                                sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                                referrerPolicy="no-referrer"
                                className="h-[520px] w-full border-0 bg-white"
                            />
                        </div>
                    </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-xs text-slate-400">
                        课时类型：{lessonTypeLabels[data.type]}
                        {isEdit && lesson?.file && lesson.type === data.type ? ' · 当前内容已保留' : ''}
                    </p>
                    <div className="flex items-center gap-3">
                        <Link href={`/admin/courses/${course.id}/lessons`} className={secondaryButton}>
                            取消
                        </Link>
                        <button type="submit" disabled={processing} className={primaryButton}>
                            {processing ? '保存中…' : isEdit ? '保存课时' : '添加课时'}
                        </button>
                    </div>
                </div>
            </form>
        </AdminLayout>
    );
}
