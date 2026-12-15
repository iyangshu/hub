import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import AppLayout from '../../layouts/AppLayout';

type Props = {
    mustChangePassword: boolean;
};

const inputClass =
    'h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export default function Password({ mustChangePassword }: Props) {
    const { data, setData, put, processing, errors, reset } = useForm({
        current_password: '',
        password: '',
        password_confirmation: '',
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        put('/account/password', {
            preserveScroll: true,
            onFinish: () => reset('password', 'password_confirmation'),
        });
    }

    return (
        <AppLayout>
            <Head title="修改密码" />
            <div className="mx-auto max-w-xl space-y-5">
                <div>
                    <h1 className="text-2xl font-semibold text-slate-900">修改密码</h1>
                    <p className="mt-1 text-sm text-slate-500">为了账号安全，建议使用不易被猜到的密码，至少 8 位。</p>
                </div>

                {mustChangePassword && (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                        当前账号使用的是管理员设置的初始密码，请先修改密码后再继续使用系统。
                    </div>
                )}

                <form
                    onSubmit={submit}
                    className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                    <div>
                        <label htmlFor="current_password" className="mb-1.5 block text-sm font-medium text-slate-700">
                            当前密码
                        </label>
                        <input
                            id="current_password"
                            type="password"
                            autoComplete="current-password"
                            value={data.current_password}
                            onChange={(event) => setData('current_password', event.target.value)}
                            className={inputClass}
                        />
                        {errors.current_password && (
                            <p className="mt-1.5 text-sm text-rose-600">{errors.current_password}</p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                            新密码
                        </label>
                        <input
                            id="password"
                            type="password"
                            autoComplete="new-password"
                            value={data.password}
                            onChange={(event) => setData('password', event.target.value)}
                            className={inputClass}
                            placeholder="至少 8 位"
                        />
                        {errors.password && <p className="mt-1.5 text-sm text-rose-600">{errors.password}</p>}
                    </div>

                    <div>
                        <label
                            htmlFor="password_confirmation"
                            className="mb-1.5 block text-sm font-medium text-slate-700"
                        >
                            确认新密码
                        </label>
                        <input
                            id="password_confirmation"
                            type="password"
                            autoComplete="new-password"
                            value={data.password_confirmation}
                            onChange={(event) => setData('password_confirmation', event.target.value)}
                            className={inputClass}
                        />
                        {errors.password_confirmation && (
                            <p className="mt-1.5 text-sm text-rose-600">{errors.password_confirmation}</p>
                        )}
                    </div>

                    <div className="flex items-center justify-end gap-3 pt-1">
                        <button
                            type="submit"
                            disabled={processing}
                            className="inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                            {processing ? '保存中…' : '保存新密码'}
                        </button>
                    </div>
                </form>
            </div>
        </AppLayout>
    );
}
