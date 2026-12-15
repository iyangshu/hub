import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import EmptyState from '../../../components/EmptyState';
import { BookIcon, CodeIcon, PlusIcon, SearchIcon } from '../../../components/Icons';
import Pagination from '../../../components/Pagination';
import AdminLayout from '../../../layouts/AdminLayout';
import { courseStatusLabels, formatDateTime } from '../../../lib/format';
import { inputClass, primaryButton, secondaryButton, smallLink } from '../../../lib/ui';
import type { Course, Paginator } from '../../../types';

type Props = {
    courses: Paginator<Course>;
    filters: {
        q: string;
        status: string;
    };
};

export function courseStatusBadge(status: string): string {
    if (status === 'published') {
        return 'bg-emerald-50 text-emerald-700';
    }
    if (status === 'archived') {
        return 'bg-slate-100 text-slate-500';
    }

    return 'bg-amber-50 text-amber-700';
}

export default function Index({ courses, filters }: Props) {
    const [q, setQ] = useState(filters.q ?? '');
    const [status, setStatus] = useState(filters.status ?? '');

    function visit(nextStatus: string) {
        const params: Record<string, string> = {};
        if (q.trim() !== '') {
            params.q = q.trim();
        }
        if (nextStatus !== '') {
            params.status = nextStatus;
        }
        router.get('/admin/courses', params, { preserveState: true, replace: true, preserveScroll: true });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        visit(status);
    }

    return (
        <AdminLayout
            title="课程管理"
            description="创建分课时课程，或一次上传完整 HTML 课件课程；发布后学员即可在课程中心看到。"
            actions={
                <>
                    <Link href="/admin/courses/single/create" className={secondaryButton}>
                        <CodeIcon className="h-4 w-4" />
                        上传完整课程
                    </Link>
                    <Link href="/admin/courses/create" className={primaryButton}>
                        <PlusIcon className="h-4 w-4" />
                        新建课程
                    </Link>
                </>
            }
        >
            <Head title="课程管理" />

            <form
                onSubmit={submit}
                className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
                <div className="relative min-w-56 flex-1">
                    <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                        type="search"
                        value={q}
                        onChange={(event) => setQ(event.target.value)}
                        placeholder="搜索课程名称"
                        className={`${inputClass} pl-9`}
                    />
                </div>
                <select
                    value={status}
                    onChange={(event) => setStatus(event.target.value)}
                    className={`${inputClass} w-36`}
                >
                    <option value="">全部状态</option>
                    <option value="draft">草稿</option>
                    <option value="published">已发布</option>
                    <option value="archived">已下架</option>
                </select>
                <button type="submit" className={secondaryButton}>
                    筛选
                </button>
                {(filters.q || filters.status) && (
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            setStatus('');
                            router.get('/admin/courses', {}, { preserveState: true, replace: true });
                        }}
                        className="text-sm text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                    >
                        重置
                    </button>
                )}
            </form>

            {courses.data.length === 0 ? (
                <EmptyState
                    icon={<BookIcon className="h-6 w-6" />}
                    title={filters.q || filters.status ? '没有找到匹配的课程' : '还没有课程'}
                    description={
                        filters.q || filters.status
                            ? '调整筛选条件后再试。'
                            : '点击右上角“新建课程”创建分课时课程，或“上传完整课程”一次上传 HTML 整课。'
                    }
                    action={
                        !filters.q && !filters.status ? (
                            <div className="flex flex-wrap items-center justify-center gap-3">
                                <Link href="/admin/courses/single/create" className={secondaryButton}>
                                    <CodeIcon className="h-4 w-4" />
                                    上传完整课程
                                </Link>
                                <Link href="/admin/courses/create" className={primaryButton}>
                                    <PlusIcon className="h-4 w-4" />
                                    新建课程
                                </Link>
                            </div>
                        ) : undefined
                    }
                />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">课程</th>
                                    <th className="px-4 py-3 font-medium">分类</th>
                                    <th className="px-4 py-3 font-medium">状态</th>
                                    <th className="px-4 py-3 font-medium">发布时间</th>
                                    <th className="px-5 py-3 text-right font-medium">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {courses.data.map((course) => (
                                    <tr key={course.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-2">
                                                <Link
                                                    href={`/admin/courses/${course.id}/edit`}
                                                    className="font-medium text-slate-800 hover:text-indigo-700"
                                                >
                                                    {course.title}
                                                </Link>
                                                <span
                                                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                                                        course.mode === 'single'
                                                            ? 'bg-sky-50 text-sky-700'
                                                            : 'bg-slate-100 text-slate-500'
                                                    }`}
                                                >
                                                    {course.mode === 'single' ? '整课' : '分课时'}
                                                </span>
                                                {course.is_pinned && (
                                                    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                        置顶
                                                    </span>
                                                )}
                                            </div>
                                            {course.summary && (
                                                <p className="mt-1 line-clamp-1 max-w-md text-xs text-slate-400">
                                                    {course.summary}
                                                </p>
                                            )}
                                        </td>
                                        <td className="px-4 py-3.5 text-slate-600">
                                            {course.category?.name ?? <span className="text-slate-300">未分类</span>}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${courseStatusBadge(course.status)}`}
                                            >
                                                {courseStatusLabels[course.status] ?? course.status}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500">
                                            {formatDateTime(course.published_at)}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                                                {course.mode !== 'single' && (
                                                    <Link
                                                        href={`/admin/courses/${course.id}/lessons`}
                                                        className={smallLink}
                                                    >
                                                        课时
                                                    </Link>
                                                )}
                                                <Link href={`/admin/courses/${course.id}/edit`} className={smallLink}>
                                                    编辑
                                                </Link>
                                                <Link
                                                    href={`/courses/${course.id}`}
                                                    className="text-sm text-slate-500 hover:text-slate-700"
                                                >
                                                    预览
                                                </Link>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <Pagination paginator={courses} />
        </AdminLayout>
    );
}
