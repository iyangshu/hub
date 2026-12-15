import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

function base(props: IconProps) {
    return {
        viewBox: '0 0 24 24',
        fill: 'none',
        stroke: 'currentColor',
        strokeWidth: 1.8,
        strokeLinecap: 'round' as const,
        strokeLinejoin: 'round' as const,
        'aria-hidden': true,
        ...props,
    };
}

export function SearchIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="11" cy="11" r="7" />
            <path d="m20 20-3.5-3.5" />
        </svg>
    );
}

export function PlayIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M7 5.5v13l11-6.5z" fill="currentColor" stroke="none" />
        </svg>
    );
}

export function BookIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z" />
            <path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H20v3H6.5A2.5 2.5 0 0 1 4 20.5z" />
        </svg>
    );
}

export function ShieldIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 3 5 6v5.5c0 4.2 2.8 7.7 7 9.5 4.2-1.8 7-5.3 7-9.5V6z" />
            <path d="m9.2 12 2 2 3.6-4" />
        </svg>
    );
}

export function FileIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z" />
            <path d="M14 3v5h5" />
        </svg>
    );
}

export function CodeIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="m8 8-4 4 4 4" />
            <path d="m16 8 4 4-4 4" />
            <path d="m13.5 5-3 14" />
        </svg>
    );
}

export function ArrowRightIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M5 12h14" />
            <path d="m13 6 6 6-6 6" />
        </svg>
    );
}

export function ArrowLeftIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M19 12H5" />
            <path d="m11 6-6 6 6 6" />
        </svg>
    );
}

export function PlusIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M12 5v14" />
            <path d="M5 12h14" />
        </svg>
    );
}

export function PinIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M9 4h6l-1 6 3 3v1H7v-1l3-3z" />
            <path d="M12 14v7" />
        </svg>
    );
}

export function LogoutIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
            <path d="M15 8l4 4-4 4" />
            <path d="M19 12H9" />
        </svg>
    );
}

export function KeyIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="8" cy="15" r="4" />
            <path d="m10.8 12.2 8.2-8.2" />
            <path d="m16 7 3 3" />
            <path d="m13 10 2 2" />
        </svg>
    );
}

export function UsersIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="9" cy="8" r="3.5" />
            <path d="M2.5 20a6.5 6.5 0 0 1 13 0" />
            <path d="M16 4.5a3.5 3.5 0 0 1 0 7" />
            <path d="M18 14.5a6 6 0 0 1 3.5 5.5" />
        </svg>
    );
}

export function FolderIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
        </svg>
    );
}

export function CheckIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="m5 12.5 4.5 4.5L19 7.5" />
        </svg>
    );
}

export function AlertIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7.5v5.5" />
            <path d="M12 16.5h.01" />
        </svg>
    );
}

export function ClockIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
        </svg>
    );
}
