import { Head, Link } from '@inertiajs/react';

import EmptyState from '../../components/EmptyState';
import {
    ArrowLeftIcon,
    ArrowRightIcon,
    BookIcon,
    ClockIcon,
    CodeIcon,
    FileIcon,
    PinIcon,
    PlayIcon,
} from '../../components/Icons';
import AppLayout from '../../layouts/AppLayout';
import { courseStatusLabels, formatDate, formatDuration, lessonTypeLabels } from '../../lib/format';
import type { Course, Lesson } from '../../types';

type Props = {
    course: Course;
    lessons: Lesson[];
    canManage: boolean;
};

export function lessonIcon(type: Lesson['type'], className = '') {
    if (type === 'html') {
        return <CodeIcon className={className} />;
    }
    if (type === 'pdf') {
        return <FileIcon className={className} />;
    }

    return <PlayIcon className={className} />;
}

export default function Show({ course, lessons, canManage }: Props) {
    const firstLesson = lessons[0];
    const single = course.mode === 'single';

    return (
        <AppLayout>
            <Head title={course.title} />
            <div className="space-y-8">
                <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Link href="/courses" className="inline-flex items-center gap-1 hover:text-indigo-600">
                        <ArrowLeftIcon className="h-3.5 w-3.5" />
                        课程中心
                    </Link>
                    <span className="text-slate-300">/</span>
                    {course.category && (
                        <>
                            <span>{course.category.name}</span>
                            <span className="text-slate-300">/</span>
                        </>
                    )}
                    <span className="text-slate-800">{course.title}</span>
                </nav>

                {canManage && course.status !== 'published' && (
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        <span>
                            当前为管理员预览视图（课程状态：{courseStatusLabels[course.status] ?? course.status}
                            ），学员不可见。
                        </span>
                        <Link
                            href={`/admin/courses/${course.id}/edit`}
                            className="font-medium text-amber-900 underline underline-offset-2"
                        >
                            返回管理
                        </Link>
                    </div>
                )}

                <section className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
                    <div className="grid gap-0 lg:grid-cols-[1.15fr_1fr]">
                        <div className="relative aspect-video overflow-hidden bg-slate-100 lg:aspect-auto lg:min-h-80">
                            {course.cover_file_id ? (
                                <img
                                    src={`/media/courses/${course.id}/cover`}
                                    alt={course.title}
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <div className="flex h-full min-h-64 w-full items-center justify-center bg-gradient-to-br from-indigo-500 via-indigo-600 to-slate-900">
                                    <BookIcon className="h-16 w-16 text-white/70" />
                                </div>
                            )}
                        </div>

                        <div className="flex flex-col p-6 sm:p-8">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                                {course.is_pinned && (
                                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 font-medium text-amber-700">
                                        <PinIcon className="h-3 w-3" />
                                        置顶课程
                                    </span>
                                )}
                                {course.category && (
                                    <span className="rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                                        {course.category.name}
                                    </span>
                                )}
                                {single && (
                                    <span className="rounded-full bg-sky-50 px-2.5 py-1 font-medium text-sky-700">
                                        整课
                                    </span>
                                )}
                                {canManage && (
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                                        {courseStatusLabels[course.status] ?? course.status}
                                    </span>
                                )}
                            </div>

                            <h1 className="mt-4 text-2xl leading-snug font-semibold text-slate-900 sm:text-3xl">
                                {course.title}
                            </h1>
                            <p className="mt-3 flex-1 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                                {course.summary || '暂无课程简介'}
                            </p>

                            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm">
                                <div>
                                    <dt className="text-xs text-slate-400">发布日期</dt>
                                    <dd className="mt-1 text-slate-700">{formatDate(course.published_at)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-slate-400">{single ? '课程形式' : '课程课时'}</dt>
                                    <dd className="mt-1 text-slate-700">
                                        {single ? '整课 · HTML 互动课件' : `${lessons.length} 个课时`}
                                    </dd>
                                </div>
                            </dl>

                            <div className="mt-7 flex flex-wrap gap-3">
                                {firstLesson ? (
                                    <Link
                                        href={`/courses/${course.id}/lessons/${firstLesson.id}`}
                                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                                    >
                                        <PlayIcon className="h-4 w-4" />
                                        开始学习
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-11 items-center rounded-xl bg-slate-100 px-6 text-sm text-slate-400">
                                        暂无课时
                                    </span>
                                )}
                                {canManage && (
                                    <Link
                                        href={`/admin/courses/${course.id}/edit`}
                                        className="inline-flex h-11 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                    >
                                        管理课程
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </section>

                {single ? (
                    <section>
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">课程内容</h2>
                            <p className="mt-0.5 text-sm text-slate-500">整课内容，无需划分课时</p>
                        </div>
                        {firstLesson ? (
                            <Link
                                href={`/courses/${course.id}/lessons/${firstLesson.id}`}
                                className="group flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md sm:p-6"
                            >
                                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                    {lessonIcon(firstLesson.type, 'h-6 w-6')}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                                        HTML 互动课件
                                    </div>
                                    <div className="mt-1 text-sm text-slate-500">一份完整课件，点击即可开始学习</div>
                                </div>
                                <span className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition-colors group-hover:bg-indigo-700">
                                    开始学习
                                    <ArrowRightIcon className="h-4 w-4" />
                                </span>
                            </Link>
                        ) : (
                            <EmptyState
                                icon={<BookIcon className="h-6 w-6" />}
                                title="课程暂无内容"
                                description={
                                    canManage ? '请在课程编辑页上传整课 HTML 课件。' : '内容正在准备中，请稍后再来。'
                                }
                            />
                        )}
                    </section>
                ) : (
                    <section>
                        <div className="mb-4 flex items-end justify-between gap-4">
                            <div>
                                <h2 className="text-lg font-semibold text-slate-900">课程目录</h2>
                                <p className="mt-0.5 text-sm text-slate-500">共 {lessons.length} 个课时</p>
                            </div>
                            {canManage && (
                                <Link
                                    href={`/admin/courses/${course.id}/lessons`}
                                    className="text-sm font-medium text-indigo-600 hover:text-indigo-700"
                                >
                                    管理课时
                                </Link>
                            )}
                        </div>

                        {lessons.length === 0 ? (
                            <EmptyState
                                icon={<BookIcon className="h-6 w-6" />}
                                title="课程暂无课时"
                                description={
                                    canManage
                                        ? '前往课时管理添加视频、PDF 或 HTML 课件。'
                                        : '内容正在准备中，请稍后再来。'
                                }
                            />
                        ) : (
                            <ol className="divide-y divide-slate-100 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                                {lessons.map((lesson, index) => (
                                    <li key={lesson.id}>
                                        <Link
                                            href={`/courses/${course.id}/lessons/${lesson.id}`}
                                            className="group flex items-center gap-4 px-5 py-4 transition-colors hover:bg-indigo-50/50"
                                        >
                                            <span className="w-6 shrink-0 text-center text-sm font-medium text-slate-400">
                                                {String(index + 1).padStart(2, '0')}
                                            </span>
                                            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition-colors group-hover:bg-indigo-100 group-hover:text-indigo-600">
                                                {lessonIcon(lesson.type, 'h-5 w-5')}
                                            </span>
                                            <div className="min-w-0 flex-1">
                                                <div className="truncate text-sm font-medium text-slate-800 group-hover:text-indigo-700">
                                                    {lesson.title}
                                                </div>
                                                <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-400">
                                                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-500">
                                                        {lessonTypeLabels[lesson.type] ?? lesson.type}
                                                    </span>
                                                    {lesson.duration_seconds ? (
                                                        <span className="inline-flex items-center gap-1">
                                                            <ClockIcon className="h-3 w-3" />
                                                            {formatDuration(lesson.duration_seconds)}
                                                        </span>
                                                    ) : null}
                                                </div>
                                            </div>
                                            <ArrowRightIcon className="h-4 w-4 shrink-0 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                                        </Link>
                                    </li>
                                ))}
                            </ol>
                        )}
                    </section>
                )}
            </div>
        </AppLayout>
    );
}
