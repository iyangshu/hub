import { Head, useForm } from '@inertiajs/react';
import type { FormEvent } from 'react';

import { ShieldIcon } from '../../components/Icons';
import { useSharedProps } from '../../lib/page';

export default function Login() {
    const shared = useSharedProps();
    const { data, setData, post, processing, errors, reset } = useForm({
        phone: '',
        password: '',
        remember: false,
    });

    function submit(event: FormEvent) {
        event.preventDefault();
        post('/login', {
            onFinish: () => reset('password'),
        });
    }

    return (
        <>
            <Head title="登录" />
            <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-50 px-4 py-10">
                <div className="pointer-events-none absolute -top-32 -left-24 h-80 w-80 rounded-full bg-indigo-200/50 blur-3xl" />
                <div className="pointer-events-none absolute -right-24 -bottom-32 h-96 w-96 rounded-full bg-sky-200/50 blur-3xl" />

                <div className="relative grid w-full max-w-4xl overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-200/60 lg:grid-cols-[1.05fr_1fr]">
                    <div className="hidden flex-col justify-between bg-gradient-to-br from-indigo-600 via-indigo-600 to-indigo-800 p-10 text-white lg:flex">
                        <div>
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 text-lg font-bold">
                                    H
                                </span>
                                <span className="text-lg font-semibold tracking-wide">{shared.name || 'Hub'}</span>
                            </div>
                            <h1 className="mt-12 text-3xl leading-snug font-semibold">
                                内容创作与运营
                                <br />
                                内部知识中心
                            </h1>
                            <p className="mt-4 text-sm leading-relaxed text-indigo-100">
                                课程学习、视频发布审核标准与运营规范，统一在这里查阅。
                            </p>
                        </div>

                        <div className="space-y-4 text-sm text-indigo-100">
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                                    1
                                </span>
                                <span>视频、PDF 与交互式 HTML 课件，按课程目录系统学习</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/15">
                                    2
                                </span>
                                <span>视频发布审核标准分版本管理，现行版本与历史记录清晰可查</span>
                            </div>
                            <div className="flex items-start gap-3">
                                <ShieldIcon className="mt-0.5 h-5 w-5 shrink-0 text-indigo-200" />
                                <span>内部系统，账号由管理员统一分配</span>
                            </div>
                        </div>
                    </div>

                    <div className="p-8 sm:p-10">
                        <div className="mb-8">
                            <div className="mb-6 flex items-center gap-2.5 lg:hidden">
                                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-sm font-bold text-white">
                                    H
                                </span>
                                <span className="text-base font-semibold text-slate-900">{shared.name || 'Hub'}</span>
                            </div>
                            <h2 className="text-2xl font-semibold text-slate-900">登录</h2>
                            <p className="mt-1.5 text-sm text-slate-500">使用公司分配的手机号和密码登录</p>
                        </div>

                        <form onSubmit={submit} className="space-y-5" noValidate>
                            <div>
                                <label htmlFor="phone" className="mb-1.5 block text-sm font-medium text-slate-700">
                                    手机号
                                </label>
                                <input
                                    id="phone"
                                    name="phone"
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="username"
                                    autoFocus
                                    maxLength={11}
                                    value={data.phone}
                                    onChange={(event) => setData('phone', event.target.value.replace(/\D/g, ''))}
                                    placeholder="请输入 11 位手机号"
                                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                                        errors.phone
                                            ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                                            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                                    }`}
                                />
                                {errors.phone && <p className="mt-1.5 text-sm text-rose-600">{errors.phone}</p>}
                            </div>

                            <div>
                                <label htmlFor="password" className="mb-1.5 block text-sm font-medium text-slate-700">
                                    密码
                                </label>
                                <input
                                    id="password"
                                    name="password"
                                    type="password"
                                    autoComplete="current-password"
                                    value={data.password}
                                    onChange={(event) => setData('password', event.target.value)}
                                    placeholder="请输入密码"
                                    className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:ring-4 ${
                                        errors.password
                                            ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100'
                                            : 'border-slate-200 focus:border-indigo-500 focus:ring-indigo-100'
                                    }`}
                                />
                                {errors.password && <p className="mt-1.5 text-sm text-rose-600">{errors.password}</p>}
                            </div>

                            <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-600">
                                <input
                                    type="checkbox"
                                    checked={data.remember}
                                    onChange={(event) => setData('remember', event.target.checked)}
                                    className="h-4 w-4 rounded border-slate-300 text-indigo-600 accent-indigo-600"
                                />
                                记住我
                            </label>

                            <button
                                type="submit"
                                disabled={processing}
                                className="flex h-11 w-full items-center justify-center rounded-xl bg-indigo-600 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
                            >
                                {processing ? '登录中…' : '登录'}
                            </button>
                        </form>

                        <p className="mt-8 text-center text-xs leading-relaxed text-slate-400">
                            账号由管理员统一创建
                            <br />
                            忘记密码请联系管理员重置
                        </p>
                    </div>
                </div>
            </div>
        </>
    );
}
