import type { ReactNode } from 'react';

type Props = {
    title: string;
    description?: string;
    action?: ReactNode;
    icon?: ReactNode;
};

export default function EmptyState({ title, description, action, icon }: Props) {
    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
            {icon && (
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-xl bg-slate-100 text-slate-400">
                    {icon}
                </div>
            )}
            <h3 className="text-base font-medium text-slate-800">{title}</h3>
            {description && <p className="mt-1.5 max-w-md text-sm text-slate-500">{description}</p>}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
