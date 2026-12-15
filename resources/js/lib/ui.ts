export const inputClass =
    'h-10 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export const textareaClass =
    'w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-indigo-500 focus:ring-4 focus:ring-indigo-100';

export const labelClass = 'mb-1.5 block text-sm font-medium text-slate-700';

export const errorClass = 'mt-1.5 text-sm text-rose-600';

export const hintClass = 'mt-1.5 text-xs leading-relaxed text-slate-400';

export const cardClass = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

export const primaryButton =
    'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60';

export const secondaryButton =
    'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-700 transition-colors hover:border-indigo-200 hover:text-indigo-700';

export const dangerButton =
    'inline-flex h-10 items-center justify-center gap-1.5 rounded-xl border border-rose-200 bg-white px-4 text-sm text-rose-600 transition-colors hover:bg-rose-50 disabled:cursor-not-allowed disabled:opacity-60';

export const smallLink = 'text-sm font-medium text-indigo-600 hover:text-indigo-700';

export function inputWithError(hasError: boolean): string {
    return `${inputClass} ${hasError ? 'border-rose-300 focus:border-rose-400 focus:ring-rose-100' : ''}`;
}
