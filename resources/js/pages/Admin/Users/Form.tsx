import { Head, Link, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ArrowLeftIcon } from '../../../components/Icons';
import AdminLayout from '../../../layouts/AdminLayout';
import { useAuthUser } from '../../../lib/page';
import {
    cardClass,
    errorClass,
    hintClass,
    inputWithError,
    labelClass,
    primaryButton,
    secondaryButton,
} from '../../../lib/ui';
import type { User } from '../../../types';

type Props = {
    user: User | null;
};

function ResetPasswordForm({ user }: { user: User }) {
    const { data, setData, put, processing, errors, reset } = useForm({
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put(`/admin/users/${user.id}/password`, {
            preserveScroll: true,
            onSuccess: () => reset('password', 'password_confirmation'),
        });
    }

    return (
        <form onSubmit={submit} className={`${cardClass} space-y-4`}>
            <div>
                <h2 className="text-sm font-semibold text-slate-900">重置密码</h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    为「{user.name}」设置新的临时密码。重置后该账号其他设备的登录会失效，下次登录时需修改密码。
                </p>
            </div>

            <div>
                <label htmlFor="reset_password" className={labelClass}>
                    新临时密码
                </label>
                <input
                    id="reset_password"
                    type="password"
                    autoComplete="new-password"
                    value={data.password}
                    onChange={(event) => setData('password', event.target.value)}
                    className={inputWithError(Boolean(errors.password))}
                    placeholder="至少 8 位"
                />
                {errors.password && <p className={errorClass}>{errors.password}</p>}
            </div>

            <div>
                <label htmlFor="reset_password_confirmation" className={labelClass}>
                    确认临时密码
                </label>
                <input
                    id="reset_password_confirmation"
                    type="password"
                    autoComplete="new-password"
                    value={data.password_confirmation}
                    onChange={(event) => setData('password_confirmation', event.target.value)}
                    className={inputWithError(Boolean(errors.password_confirmation))}
                />
                {errors.password_confirmation && <p className={errorClass}>{errors.password_confirmation}</p>}
            </div>

            <button type="submit" disabled={processing} className={`${secondaryButton} w-full`}>
                {processing ? '重置中…' : '重置密码'}
            </button>
        </form>
    );
}

export default function Form({ user }: Props) {
    const currentUser = useAuthUser();
    const isEdit = Boolean(user);
    const isSelf = Boolean(user && currentUser?.id === user.id);

    const { data, setData, post, put, processing, errors } = useForm({
        name: user?.name ?? '',
        phone: user?.phone ?? '',
        role: user?.role ?? ('member' as 'admin' | 'member'),
        disabled: Boolean(user?.disabled_at),
        password: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        if (user) {
            put(`/admin/users/${user.id}`, { preserveScroll: true });
        } else {
            post('/admin/users');
        }
    }

    return (
        <AdminLayout
            title={isEdit ? '编辑账号' : '新建账号'}
            description={
                isEdit
                    ? '修改账号资料、角色与启用状态，或重置登录密码。'
                    : '创建员工账号并设置初始密码，首次登录时系统会要求修改密码。'
            }
            actions={
                <Link href="/admin/users" className={secondaryButton}>
                    <ArrowLeftIcon className="h-4 w-4" />
                    返回列表
                </Link>
            }
        >
            <Head title={isEdit ? '编辑账号' : '新建账号'} />

            <div className={`grid items-start gap-6 ${isEdit ? 'lg:grid-cols-[minmax(0,1fr)_340px]' : 'max-w-2xl'}`}>
                <form onSubmit={submit} className={`${cardClass} space-y-5`}>
                    <div className="grid gap-5 sm:grid-cols-2">
                        <div>
                            <label htmlFor="name" className={labelClass}>
                                姓名 <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="name"
                                type="text"
                                value={data.name}
                                onChange={(event) => setData('name', event.target.value)}
                                className={inputWithError(Boolean(errors.name))}
                                placeholder="员工姓名"
                                maxLength={50}
                            />
                            {errors.name && <p className={errorClass}>{errors.name}</p>}
                        </div>

                        <div>
                            <label htmlFor="phone" className={labelClass}>
                                手机号（登录账号） <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="phone"
                                type="tel"
                                inputMode="numeric"
                                maxLength={11}
                                value={data.phone}
                                onChange={(event) => setData('phone', event.target.value.replace(/\D/g, ''))}
                                className={inputWithError(Boolean(errors.phone))}
                                placeholder="11 位手机号"
                            />
                            {errors.phone && <p className={errorClass}>{errors.phone}</p>}
                        </div>
                    </div>

                    <div>
                        <span className={labelClass}>
                            角色 <span className="text-rose-500">*</span>
                        </span>
                        <div className="grid gap-3 sm:grid-cols-2">
                            {(
                                [
                                    { value: 'member', title: '成员', description: '浏览课程与标准、修改自己的密码' },
                                    { value: 'admin', title: '管理员', description: '管理课程、标准、分类与账号' },
                                ] as const
                            ).map((option) => {
                                const active = data.role === option.value;
                                const locked = isSelf && option.value === 'member';

                                return (
                                    <label
                                        key={option.value}
                                        className={`flex gap-3 rounded-xl border p-3.5 transition-colors ${
                                            active
                                                ? 'border-indigo-500 bg-indigo-50/60 ring-2 ring-indigo-100'
                                                : 'border-slate-200 bg-white hover:border-indigo-200'
                                        } ${locked ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}
                                    >
                                        <input
                                            type="radio"
                                            name="role"
                                            className="sr-only"
                                            checked={active}
                                            disabled={locked}
                                            onChange={() => setData('role', option.value)}
                                        />
                                        <span
                                            className={`mt-1 h-4 w-4 shrink-0 rounded-full border-2 ${
                                                active ? 'border-indigo-600 bg-indigo-600' : 'border-slate-300'
                                            }`}
                                        />
                                        <span>
                                            <span className="block text-sm font-medium text-slate-800">
                                                {option.title}
                                            </span>
                                            <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                                                {option.description}
                                            </span>
                                        </span>
                                    </label>
                                );
                            })}
                        </div>
                        {errors.role && <p className={errorClass}>{errors.role}</p>}
                        {isSelf && <p className={hintClass}>不能降级当前登录的管理员账号。</p>}
                    </div>

                    {isEdit ? (
                        <label
                            className={`flex items-start gap-2.5 rounded-xl border border-slate-200 px-3.5 py-3 ${
                                isSelf ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
                            }`}
                        >
                            <input
                                type="checkbox"
                                checked={data.disabled}
                                disabled={isSelf}
                                onChange={(event) => setData('disabled', event.target.checked)}
                                className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-rose-600"
                            />
                            <span>
                                <span className="block text-sm font-medium text-slate-700">停用该账号</span>
                                <span className="mt-0.5 block text-xs leading-relaxed text-slate-400">
                                    停用后该账号无法登录，已登录的会话会立即失效；取消勾选可重新启用。
                                </span>
                            </span>
                        </label>
                    ) : (
                        <div>
                            <label htmlFor="password" className={labelClass}>
                                初始密码 <span className="text-rose-500">*</span>
                            </label>
                            <input
                                id="password"
                                type="password"
                                autoComplete="new-password"
                                value={data.password}
                                onChange={(event) => setData('password', event.target.value)}
                                className={inputWithError(Boolean(errors.password))}
                                placeholder="至少 8 位，首次登录时需修改"
                            />
                            {errors.password && <p className={errorClass}>{errors.password}</p>}
                            <p className={hintClass}>请通过公司内部渠道将手机号和初始密码告知员工。</p>
                        </div>
                    )}

                    {errors.disabled && <p className={errorClass}>{errors.disabled}</p>}

                    <div className="flex items-center justify-end gap-3 border-t border-slate-100 pt-5">
                        <Link href="/admin/users" className={secondaryButton}>
                            取消
                        </Link>
                        <button type="submit" disabled={processing} className={primaryButton}>
                            {processing ? '保存中…' : isEdit ? '保存账号信息' : '创建账号'}
                        </button>
                    </div>
                </form>

                {isEdit && user && <ResetPasswordForm user={user} />}
            </div>
        </AdminLayout>
    );
}
