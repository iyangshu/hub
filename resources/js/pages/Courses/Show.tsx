import { Head, Link } from '@inertiajs/react';

import { ArrowLeftIcon, BookIcon, PinIcon, PlayIcon, SearchIcon, ShieldIcon } from '../../components/Icons';
import AppLayout from '../../layouts/AppLayout';
import { courseStatusLabels, formatDate } from '../../lib/format';
import { formatPercentage } from '../../lib/reader';
import type { Course, ReadingProgress } from '../../types';

type Props = {
    course: Course;
    progress: ReadingProgress | null;
    canManage: boolean;
};

const features = [
    { icon: BookIcon, title: '目录导航', description: '多级章节自由跳转，翻页阅读更顺畅' },
    { icon: SearchIcon, title: '全文搜索', description: '快速定位书中关键词与段落' },
    { icon: ShieldIcon, title: '书签与进度', description: '自动记住阅读位置，随时继续阅读' },
    { icon: PlayIcon, title: '划线笔记', description: '选中文字高亮并记录想法' },
];

export default function Show({ course, progress, canManage }: Props) {
    const percentage = Math.min(100, Math.max(0, progress?.percentage ?? 0));
    const hasProgress = percentage > 0;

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
                    <div className="grid gap-0 p-6 sm:p-8 lg:grid-cols-[260px_minmax(0,1fr)] lg:gap-10">
                        <div className="mx-auto w-48 sm:w-56 lg:mx-0 lg:w-full">
                            <div className="aspect-[3/4] overflow-hidden rounded-2xl bg-slate-100 shadow-lg shadow-slate-200/70">
                                {course.cover_file_id ? (
                                    <img
                                        src={`/media/courses/${course.id}/cover`}
                                        alt={course.title}
                                        className="h-full w-full object-cover"
                                    />
                                ) : (
                                    <div className="flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br from-indigo-500 via-indigo-600 to-slate-900 p-5 text-white">
                                        <BookIcon className="h-12 w-12 opacity-70" />
                                        <span className="text-center text-lg leading-snug font-semibold">
                                            {course.title}
                                        </span>
                                    </div>
                                )}
                            </div>
                        </div>

                        <div className="mt-6 flex min-w-0 flex-col lg:mt-0">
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
                                <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                                    EPUB 电子书
                                </span>
                                {canManage && (
                                    <span className="rounded-full bg-slate-100 px-2.5 py-1 text-slate-600">
                                        {courseStatusLabels[course.status] ?? course.status}
                                    </span>
                                )}
                            </div>

                            <h1 className="mt-4 text-2xl leading-snug font-semibold text-slate-900 sm:text-3xl">
                                {course.title}
                            </h1>
                            <p className="mt-2 text-sm text-slate-500">
                                {course.author ? `${course.author} 著` : '佚名'}
                            </p>
                            <p className="mt-4 flex-1 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                                {course.summary || '暂无课程简介'}
                            </p>

                            <dl className="mt-6 grid grid-cols-2 gap-4 border-t border-slate-100 pt-5 text-sm sm:max-w-md">
                                <div>
                                    <dt className="text-xs text-slate-400">发布日期</dt>
                                    <dd className="mt-1 text-slate-700">{formatDate(course.published_at)}</dd>
                                </div>
                                <div>
                                    <dt className="text-xs text-slate-400">文件格式</dt>
                                    <dd className="mt-1 text-slate-700">EPUB 电子书</dd>
                                </div>
                            </dl>

                            {hasProgress && (
                                <div className="mt-5 rounded-xl bg-slate-50 px-4 py-3 sm:max-w-md">
                                    <div className="flex items-center justify-between text-xs text-slate-500">
                                        <span>
                                            已读 {formatPercentage(percentage)}
                                            {progress?.chapter_title ? ` · ${progress.chapter_title}` : ''}
                                        </span>
                                        <span>上次阅读 {formatDate(progress?.updated_at)}</span>
                                    </div>
                                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-200">
                                        <div
                                            className="h-full rounded-full bg-indigo-500"
                                            style={{ width: `${percentage}%` }}
                                        />
                                    </div>
                                </div>
                            )}

                            <div className="mt-7 flex flex-wrap gap-3">
                                {course.epub_file_id ? (
                                    <Link
                                        href={`/courses/${course.id}/read`}
                                        className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-6 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                                    >
                                        <BookIcon className="h-4 w-4" />
                                        {hasProgress ? '继续阅读' : '开始阅读'}
                                    </Link>
                                ) : (
                                    <span className="inline-flex h-11 items-center rounded-xl bg-slate-100 px-6 text-sm text-slate-400">
                                        暂无 EPUB 文件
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

                <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {features.map((feature) => (
                        <div key={feature.title} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                                <feature.icon className="h-5 w-5" />
                            </span>
                            <h3 className="mt-3 text-sm font-semibold text-slate-900">{feature.title}</h3>
                            <p className="mt-1 text-xs leading-relaxed text-slate-500">{feature.description}</p>
                        </div>
                    ))}
                </section>
            </div>
        </AppLayout>
    );
}
