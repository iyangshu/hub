import { Link } from '@inertiajs/react';

import { formatDate } from '../lib/format';
import type { Course } from '../types';
import { ArrowRightIcon, PinIcon, PlayIcon } from './Icons';

type Props = {
    course: Course;
    index?: number;
};

const coverPalette = [
    'from-indigo-500 to-violet-600',
    'from-sky-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-slate-600 to-slate-800',
];

export default function CourseCard({ course, index = 0 }: Props) {
    return (
        <Link
            href={`/courses/${course.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
        >
            <div className="relative aspect-video overflow-hidden bg-slate-100">
                {course.cover_file_id ? (
                    <img
                        src={`/media/courses/${course.id}/cover`}
                        alt={course.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                ) : (
                    <div
                        className={`flex h-full w-full items-center justify-center bg-gradient-to-br ${coverPalette[index % coverPalette.length]} text-4xl font-semibold text-white/90`}
                    >
                        {course.title.slice(0, 1)}
                    </div>
                )}
                <div className="absolute inset-0 flex items-center justify-center bg-slate-900/0 transition group-hover:bg-slate-900/20">
                    <span className="flex h-11 w-11 scale-90 items-center justify-center rounded-full bg-white/90 text-indigo-600 opacity-0 shadow transition group-hover:scale-100 group-hover:opacity-100">
                        <PlayIcon className="h-5 w-5" />
                    </span>
                </div>
            </div>
            <div className="flex flex-1 flex-col p-5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    {course.is_pinned && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 font-medium text-amber-700">
                            <PinIcon className="h-3 w-3" />
                            置顶
                        </span>
                    )}
                    {course.category && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                            {course.category.name}
                        </span>
                    )}
                    {!course.category && !course.is_pinned && <span className="text-slate-400">课程</span>}
                </div>
                <h3 className="mt-2.5 line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                    {course.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
                    {course.summary || '暂无简介'}
                </p>
                <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
                    <span>发布于 {formatDate(course.published_at)}</span>
                    <ArrowRightIcon className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                </div>
            </div>
        </Link>
    );
}
