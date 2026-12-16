import { Head, Link } from '@inertiajs/react';

import CourseCard from '../components/CourseCard';
import EmptyState from '../components/EmptyState';
import { ArrowRightIcon, BookIcon, PinIcon, ShieldIcon } from '../components/Icons';
import AppLayout from '../layouts/AppLayout';
import { formatDate, queryString } from '../lib/format';
import { formatPercentage } from '../lib/reader';
import { useAuthUser } from '../lib/page';
import type { Category, Course, ReadingProgress, Standard } from '../types';

type Props = {
    standards: Standard[];
    courses: Course[];
    courseCategories: Category[];
    continueReading: ReadingProgress[];
    stats: {
        courses: number;
        standards: number;
    };
};

export default function Dashboard({ standards, courses, courseCategories, continueReading, stats }: Props) {
    const user = useAuthUser();

    return (
        <AppLayout>
            <Head title="工作台" />
            <div className="space-y-10">
                <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-indigo-600 via-indigo-700 to-slate-900 px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10">
                    <div className="pointer-events-none absolute -top-24 -right-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
                    <div className="pointer-events-none absolute -bottom-24 left-1/3 h-56 w-56 rounded-full bg-sky-400/20 blur-3xl" />
                    <div className="relative">
                        <p className="text-sm text-indigo-200">你好，{user?.name}</p>
                        <h1 className="mt-2 text-2xl font-semibold sm:text-3xl">欢迎回到内容创作与运营中心</h1>
                        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-indigo-100">
                            在这里阅读视频创作与视频号运营课程电子书，随时查阅最新的视频发布审核标准。
                        </p>

                        <div className="mt-7 flex flex-wrap items-center gap-3">
                            <Link
                                href="/courses"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50"
                            >
                                <BookIcon className="h-4 w-4" />
                                浏览课程
                            </Link>
                            <Link
                                href="/standards"
                                className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2.5 text-sm font-medium text-white ring-1 ring-white/25 transition-colors hover:bg-white/20"
                            >
                                <ShieldIcon className="h-4 w-4" />
                                查看标准
                            </Link>
                        </div>

                        <div className="mt-8 flex gap-8 border-t border-white/15 pt-6 text-sm">
                            <div>
                                <div className="text-2xl font-semibold">{stats.courses}</div>
                                <div className="mt-0.5 text-indigo-200">已发布课程</div>
                            </div>
                            <div>
                                <div className="text-2xl font-semibold">{stats.standards}</div>
                                <div className="mt-0.5 text-indigo-200">现行标准</div>
                            </div>
                        </div>
                    </div>
                </section>

                {courseCategories.length > 0 && (
                    <section>
                        <div className="mb-3 flex items-center gap-2 text-sm text-slate-500">
                            <span>按分类快速查找课程</span>
                        </div>
                        <div className="flex flex-wrap gap-2">
                            {courseCategories.map((category) => (
                                <Link
                                    key={category.id}
                                    href={`/courses${queryString({ category: category.id })}`}
                                    className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition-colors hover:border-indigo-300 hover:text-indigo-700"
                                >
                                    {category.name}
                                </Link>
                            ))}
                        </div>
                    </section>
                )}

                {continueReading.length > 0 && (
                    <section>
                        <div className="mb-4">
                            <h2 className="text-lg font-semibold text-slate-900">继续阅读</h2>
                            <p className="mt-0.5 text-sm text-slate-500">自动记住你的阅读位置，从上次停下的地方继续</p>
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                            {continueReading.map((item) => {
                                const percentage = Math.min(100, Math.max(0, item.percentage));

                                return (
                                    <Link
                                        key={item.id}
                                        href={`/courses/${item.course?.id}/read`}
                                        className="group flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                                    >
                                        <div className="h-24 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                                            {item.course?.cover_file_id ? (
                                                <img
                                                    src={`/media/courses/${item.course.id}/cover`}
                                                    alt={item.course.title}
                                                    className="h-full w-full object-cover"
                                                />
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-indigo-500 to-slate-900 text-white/80">
                                                    <BookIcon className="h-6 w-6" />
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex min-w-0 flex-1 flex-col">
                                            <h3 className="line-clamp-1 text-sm font-semibold text-slate-900 group-hover:text-indigo-700">
                                                {item.course?.title}
                                            </h3>
                                            <p className="mt-1 line-clamp-1 text-xs text-slate-400">
                                                {item.chapter_title || '继续阅读'}
                                            </p>
                                            <div className="mt-auto pt-3">
                                                <div className="flex items-center justify-between text-[11px] text-slate-400">
                                                    <span>已读 {formatPercentage(percentage)}</span>
                                                    <span className="font-medium text-indigo-600">继续阅读 →</span>
                                                </div>
                                                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-slate-100">
                                                    <div
                                                        className="h-full rounded-full bg-indigo-500"
                                                        style={{ width: `${percentage}%` }}
                                                    />
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                );
                            })}
                        </div>
                    </section>
                )}

                <section>
                    <div className="mb-4 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">现行标准</h2>
                            <p className="mt-0.5 text-sm text-slate-500">置顶与最近更新的审核标准、运营规范</p>
                        </div>
                        <Link
                            href="/standards"
                            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                            查看全部
                            <ArrowRightIcon className="h-4 w-4" />
                        </Link>
                    </div>

                    {standards.length === 0 ? (
                        <EmptyState
                            title="暂无现行标准"
                            description="管理员发布标准版本后，会显示在这里。"
                            icon={<ShieldIcon className="h-6 w-6" />}
                        />
                    ) : (
                        <div className="grid gap-4 md:grid-cols-2">
                            {standards.map((standard) => (
                                <Link
                                    key={standard.id}
                                    href={`/standards/${standard.id}`}
                                    className="group flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
                                >
                                    <div className="flex flex-wrap items-center gap-2 text-xs">
                                        {standard.is_pinned && (
                                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                                                <PinIcon className="h-3 w-3" />
                                                置顶
                                            </span>
                                        )}
                                        {standard.category && (
                                            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">
                                                {standard.category.name}
                                            </span>
                                        )}
                                        {standard.current_version && (
                                            <span className="rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">
                                                现行 · {standard.current_version.version_no}
                                            </span>
                                        )}
                                    </div>
                                    <h3 className="mt-3 text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                                        {standard.title}
                                    </h3>
                                    <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-500">
                                        {standard.summary || '暂无简介'}
                                    </p>
                                    <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                                        <span>
                                            生效日期：
                                            {formatDate(standard.current_version?.effective_at)}
                                        </span>
                                        <ArrowRightIcon className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                                    </div>
                                </Link>
                            ))}
                        </div>
                    )}
                </section>

                <section>
                    <div className="mb-4 flex items-end justify-between gap-4">
                        <div>
                            <h2 className="text-lg font-semibold text-slate-900">最新课程</h2>
                            <p className="mt-0.5 text-sm text-slate-500">最近上架的 EPUB 电子书课程</p>
                        </div>
                        <Link
                            href="/courses"
                            className="inline-flex items-center gap-1 text-sm font-medium text-indigo-600 hover:text-indigo-700"
                        >
                            查看全部
                            <ArrowRightIcon className="h-4 w-4" />
                        </Link>
                    </div>

                    {courses.length === 0 ? (
                        <EmptyState
                            title="暂无已发布课程"
                            description="管理员发布 EPUB 课程后，会显示在这里。"
                            icon={<BookIcon className="h-6 w-6" />}
                        />
                    ) : (
                        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                            {courses.map((course, index) => (
                                <CourseCard key={course.id} course={course} index={index} />
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </AppLayout>
    );
}
