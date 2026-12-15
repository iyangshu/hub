import { Head, Link, router } from '@inertiajs/react';
import { useState, type FormEvent } from 'react';

import EmptyState from '../../../components/EmptyState';
import { PlusIcon, SearchIcon, UsersIcon } from '../../../components/Icons';
import Pagination from '../../../components/Pagination';
import AdminLayout from '../../../layouts/AdminLayout';
import { formatDateTime } from '../../../lib/format';
import { useAuthUser } from '../../../lib/page';
import { inputClass, primaryButton, secondaryButton, smallLink } from '../../../lib/ui';
import type { Paginator, User } from '../../../types';

type Props = {
    users: Paginator<User>;
    filters: {
        q: string;
    };
};

export default function Index({ users, filters }: Props) {
    const currentUser = useAuthUser();
    const [q, setQ] = useState(filters.q ?? '');

    function submit(event: FormEvent) {
        event.preventDefault();
        const params: Record<string, string> = {};
        if (q.trim() !== '') {
            params.q = q.trim();
        }
        router.get('/admin/users', params, { preserveState: true, replace: true, preserveScroll: true });
    }

    return (
        <AdminLayout
            title="账号管理"
            description="由管理员统一创建员工账号，分配手机号、角色与初始密码。系统不开放自助注册。"
            actions={
                <Link href="/admin/users/create" className={primaryButton}>
                    <PlusIcon className="h-4 w-4" />
                    新建账号
                </Link>
            }
        >
            <Head title="账号管理" />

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
                        placeholder="搜索姓名或手机号"
                        className={`${inputClass} pl-9`}
                    />
                </div>
                <button type="submit" className={secondaryButton}>
                    搜索
                </button>
                {filters.q && (
                    <button
                        type="button"
                        onClick={() => {
                            setQ('');
                            router.get('/admin/users', {}, { preserveState: true, replace: true });
                        }}
                        className="text-sm text-slate-400 underline-offset-2 hover:text-slate-600 hover:underline"
                    >
                        重置
                    </button>
                )}
            </form>

            {users.data.length === 0 ? (
                <EmptyState
                    icon={<UsersIcon className="h-6 w-6" />}
                    title={filters.q ? '没有找到匹配的账号' : '还没有账号'}
                    description={filters.q ? '换个姓名或手机号试试。' : '点击右上角“新建账号”添加第一位员工。'}
                    action={
                        !filters.q ? (
                            <Link href="/admin/users/create" className={primaryButton}>
                                <PlusIcon className="h-4 w-4" />
                                新建账号
                            </Link>
                        ) : undefined
                    }
                />
            ) : (
                <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[760px] text-left text-sm">
                            <thead className="bg-slate-50 text-xs text-slate-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">姓名</th>
                                    <th className="px-4 py-3 font-medium">手机号</th>
                                    <th className="px-4 py-3 font-medium">角色</th>
                                    <th className="px-4 py-3 font-medium">状态</th>
                                    <th className="px-4 py-3 font-medium">创建时间</th>
                                    <th className="px-5 py-3 text-right font-medium">操作</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {users.data.map((user) => {
                                    const isSelf = currentUser?.id === user.id;
                                    const disabled = Boolean(user.disabled_at);

                                    return (
                                        <tr key={user.id} className="hover:bg-slate-50/60">
                                            <td className="px-5 py-3.5">
                                                <div className="flex items-center gap-2">
                                                    <span className="font-medium text-slate-800">{user.name}</span>
                                                    {isSelf && (
                                                        <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-medium text-indigo-700">
                                                            当前账号
                                                        </span>
                                                    )}
                                                    {user.must_change_password && (
                                                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700">
                                                            待改密
                                                        </span>
                                                    )}
                                                </div>
                                            </td>
                                            <td className="px-4 py-3.5 font-mono text-[13px] text-slate-600">
                                                {user.phone}
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                        user.role === 'admin'
                                                            ? 'bg-violet-50 text-violet-700'
                                                            : 'bg-slate-100 text-slate-600'
                                                    }`}
                                                >
                                                    {user.role === 'admin' ? '管理员' : '成员'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5">
                                                <span
                                                    className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                                        disabled
                                                            ? 'bg-rose-50 text-rose-600'
                                                            : 'bg-emerald-50 text-emerald-700'
                                                    }`}
                                                >
                                                    {disabled ? '已停用' : '正常'}
                                                </span>
                                            </td>
                                            <td className="px-4 py-3.5 text-xs whitespace-nowrap text-slate-500">
                                                {formatDateTime(user.created_at)}
                                            </td>
                                            <td className="px-5 py-3.5 text-right">
                                                <Link href={`/admin/users/${user.id}/edit`} className={smallLink}>
                                                    编辑
                                                </Link>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <Pagination paginator={users} />
        </AdminLayout>
    );
}
