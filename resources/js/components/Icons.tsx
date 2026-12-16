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

export function ListIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M8 6h12" />
            <path d="M8 12h12" />
            <path d="M8 18h12" />
            <path d="M4 6h.01" />
            <path d="M4 12h.01" />
            <path d="M4 18h.01" />
        </svg>
    );
}

export function BookmarkIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M6 4h12v16l-6-4-6 4z" />
        </svg>
    );
}

export function NoteIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9l-5 5H6a2 2 0 0 1-2-2z" />
            <path d="M15 19v-5h5" />
            <path d="M8 8h8" />
            <path d="M8 12h5" />
        </svg>
    );
}

export function SettingsIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.2a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.9.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.2a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.9.3h.1a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.9v.1a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 1z" />
        </svg>
    );
}

export function MaximizeIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M8 3H3v5" />
            <path d="m3 3 6 6" />
            <path d="M16 3h5v5" />
            <path d="m21 3-6 6" />
            <path d="M8 21H3v-5" />
            <path d="m3 21 6-6" />
            <path d="M16 21h5v-5" />
            <path d="m21 21-6-6" />
        </svg>
    );
}

export function MinimizeIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M3 8h5V3" />
            <path d="m3 8 6-6" />
            <path d="M21 8h-5V3" />
            <path d="m21 8-6-6" />
            <path d="M3 16h5v5" />
            <path d="m3 16 6 6" />
            <path d="M21 16h-5v5" />
            <path d="m21 16-6 6" />
        </svg>
    );
}

export function CloseIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M6 6l12 12" />
            <path d="M18 6 6 18" />
        </svg>
    );
}

export function TrashIcon(props: IconProps) {
    return (
        <svg {...base(props)}>
            <path d="M4 7h16" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M6 7l1 13h10l1-13" />
            <path d="M9 7V4h6v3" />
        </svg>
    );
}
