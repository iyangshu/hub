import { Link } from '@inertiajs/react';

import { formatDate } from '../lib/format';
import { formatPercentage } from '../lib/reader';
import type { Course } from '../types';
import { ArrowRightIcon, BookIcon, PinIcon } from './Icons';

type Props = {
    course: Course;
    index?: number;
    progress?: number;
};

const coverPalette = [
    'from-indigo-500 to-violet-600',
    'from-sky-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-slate-600 to-slate-800',
];

export default function CourseCard({ course, index = 0, progress = 0 }: Props) {
    return (
        <Link
            href={`/courses/${course.id}`}
            className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md"
        >
            <div className="relative aspect-[3/4] overflow-hidden bg-slate-100">
                {course.cover_file_id ? (
                    <img
                        src={`/media/courses/${course.id}/cover`}
                        alt={course.title}
                        loading="lazy"
                        className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
                    />
                ) : (
                    <div
                        className={`flex h-full w-full flex-col items-center justify-center gap-3 bg-gradient-to-br ${coverPalette[index % coverPalette.length]} p-5 text-white`}
                    >
                        <BookIcon className="h-10 w-10 opacity-70" />
                        <span className="line-clamp-3 text-center text-lg leading-snug font-semibold">
                            {course.title}
                        </span>
                    </div>
                )}
                {course.is_pinned && (
                    <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-amber-400/95 px-2 py-0.5 text-[11px] font-medium text-amber-950 shadow-sm">
                        <PinIcon className="h-3 w-3" />
                        置顶
                    </span>
                )}
            </div>
            <div className="flex flex-1 flex-col p-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                    {course.category && (
                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 font-medium text-indigo-700">
                            {course.category.name}
                        </span>
                    )}
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500">EPUB</span>
                </div>
                <h3 className="mt-2 line-clamp-1 text-base font-semibold text-slate-900 group-hover:text-indigo-700">
                    {course.title}
                </h3>
                <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                    {course.author ? `${course.author} 著` : '佚名'}
                </p>
                <p className="mt-2 line-clamp-2 flex-1 text-sm leading-relaxed text-slate-500">
                    {course.summary || '暂无简介'}
                </p>

                {progress > 0 ? (
                    <div className="mt-3">
                        <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>已读</span>
                            <span>{formatPercentage(progress)}</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div
                                className="h-full rounded-full bg-indigo-500"
                                style={{ width: `${Math.min(100, progress)}%` }}
                            />
                        </div>
                    </div>
                ) : (
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-400">
                        <span>发布于 {formatDate(course.published_at)}</span>
                        <ArrowRightIcon className="h-4 w-4 text-slate-300 transition group-hover:translate-x-0.5 group-hover:text-indigo-500" />
                    </div>
                )}
            </div>
        </Link>
    );
}
