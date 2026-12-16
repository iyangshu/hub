import type { Annotation } from '../types';

export type ReaderTheme = 'light' | 'sepia' | 'dark';
export type ReaderFont = 'default' | 'song' | 'hei' | 'kai';

export type ReaderSettings = {
    fontSize: number;
    lineHeight: number;
    font: ReaderFont;
    theme: ReaderTheme;
};

export const defaultReaderSettings: ReaderSettings = {
    fontSize: 18,
    lineHeight: 1.8,
    font: 'default',
    theme: 'light',
};

export const readerThemeOrder: ReaderTheme[] = ['light', 'sepia', 'dark'];

export const readerThemes: Record<
    ReaderTheme,
    {
        label: string;
        pageBg: string;
        pageColor: string;
        outerBg: string;
        surface: string;
        text: string;
        muted: string;
        border: string;
        accent: string;
        link: string;
    }
> = {
    light: {
        label: '日间',
        pageBg: '#ffffff',
        pageColor: '#1e293b',
        outerBg: '#f1f5f9',
        surface: '#ffffff',
        text: '#1e293b',
        muted: '#64748b',
        border: '#e2e8f0',
        accent: '#4f46e5',
        link: '#4f46e5',
    },
    sepia: {
        label: '护眼',
        pageBg: '#f7efdf',
        pageColor: '#4b3b2a',
        outerBg: '#e9dcc5',
        surface: '#fbf5e8',
        text: '#4b3b2a',
        muted: '#8a745a',
        border: '#e2d4bc',
        accent: '#a16207',
        link: '#a16207',
    },
    dark: {
        label: '夜间',
        pageBg: '#111827',
        pageColor: '#dbe3ef',
        outerBg: '#0b1120',
        surface: '#1e293b',
        text: '#e2e8f0',
        muted: '#94a3b8',
        border: '#334155',
        accent: '#818cf8',
        link: '#93c5fd',
    },
};

export const readerFonts: Record<ReaderFont, { label: string; stack: string }> = {
    default: {
        label: '系统默认',
        stack: "-apple-system, BlinkMacSystemFont, 'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', sans-serif",
    },
    song: {
        label: '宋体',
        stack: "'Songti SC', SimSun, 'Noto Serif SC', serif",
    },
    hei: {
        label: '黑体',
        stack: "'PingFang SC', 'Microsoft YaHei', 'Heiti SC', 'Noto Sans SC', sans-serif",
    },
    kai: {
        label: '楷体',
        stack: "KaiTi, 'Kaiti SC', STKaiti, 'Noto Serif SC', serif",
    },
};

export const annotationColors: Record<Annotation['color'], { label: string; fill: string; swatch: string }> = {
    yellow: { label: '黄色', fill: '#facc15', swatch: '#fde047' },
    green: { label: '绿色', fill: '#4ade80', swatch: '#86efac' },
    blue: { label: '蓝色', fill: '#60a5fa', swatch: '#93c5fd' },
    pink: { label: '粉色', fill: '#f472b6', swatch: '#f9a8d4' },
};

const storageKey = 'hub-reader-settings';

export function loadReaderSettings(): ReaderSettings {
    if (typeof window === 'undefined') {
        return defaultReaderSettings;
    }
    try {
        const raw = window.localStorage.getItem(storageKey);
        if (!raw) {
            return defaultReaderSettings;
        }
        const parsed = JSON.parse(raw) as Partial<ReaderSettings>;
        const fontSize = Number(parsed.fontSize);
        const lineHeight = Number(parsed.lineHeight);
        const font = parsed.font as ReaderFont;
        const theme = parsed.theme as ReaderTheme;

        return {
            fontSize: Number.isFinite(fontSize) ? Math.min(32, Math.max(14, fontSize)) : defaultReaderSettings.fontSize,
            lineHeight: Number.isFinite(lineHeight)
                ? Math.min(2.4, Math.max(1.4, lineHeight))
                : defaultReaderSettings.lineHeight,
            font: font in readerFonts ? font : defaultReaderSettings.font,
            theme: theme in readerThemes ? theme : defaultReaderSettings.theme,
        };
    } catch {
        return defaultReaderSettings;
    }
}

export function saveReaderSettings(settings: ReaderSettings) {
    try {
        window.localStorage.setItem(storageKey, JSON.stringify(settings));
    } catch {
        // ignore storage failures (private mode etc.)
    }
}

export function formatPercentage(value: number): string {
    if (!Number.isFinite(value) || value <= 0) {
        return '0%';
    }

    return `${Math.min(100, value).toFixed(value >= 10 ? 0 : 1)}%`;
}
