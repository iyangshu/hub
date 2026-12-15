import { Head, Link, router } from '@inertiajs/react';

import EmptyState from '../../../components/EmptyState';
import { ArrowLeftIcon, BookIcon, CodeIcon, FileIcon, PlayIcon, PlusIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { courseStatusLabels, formatBytes, formatDuration, lessonTypeLabels } from '../../../lib/format';
import { primaryButton, secondaryButton, smallLink } from '../../../lib/ui';
import type { Course, Lesson } from '../../../types';
import { courseStatusBadge } from '../Courses/Index';

type Props = {
    course: Course;
    lessons: Lesson[];
};

function typeBadge(type: string): string {
    if (type === 'pdf') {
        return 'bg-rose-50 text-rose-700';
    }
    if (type === 'html') {
        return 'bg-emerald-50 text-emerald-700';
    }

    return 'bg-indigo-50 text-indigo-700';
}

function TypeIcon({ type }: { type: string }) {
    if (type === 'pdf') {
        return <FileIcon className="h-3.5 w-3.5" />;
    }
    if (type === 'html') {
        return <CodeIcon className="h-3.5 w-3.5" />;
    }

    return <PlayIcon className="h-3.5 w-3.5" />;
}

export default function Index({ course, lessons }: Props) {
    function destroy(lesson: Lesson) {
        if (window.confirm(`确定删除课时「${lesson.title}」吗？上传的文件或课件包也会一并清理。`)) {
            router.delete(`/admin/lessons/${lesson.id}`, { preserveScroll: true });
        }
    }

    return (
        <AdminLayout
            title="课时管理"
            description={`课程：${course.title}`}
            actions={
                <>
                    <Link href={`/admin/courses/${course.id}/edit`} className={secondaryButton}>
                        <ArrowLeftIcon className="h-4 w-4" />
                        课程信息
                    </Link>
                    <Link href={`/courses/${course.id}`} className={secondaryButton}>
                        查看课程页
                    </Link>
                    <Link href={`/admin/courses/${course.id}/lessons/create`} className={primaryButton}>
                        <PlusIcon className="h-4 w-4" />
                        添加课时
                    </Link>
                </>
            }
        >
            <Head title={`课时管理 · ${course.title}`} />

            <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-slate-200 bg-white px-5 py-4 shadow-sm">
                <span className="text-sm text-slate-500">课程状态</span>
                <span
                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${courseStatusBadge(course.status)}`}
                >
                    {courseStatusLabels[course.status] ?? course.status}
                </span>
                <span className="text-xs leading-relaxed text-slate-400">
                    {course.status === 'published'
                        ? '课程已发布，课时内容修改后学员立即可以看到。'
                        : '课程尚未发布，添加完课时后记得回到课程信息页发布课程。'}
                </span>
            </div>

            {lessons.length === 0 ? (
                <EmptyState
                    icon={<BookIcon className="h-6 w-6" />}
                    title="还没有课时"
                    description="可以添加视频、PDF 文件，或上传以 index.html 为入口的 HTML 课件 zip 包。"
                    action={
                        <Link href={`/admin/courses/${course.id}/lessons/create`} className={primaryButton}>
                            <PlusIcon className="h-4 w-4" />
                            添加第一个课时
                        </Link>
                    }
                />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[820px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500">
                                <tr>
                                    <th className="w-20 px-5 py-3 font-medium">排序</th>
                                    <th className="px-4 py-3 font-medium">课时名称</th>
                                    <th className="px-4 py-3 font-medium">类型</th>
                                    <th className="px-4 py-3 font-medium">内容</th>
                                    <th className="px-5 py-3 text-right font-medium">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {lessons.map((lesson) => (
                                    <tr key={lesson.id} className="hover:bg-slate-50/60">
                                        <td className="px-5 py-3.5 text-slate-500">{lesson.sort}</td>
                                        <td className="px-4 py-3.5">
                                            <Link
                                                href={`/admin/lessons/${lesson.id}/edit`}
                                                className="font-medium text-slate-800 hover:text-indigo-700"
                                            >
                                                {lesson.title}
                                            </Link>
                                            {lesson.duration_seconds ? (
                                                <span className="ml-2 text-xs text-slate-400">
                                                    {formatDuration(lesson.duration_seconds)}
                                                </span>
                                            ) : null}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <span
                                                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${typeBadge(lesson.type)}`}
                                            >
                                                <TypeIcon type={lesson.type} />
                                                {lessonTypeLabels[lesson.type] ?? lesson.type}
                                            </span>
                                        </td>
                                        <td className="px-4 py-3.5 text-xs text-slate-500">
                                            {lesson.type === 'html' && lesson.html_package ? (
                                                <span>
                                                    {lesson.html_package.original_name} ·{' '}
                                                    {lesson.html_package.file_count} 个文件 ·{' '}
                                                    {formatBytes(lesson.html_package.total_size)}
                                                </span>
                                            ) : lesson.file ? (
                                                <span>
                                                    {lesson.file.original_name} · {formatBytes(lesson.file.size)}
                                                </span>
                                            ) : (
                                                <span className="text-rose-500">内容缺失，请编辑课时重新上传</span>
                                            )}
                                        </td>
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center justify-end gap-3 whitespace-nowrap">
                                                <Link href={`/admin/lessons/${lesson.id}/edit`} className={smallLink}>
                                                    编辑
                                                </Link>
                                                <button
                                                    type="button"
                                                    onClick={() => destroy(lesson)}
                                                    className="text-sm text-rose-500 hover:text-rose-700"
                                                >
                                                    删除
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
