import { Head, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import CourseCard from '../../components/CourseCard';
import EmptyState from '../../components/EmptyState';
import { BookIcon, SearchIcon } from '../../components/Icons';
import Pagination from '../../components/Pagination';
import AppLayout from '../../layouts/AppLayout';
import type { Category, Course, Paginator } from '../../types';

type Props = {
    courses: Paginator<Course>;
    categories: Category[];
    filters: {
        q: string;
        category: number;
    };
    progress: Record<string, number>;
};

export default function Index({ courses, categories, filters, progress }: Props) {
    const [q, setQ] = useState(filters.q ?? '');

    function visit(category: number, keyword: string) {
        const params: Record<string, string | number> = {};
        if (keyword.trim() !== '') {
            params.q = keyword.trim();
        }
        if (category > 0) {
            params.category = category;
        }
        router.get('/courses', params, { preserveState: true, replace: true, preserveScroll: true });
    }

    function submit(event: FormEvent) {
        event.preventDefault();
        visit(filters.category ?? 0, q);
    }

    return (
        <AppLayout>
            <Head title="课程中心" />
            <div className="space-y-6">
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold text-slate-900">课程中心</h1>
                        <p className="mt-1 text-sm text-slate-500">
                            EPUB 电子书，支持在线翻页、全文搜索、书签与划线笔记
                        </p>
                    </div>
                    <form onSubmit={submit} className="relative w-full sm:w-72">
                        <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        <input
                            type="search"
                            value={q}
                            onChange={(event) => setQ(event.target.value)}
                            placeholder="搜索课程名称、作者或简介"
                            className="h-10 w-full rounded-xl border border-slate-200 bg-white pr-3 pl-9 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100"
                        />
                    </form>
                </div>

                <div className="flex flex-wrap gap-2">
                    <button
                        type="button"
                        onClick={() => visit(0, q)}
                        className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                            !filters.category
                                ? 'border-indigo-600 bg-indigo-600 font-medium text-white'
                                : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                        }`}
                    >
                        全部
                    </button>
                    {categories.map((category) => (
                        <button
                            key={category.id}
                            type="button"
                            onClick={() => visit(category.id, q)}
                            className={`rounded-full border px-4 py-1.5 text-sm transition-colors ${
                                filters.category === category.id
                                    ? 'border-indigo-600 bg-indigo-600 font-medium text-white'
                                    : 'border-slate-200 bg-white text-slate-600 hover:border-indigo-200 hover:text-indigo-700'
                            }`}
                        >
                            {category.name}
                        </button>
                    ))}
                    {(filters.q || filters.category > 0) && (
                        <button
                            type="button"
                            onClick={() => {
                                setQ('');
                                router.get('/courses', {}, { preserveState: true, replace: true });
                            }}
                            className="px-2 py-1.5 text-sm text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                        >
                            清除筛选
                        </button>
                    )}
                </div>

                {courses.data.length === 0 ? (
                    <EmptyState
                        icon={<BookIcon className="h-6 w-6" />}
                        title={filters.q || filters.category ? '没有找到匹配的课程' : '暂无已发布课程'}
                        description={
                            filters.q || filters.category
                                ? '换个关键词或分类试试，或清除当前筛选条件。'
                                : '管理员发布 EPUB 课程后，会显示在这里。'
                        }
                    />
                ) : (
                    <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
                        {courses.data.map((course, index) => (
                            <CourseCard
                                key={course.id}
                                course={course}
                                index={index}
                                progress={progress[String(course.id)] ?? 0}
                            />
                        ))}
                    </div>
                )}

                <Pagination paginator={courses} />
            </div>
        </AppLayout>
    );
}
