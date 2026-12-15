import { Head, router, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { FolderIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { cardClass, errorClass, inputWithError, labelClass, primaryButton } from '../../../lib/ui';
import type { Category } from '../../../types';

type Props = {
    categories: Category[];
};

function AddCategoryForm({ kind }: { kind: 'course' | 'standard' }) {
    const { data, setData, post, processing, errors, reset } = useForm({
        kind,
        name: '',
        sort: 0,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        post('/admin/categories', {
            preserveScroll: true,
            onSuccess: () => reset('name', 'sort'),
        });
    }

    return (
        <form onSubmit={submit} className="mb-4 flex flex-wrap items-start gap-3 rounded-xl bg-slate-50 p-3.5">
            <div className="min-w-48 flex-1">
                <label htmlFor={`name-${kind}`} className={labelClass}>
                    分类名称
                </label>
                <input
                    id={`name-${kind}`}
                    type="text"
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    className={inputWithError(Boolean(errors.name))}
                    placeholder={kind === 'course' ? '例如：拍摄剪辑' : '例如：视频发布审核标准'}
                    maxLength={50}
                />
                {errors.name && <p className={errorClass}>{errors.name}</p>}
                {errors.kind && <p className={errorClass}>{errors.kind}</p>}
            </div>
            <div className="w-28">
                <label htmlFor={`sort-${kind}`} className={labelClass}>
                    排序
                </label>
                <input
                    id={`sort-${kind}`}
                    type="number"
                    min={0}
                    value={data.sort}
                    onChange={(event) => setData('sort', Number(event.target.value))}
                    className={inputWithError(Boolean(errors.sort))}
                />
                {errors.sort && <p className={errorClass}>{errors.sort}</p>}
            </div>
            <div className="pt-7">
                <button type="submit" disabled={processing} className={primaryButton}>
                    {processing ? '添加中…' : '添加分类'}
                </button>
            </div>
        </form>
    );
}

function CategoryRow({ category }: { category: Category }) {
    const { data, setData, put, processing, errors } = useForm({
        name: category.name,
        sort: category.sort,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/categories/${category.id}`, { preserveScroll: true });
    }

    function destroy() {
        if (window.confirm(`确定删除分类「${category.name}」吗？`)) {
            router.delete(`/admin/categories/${category.id}`, { preserveScroll: true });
        }
    }

    return (
        <form
            onSubmit={submit}
            className="flex flex-wrap items-start gap-3 border-t border-slate-100 px-4 py-3.5 first:border-t-0"
        >
            <div className="min-w-48 flex-1">
                <input
                    type="text"
                    value={data.name}
                    onChange={(event) => setData('name', event.target.value)}
                    className={inputWithError(Boolean(errors.name))}
                    maxLength={50}
                    aria-label="分类名称"
                />
                {errors.name && <p className={errorClass}>{errors.name}</p>}
            </div>
            <div className="w-24">
                <input
                    type="number"
                    min={0}
                    value={data.sort}
                    onChange={(event) => setData('sort', Number(event.target.value))}
                    className={inputWithError(Boolean(errors.sort))}
                    aria-label="排序"
                />
                {errors.sort && <p className={errorClass}>{errors.sort}</p>}
            </div>
            <div className="flex items-center gap-2">
                <button type="submit" disabled={processing} className={primaryButton}>
                    {processing ? '保存中…' : '保存'}
                </button>
                <button
                    type="button"
                    onClick={destroy}
                    className="inline-flex h-10 items-center rounded-xl px-2.5 text-sm text-rose-500 transition-colors hover:bg-rose-50 hover:text-rose-700"
                >
                    删除
                </button>
            </div>
        </form>
    );
}

function CategorySection({
    title,
    description,
    kind,
    categories,
}: {
    title: string;
    description: string;
    kind: 'course' | 'standard';
    categories: Category[];
}) {
    return (
        <section className={cardClass}>
            <div className="mb-4">
                <h2 className="text-base font-semibold text-slate-900">{title}</h2>
                <p className="mt-0.5 text-sm text-slate-500">{description}</p>
            </div>

            <AddCategoryForm kind={kind} />

            {categories.length === 0 ? (
                <p className="rounded-xl border border-dashed border-slate-300 px-4 py-8 text-center text-sm text-slate-400">
                    还没有分类，可以在上方添加。
                </p>
            ) : (
                <div className="overflow-hidden rounded-xl border border-slate-200">
                    <div className="flex gap-3 bg-slate-50 px-4 py-2.5 text-xs text-slate-500">
                        <span className="min-w-48 flex-1">分类名称</span>
                        <span className="w-24">排序</span>
                        <span className="w-36">操作</span>
                    </div>
                    {categories.map((category) => (
                        <CategoryRow key={category.id} category={category} />
                    ))}
                </div>
            )}
        </section>
    );
}

export default function Index({ categories }: Props) {
    const courseCategories = categories.filter((category) => category.kind === 'course');
    const standardCategories = categories.filter((category) => category.kind === 'standard');

    return (
        <AdminLayout
            title="分类管理"
            description="维护课程中心与标准中心使用的分类。排序值越小越靠前；分类下仍有内容时不能删除。"
        >
            <Head title="分类管理" />
            <div className="grid items-start gap-6 xl:grid-cols-2">
                <CategorySection
                    title="课程分类"
                    description="用于课程中心筛选与课程归类。"
                    kind="course"
                    categories={courseCategories}
                />
                <CategorySection
                    title="标准分类"
                    description="用于标准中心筛选与标准归类，例如“视频发布审核标准”。"
                    kind="standard"
                    categories={standardCategories}
                />
            </div>
            <div className="mt-6 flex items-center gap-2 text-xs text-slate-400">
                <FolderIcon className="h-4 w-4" />
                每个分类名称在同一用途下不能重复；排序值相同则按创建顺序排列。
            </div>
        </AdminLayout>
    );
}
