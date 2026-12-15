import { Head, Link } from '@inertiajs/react';

interface Props {
    error: {
        status: number;
        message: string;
    };
}

const statusText: Record<number, string> = {
    403: '没有权限访问该页面',
    404: '页面不存在或内容已下架',
    419: '页面已过期，请刷新后重试',
    429: '操作过于频繁，请稍后再试',
    500: '服务器开小差了，请稍后重试',
    503: '服务暂时不可用，请稍后重试',
};

export default function Error({ error }: Props) {
    return (
        <>
            <Head title={`${error.status} · 出错了`} />
            <div className="flex min-h-screen items-center justify-center bg-slate-50 px-6">
                <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-sm">
                    <div className="text-6xl font-bold tracking-tight text-indigo-600">{error.status}</div>
                    <h1 className="mt-4 text-lg font-semibold text-slate-900">
                        {statusText[error.status] ?? '请求未能完成'}
                    </h1>
                    <p className="mt-2 text-sm leading-relaxed text-slate-500">
                        {error.status === 404
                            ? '你访问的页面可能已被移除、下架，或链接地址不正确。'
                            : error.status === 403
                              ? '当前账号没有访问该内容的权限，如需访问请联系管理员。'
                              : '请稍后重试；如果问题持续出现，请联系管理员。'}
                    </p>
                    <div className="mt-7 flex items-center justify-center gap-3">
                        <Link
                            href="/"
                            className="inline-flex h-10 items-center rounded-xl bg-indigo-600 px-5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700"
                        >
                            返回工作台
                        </Link>
                        <button
                            type="button"
                            onClick={() => window.history.back()}
                            className="inline-flex h-10 items-center rounded-xl border border-slate-200 bg-white px-5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-700"
                        >
                            返回上一页
                        </button>
                    </div>
                </div>
            </div>
        </>
    );
}
