import { Head, Link } from '@inertiajs/react';

import PdfViewer from '../../components/PdfViewer';
import { ArrowLeftIcon, ArrowRightIcon, ClockIcon } from '../../components/Icons';
import AppLayout from '../../layouts/AppLayout';
import { formatDuration, lessonTypeLabels } from '../../lib/format';
import type { Course, Lesson } from '../../types';
import { lessonIcon } from './Show';

type Props = {
    course: Course;
    lesson: Lesson;
    lessons: Lesson[];
    contentUrl: string;
    canManage: boolean;
};

export default function Learn({ course, lesson, lessons, contentUrl, canManage }: Props) {
    const single = course.mode === 'single';
    const currentIndex = lessons.findIndex((item) => item.id === lesson.id);
    const previous = currentIndex > 0 ? lessons[currentIndex - 1] : null;
    const next = currentIndex >= 0 && currentIndex < lessons.length - 1 ? lessons[currentIndex + 1] : null;

    return (
        <AppLayout>
            <Head title={single ? course.title : `${lesson.title} · ${course.title}`} />
            <div className="space-y-5">
                <nav className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
                    <Link href="/courses" className="hover:text-indigo-600">
                        课程中心
                    </Link>
                    <span className="text-slate-300">/</span>
                    <Link href={`/courses/${course.id}`} className="hover:text-indigo-600">
                        {course.title}
                    </Link>
                    <span className="text-slate-300">/</span>
                    <span className="text-slate-800">{single ? '整课内容' : lesson.title}</span>
                </nav>

                {canManage && course.status !== 'published' && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        当前为管理员预览视图，学员暂不可见该课程。
                    </div>
                )}

                <div className={single ? 'space-y-4' : 'grid items-start gap-6 lg:grid-cols-[280px_minmax(0,1fr)]'}>
                    {!single && (
                        <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-24">
                            <div className="border-b border-slate-100 px-4 py-4">
                                <Link
                                    href={`/courses/${course.id}`}
                                    className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-indigo-600"
                                >
                                    <ArrowLeftIcon className="h-3.5 w-3.5" />
                                    返回课程详情
                                </Link>
                                <h2 className="mt-2 line-clamp-2 text-sm font-semibold text-slate-900">
                                    {course.title}
                                </h2>
                                <p className="mt-1 text-xs text-slate-400">共 {lessons.length} 个课时</p>
                            </div>
                            <ol className="max-h-[62vh] divide-y divide-slate-100 overflow-y-auto">
                                {lessons.map((item, index) => {
                                    const active = item.id === lesson.id;

                                    return (
                                        <li key={item.id}>
                                            <Link
                                                href={`/courses/${course.id}/lessons/${item.id}`}
                                                className={`flex items-start gap-2.5 px-4 py-3 text-sm transition-colors ${
                                                    active
                                                        ? 'border-l-2 border-indigo-600 bg-indigo-50/70 text-indigo-700'
                                                        : 'border-l-2 border-transparent text-slate-600 hover:bg-slate-50'
                                                }`}
                                            >
                                                <span
                                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg ${
                                                        active
                                                            ? 'bg-indigo-600 text-white'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {lessonIcon(item.type, 'h-3.5 w-3.5')}
                                                </span>
                                                <span className="min-w-0 flex-1">
                                                    <span className="line-clamp-2 leading-snug font-medium">
                                                        {index + 1}. {item.title}
                                                    </span>
                                                    <span className="mt-1 block text-[11px] text-slate-400">
                                                        {lessonTypeLabels[item.type] ?? item.type}
                                                        {item.duration_seconds
                                                            ? ` · ${formatDuration(item.duration_seconds)}`
                                                            : ''}
                                                    </span>
                                                </span>
                                            </Link>
                                        </li>
                                    );
                                })}
                            </ol>
                        </aside>
                    )}

                    <section className="min-w-0 space-y-4">
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <div className="min-w-0">
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 font-medium text-indigo-700">
                                            {lessonIcon(lesson.type, 'h-3.5 w-3.5')}
                                            {lessonTypeLabels[lesson.type] ?? lesson.type}
                                        </span>
                                        {lesson.duration_seconds ? (
                                            <span className="inline-flex items-center gap-1 text-slate-400">
                                                <ClockIcon className="h-3.5 w-3.5" />
                                                {formatDuration(lesson.duration_seconds)}
                                            </span>
                                        ) : null}
                                    </div>
                                    <h1 className="mt-2 text-xl font-semibold text-slate-900">
                                        {single ? course.title : lesson.title}
                                    </h1>
                                </div>

                                {lesson.type === 'html' && (
                                    <a
                                        href={contentUrl}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                    >
                                        {canManage ? '新窗口预览课件' : '新窗口打开课件'}
                                    </a>
                                )}
                            </div>

                            {lesson.type === 'video' && (
                                <div className="overflow-hidden rounded-xl bg-black">
                                    <video
                                        key={lesson.id}
                                        src={contentUrl}
                                        controls
                                        playsInline
                                        preload="metadata"
                                        className="aspect-video w-full bg-black"
                                    >
                                        当前浏览器不支持视频播放。
                                    </video>
                                </div>
                            )}

                            {lesson.type === 'pdf' && <PdfViewer url={contentUrl} title={lesson.title} />}

                            {lesson.type === 'html' && (
                                <div className="space-y-3">
                                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                                        <iframe
                                            key={lesson.id}
                                            src={contentUrl}
                                            title={single ? course.title : lesson.title}
                                            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-modals"
                                            referrerPolicy="no-referrer"
                                            allowFullScreen
                                            className="h-[72vh] min-h-[480px] w-full border-0 bg-white"
                                        />
                                    </div>
                                    <p className="text-xs leading-relaxed text-slate-400">
                                        课件在隔离环境中运行。如果课件显示异常，可尝试点击右上角“新窗口打开课件”。
                                    </p>
                                </div>
                            )}
                        </div>

                        {single ? (
                            <div className="flex items-center justify-between gap-3">
                                <Link
                                    href={`/courses/${course.id}`}
                                    className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                >
                                    <ArrowLeftIcon className="h-4 w-4" />
                                    返回课程
                                </Link>
                            </div>
                        ) : (
                            <div className="flex items-center justify-between gap-3">
                                {previous ? (
                                    <Link
                                        href={`/courses/${course.id}/lessons/${previous.id}`}
                                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                    >
                                        <ArrowLeftIcon className="h-4 w-4" />
                                        <span className="max-w-48 truncate">{previous.title}</span>
                                    </Link>
                                ) : (
                                    <span />
                                )}
                                {next ? (
                                    <Link
                                        href={`/courses/${course.id}/lessons/${next.id}`}
                                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                                    >
                                        <span className="max-w-48 truncate">{next.title}</span>
                                        <ArrowRightIcon className="h-4 w-4" />
                                    </Link>
                                ) : (
                                    <Link
                                        href={`/courses/${course.id}`}
                                        className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                                    >
                                        完成学习，返回课程
                                    </Link>
                                )}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </AppLayout>
    );
}
