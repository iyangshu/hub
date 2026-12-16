import { Head, Link } from '@inertiajs/react';
import ePub, { type Book, type Contents, type NavItem, type Rendition } from 'epubjs';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';

import {
    ArrowLeftIcon,
    ArrowRightIcon,
    BookIcon,
    BookmarkIcon,
    CloseIcon,
    ListIcon,
    MaximizeIcon,
    MinimizeIcon,
    NoteIcon,
    SearchIcon,
    SettingsIcon,
    TrashIcon,
} from '../../components/Icons';
import { jsonRequest } from '../../lib/http';
import {
    annotationColors,
    defaultReaderSettings,
    formatPercentage,
    loadReaderSettings,
    readerFonts,
    readerThemeOrder,
    readerThemes,
    saveReaderSettings,
    type ReaderFont,
    type ReaderSettings,
    type ReaderTheme,
} from '../../lib/reader';
import type { Annotation, Bookmark, Course, ReadingProgress } from '../../types';

type SidebarTab = 'toc' | 'search' | 'bookmarks' | 'notes';
type SearchResult = { cfi: string; excerpt: string };
type FlatTocItem = { href: string; label: string; depth: number };
type SelectionState = { cfiRange: string; text: string };
type EditorState = {
    annotation: Annotation | null;
    cfiRange: string;
    selectedText: string;
    note: string;
    color: Annotation['color'];
    isNew: boolean;
};
type Notice = { kind: 'success' | 'error'; text: string };
type SearchableSection = {
    load: (request?: unknown) => unknown;
    search?: (query: string) => SearchResult[];
    find?: (query: string) => SearchResult[];
    unload: () => void;
};

type Props = {
    course: Course;
    progress: ReadingProgress | null;
    bookmarks: Bookmark[];
    annotations: Annotation[];
    canManage: boolean;
};

function normalizeHref(href: string): string {
    const withoutAnchor = href.split('#')[0] ?? '';
    let decoded = withoutAnchor;
    try {
        decoded = decodeURIComponent(withoutAnchor);
    } catch {
        // keep raw value
    }

    return decoded.replace(/^(\.\/)+/, '').replace(/^\/+/, '');
}

function flattenToc(items: NavItem[], depth = 0, out: FlatTocItem[] = []): FlatTocItem[] {
    for (const item of items) {
        out.push({ href: item.href, label: item.label?.trim() || '未命名章节', depth });
        if (item.subitems && item.subitems.length > 0) {
            flattenToc(item.subitems, depth + 1, out);
        }
    }

    return out;
}

function chapterForHref(toc: NavItem[], href: string | undefined): string {
    if (!href) {
        return '';
    }
    const target = normalizeHref(href);
    let label = '';
    let bestLength = -1;
    for (const item of flattenToc(toc)) {
        const candidate = normalizeHref(item.href);
        if (!candidate) {
            continue;
        }
        const matches = target === candidate || target.endsWith('/' + candidate) || candidate.endsWith('/' + target);
        if (matches && candidate.length > bestLength) {
            bestLength = candidate.length;
            label = item.label;
        }
    }

    return label;
}

function roundPercentage(value: number): number {
    if (!Number.isFinite(value)) {
        return 0;
    }

    return Math.round(Math.min(100, Math.max(0, value)) * 100) / 100;
}

function computePercentage(book: Book, cfi: string, fallback?: number): number {
    try {
        if (book.locations && book.locations.length() > 0) {
            const value = book.locations.percentageFromCfi(cfi);
            if (Number.isFinite(value)) {
                return roundPercentage(value * 100);
            }
        }
    } catch {
        // fall back to the location hint
    }
    if (typeof fallback === 'number') {
        return roundPercentage(fallback * 100);
    }

    return 0;
}

function applyReaderTheme(rendition: Rendition, settings: ReaderSettings) {
    const palette = readerThemes[settings.theme];
    const font = readerFonts[settings.font].stack;
    const rules: Record<string, Record<string, string>> = {
        html: { background: palette.pageBg },
        body: {
            background: palette.pageBg,
            color: palette.pageColor,
            'font-family': `${font} !important`,
            'line-height': `${settings.lineHeight} !important`,
            padding: '0 !important',
            margin: '0 !important',
        },
        a: { color: palette.link },
        '::selection': { background: 'rgba(99, 102, 241, 0.25)' },
    };
    rendition.themes.register('hub', rules);
    rendition.themes.select('hub');
    rendition.themes.fontSize(`${settings.fontSize}px`);
    rendition.themes.override('line-height', String(settings.lineHeight));
    rendition.themes.override('font-family', font);
    rendition.themes.override('color', palette.pageColor);
    rendition.themes.override('background', palette.pageBg);
}

function contentsList(rendition: Rendition | null): Contents[] {
    if (!rendition) {
        return [];
    }
    try {
        const contents = rendition.getContents() as unknown;
        if (Array.isArray(contents)) {
            return contents.filter(Boolean) as Contents[];
        }

        return contents ? [contents as Contents] : [];
    } catch {
        return [];
    }
}

function highlightExcerpt(excerpt: string, query: string) {
    const term = query.trim();
    if (!term) {
        return excerpt;
    }
    const lowerText = excerpt.toLowerCase();
    const lowerTerm = term.toLowerCase();
    const parts: Array<string | { match: string }> = [];
    let cursor = 0;
    while (cursor < excerpt.length) {
        const index = lowerText.indexOf(lowerTerm, cursor);
        if (index === -1) {
            parts.push(excerpt.slice(cursor));
            break;
        }
        if (index > cursor) {
            parts.push(excerpt.slice(cursor, index));
        }
        parts.push({ match: excerpt.slice(index, index + term.length) });
        cursor = index + term.length;
    }

    return parts.map((part, index) =>
        typeof part === 'string' ? (
            <span key={index}>{part}</span>
        ) : (
            <mark key={index} className="rounded bg-amber-200 px-0.5 text-slate-900">
                {part.match}
            </mark>
        ),
    );
}

function TocTree({
    items,
    depth,
    palette,
    activeHref,
    onSelect,
}: {
    items: NavItem[];
    depth: number;
    palette: (typeof readerThemes)[ReaderTheme];
    activeHref: string;
    onSelect: (href: string) => void;
}) {
    return (
        <ul className="space-y-0.5">
            {items.map((item, index) => {
                const active = activeHref !== '' && normalizeHref(item.href) === activeHref;

                return (
                    <li key={`${item.href}-${index}`}>
                        <button
                            type="button"
                            onClick={() => onSelect(item.href)}
                            className="w-full rounded-lg px-3 py-2 text-left text-sm leading-snug transition-colors"
                            style={{
                                paddingLeft: `${12 + depth * 16}px`,
                                backgroundColor: active ? `${palette.accent}1a` : 'transparent',
                                color: active ? palette.accent : palette.text,
                                fontWeight: active ? 600 : 400,
                            }}
                        >
                            {item.label?.trim() || '未命名章节'}
                        </button>
                        {item.subitems && item.subitems.length > 0 && (
                            <TocTree
                                items={item.subitems}
                                depth={depth + 1}
                                palette={palette}
                                activeHref={activeHref}
                                onSelect={onSelect}
                            />
                        )}
                    </li>
                );
            })}
        </ul>
    );
}

export default function Read({
    course,
    progress: initialProgress,
    bookmarks: initialBookmarks,
    annotations: initialAnnotations,
}: Props) {
    const [settings, setSettings] = useState<ReaderSettings>(() => loadReaderSettings());
    const palette = readerThemes[settings.theme];
    const epubUrl = `/media/courses/${course.id}/epub`;

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [toc, setToc] = useState<NavItem[]>([]);
    const [currentCfi, setCurrentCfi] = useState(initialProgress?.cfi ?? '');
    const [currentHref, setCurrentHref] = useState('');
    const [percentage, setPercentage] = useState(roundPercentage(initialProgress?.percentage ?? 0));
    const [chapterTitle, setChapterTitle] = useState(initialProgress?.chapter_title ?? '');
    const [sidebarTab, setSidebarTab] = useState<SidebarTab | null>(null);
    const [settingsOpen, setSettingsOpen] = useState(false);
    const [bookmarks, setBookmarks] = useState<Bookmark[]>(initialBookmarks);
    const [annotations, setAnnotations] = useState<Annotation[]>(initialAnnotations);
    const [selection, setSelection] = useState<SelectionState | null>(null);
    const [editor, setEditor] = useState<EditorState | null>(null);
    const [searchQuery, setSearchQuery] = useState('');
    const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
    const [searching, setSearching] = useState(false);
    const [searched, setSearched] = useState(false);
    const [isFullscreen, setIsFullscreen] = useState(false);
    const [bookmarkBusy, setBookmarkBusy] = useState(false);
    const [annotationBusy, setAnnotationBusy] = useState(false);
    const [notice, setNotice] = useState<Notice | null>(null);

    const viewerRef = useRef<HTMLDivElement>(null);
    const bookRef = useRef<Book | null>(null);
    const renditionRef = useRef<Rendition | null>(null);
    const settingsRef = useRef(settings);
    const tocRef = useRef<NavItem[]>([]);
    const annotationsRef = useRef(annotations);
    const currentCfiRef = useRef(currentCfi);
    const currentHrefRef = useRef('');
    const percentageRef = useRef(percentage);
    const chapterTitleRef = useRef(chapterTitle);
    const initialProgressRef = useRef(initialProgress);
    const queueProgressRef = useRef<(cfi: string, pct: number, chapter: string) => void>(() => {});
    const highlightAnnotationRef = useRef<(annotation: Annotation) => void>(() => {});
    const saveTimerRef = useRef<number | null>(null);
    const latestProgressRef = useRef<{ cfi: string; percentage: number; chapter_title: string } | null>(null);
    const searchTokenRef = useRef(0);
    const noticeTimerRef = useRef<number | null>(null);

    useEffect(() => {
        annotationsRef.current = annotations;
    }, [annotations]);

    const showNotice = useCallback((kind: Notice['kind'], text: string) => {
        setNotice({ kind, text });
        if (noticeTimerRef.current) {
            window.clearTimeout(noticeTimerRef.current);
        }
        noticeTimerRef.current = window.setTimeout(() => setNotice(null), 2800);
    }, []);

    const commitProgress = useCallback(
        (keepalive = false) => {
            const payload = latestProgressRef.current;
            if (!payload || !payload.cfi) {
                return;
            }
            void jsonRequest('PUT', `/reader/courses/${course.id}/progress`, payload, { keepalive }).catch(() => {});
        },
        [course.id],
    );

    const queueProgress = useCallback(
        (cfi: string, pct: number, chapter: string) => {
            if (!cfi) {
                return;
            }
            latestProgressRef.current = {
                cfi,
                percentage: roundPercentage(pct),
                chapter_title: chapter,
            };
            if (saveTimerRef.current) {
                window.clearTimeout(saveTimerRef.current);
            }
            saveTimerRef.current = window.setTimeout(() => {
                saveTimerRef.current = null;
                commitProgress();
            }, 1000);
        },
        [commitProgress],
    );
    queueProgressRef.current = queueProgress;

    useEffect(() => {
        return () => {
            if (saveTimerRef.current) {
                window.clearTimeout(saveTimerRef.current);
                saveTimerRef.current = null;
            }
            commitProgress(true);
            if (noticeTimerRef.current) {
                window.clearTimeout(noticeTimerRef.current);
            }
        };
    }, [commitProgress]);

    const clearSelection = useCallback(() => {
        for (const contents of contentsList(renditionRef.current)) {
            try {
                contents.window.getSelection()?.removeAllRanges();
            } catch {
                // ignore cross-frame selection errors
            }
        }
        setSelection(null);
    }, []);

    const openAnnotation = useCallback((annotation: Annotation) => {
        setEditor({
            annotation,
            cfiRange: annotation.cfi_range,
            selectedText: annotation.selected_text,
            note: annotation.note,
            color: annotation.color,
            isNew: false,
        });
        setSelection(null);
    }, []);

    const highlightAnnotation = useCallback(
        (annotation: Annotation) => {
            const rendition = renditionRef.current;
            if (!rendition) {
                return;
            }
            const fill = annotationColors[annotation.color]?.fill ?? annotationColors.yellow.fill;
            try {
                rendition.annotations.remove(annotation.cfi_range, 'highlight');
            } catch {
                // annotation was not attached yet
            }
            try {
                rendition.annotations.highlight(
                    annotation.cfi_range,
                    { id: annotation.id },
                    () => {
                        const latest = annotationsRef.current.find((item) => item.id === annotation.id);
                        if (latest) {
                            openAnnotation(latest);
                        }
                    },
                    'hub-annotation',
                    { fill, 'fill-opacity': '0.38', 'mix-blend-mode': 'multiply' },
                );
            } catch (reason) {
                console.warn('Failed to attach annotation highlight', reason);
            }
        },
        [openAnnotation],
    );
    highlightAnnotationRef.current = highlightAnnotation;

    const updateSettings = useCallback((patch: Partial<ReaderSettings>) => {
        setSettings((previous) => {
            const next = { ...previous, ...patch };
            settingsRef.current = next;
            saveReaderSettings(next);
            if (renditionRef.current) {
                applyReaderTheme(renditionRef.current, next);
            }

            return next;
        });
    }, []);

    // Load the EPUB and wire up the rendition.
    useEffect(() => {
        let cancelled = false;
        let book: Book | null = null;
        let rendition: Rendition | null = null;
        let resizeObserver: ResizeObserver | null = null;
        let resizeFrame = 0;

        setLoading(true);
        setError(null);
        setSelection(null);
        setSidebarTab(null);

        const start = async () => {
            try {
                book = ePub(epubUrl, { openAs: 'epub' });
                bookRef.current = book;
                if (viewerRef.current) {
                    rendition = book.renderTo(viewerRef.current, {
                        width: '100%',
                        height: '100%',
                        flow: 'paginated',
                        spread: 'auto',
                        allowScriptedContent: false,
                    });
                } else {
                    throw new Error('reader container missing');
                }
                renditionRef.current = rendition;
                applyReaderTheme(rendition, settingsRef.current);

                rendition.on(
                    'relocated',
                    (location: { start?: { cfi?: string; href?: string; percentage?: number } }) => {
                        if (cancelled) {
                            return;
                        }
                        const cfi = location.start?.cfi ?? '';
                        if (!cfi) {
                            return;
                        }
                        const href = location.start?.href ?? '';
                        const pct = computePercentage(book as Book, cfi, location.start?.percentage);
                        const chapter = chapterForHref(tocRef.current, href);
                        currentCfiRef.current = cfi;
                        currentHrefRef.current = normalizeHref(href);
                        percentageRef.current = pct;
                        chapterTitleRef.current = chapter;
                        setCurrentCfi(cfi);
                        setCurrentHref(normalizeHref(href));
                        setPercentage(pct);
                        setChapterTitle(chapter);
                        setSelection(null);
                        queueProgressRef.current(cfi, pct, chapter);
                    },
                );

                rendition.on('selected', (cfiRange: string, contents: Contents) => {
                    if (cancelled) {
                        return;
                    }
                    const text = contents?.window?.getSelection?.()?.toString().trim() ?? '';
                    if (cfiRange && text) {
                        setSelection({ cfiRange, text: text.slice(0, 5000) });
                    }
                });

                rendition.on('rendered', () => {
                    if (!cancelled) {
                        setSelection(null);
                    }
                });

                // Preload navigation so chapter titles are available.
                const navigation = await book.loaded.navigation;
                if (cancelled) {
                    return;
                }
                tocRef.current = navigation.toc ?? [];
                setToc(tocRef.current);

                // Attach previously saved highlights before the first display.
                for (const annotation of annotationsRef.current) {
                    highlightAnnotationRef.current(annotation);
                }

                // Locations power accurate percentage progress; calculate in the background.
                void book.locations
                    .generate(1600)
                    .then(() => {
                        if (cancelled || !book) {
                            return;
                        }
                        const cfi = currentCfiRef.current;
                        if (!cfi) {
                            return;
                        }
                        const pct = computePercentage(book, cfi, undefined);
                        percentageRef.current = pct;
                        setPercentage(pct);
                        queueProgressRef.current(cfi, pct, chapterTitleRef.current);
                    })
                    .catch(() => {});

                if (viewerRef.current) {
                    resizeObserver = new ResizeObserver((entries) => {
                        const box = entries[0]?.contentRect;
                        if (!box || !rendition || cancelled) {
                            return;
                        }
                        window.cancelAnimationFrame(resizeFrame);
                        resizeFrame = window.requestAnimationFrame(() => {
                            try {
                                rendition?.resize(
                                    Math.max(1, Math.floor(box.width)),
                                    Math.max(1, Math.floor(box.height)),
                                );
                            } catch {
                                // ignore transient resize errors while unloading
                            }
                        });
                    });
                    resizeObserver.observe(viewerRef.current);
                }

                const target = initialProgressRef.current?.cfi || undefined;
                try {
                    await rendition.display(target);
                } catch {
                    if (!cancelled) {
                        await rendition.display();
                    }
                }
                if (!cancelled) {
                    setLoading(false);
                }
            } catch (reason) {
                if (cancelled) {
                    return;
                }
                console.error('Failed to open EPUB', reason);
                setError('EPUB 加载失败，请检查文件是否有效或稍后重试。');
                setLoading(false);
            }
        };

        void start();

        return () => {
            cancelled = true;
            window.cancelAnimationFrame(resizeFrame);
            resizeObserver?.disconnect();
            try {
                rendition?.destroy();
            } catch {
                // ignore cleanup errors
            }
            try {
                book?.destroy();
            } catch {
                // ignore cleanup errors
            }
            renditionRef.current = null;
            bookRef.current = null;
        };
    }, [epubUrl, reloadKey]);

    const goTo = useCallback((target: string) => {
        setSelection(null);
        void renditionRef.current?.display(target).catch(() => {});
        if (window.innerWidth < 1024) {
            setSidebarTab(null);
        }
    }, []);

    const prevPage = useCallback(() => {
        setSelection(null);
        void renditionRef.current?.prev().catch(() => {});
    }, []);

    const nextPage = useCallback(() => {
        setSelection(null);
        void renditionRef.current?.next().catch(() => {});
    }, []);

    const runSearch = useCallback(
        async (query: string) => {
            const term = query.trim();
            if (!term) {
                searchTokenRef.current += 1;
                setSearchResults([]);
                setSearched(false);
                setSearching(false);

                return;
            }
            const book = bookRef.current;
            if (!book) {
                return;
            }
            const token = ++searchTokenRef.current;
            setSearching(true);
            setSearched(true);
            setSearchResults([]);
            const results: SearchResult[] = [];
            const limit = 100;
            try {
                const spine = book.spine as unknown as { spineItems?: SearchableSection[] };
                const sections = spine.spineItems ?? [];
                for (const section of sections) {
                    if (token !== searchTokenRef.current) {
                        break;
                    }
                    try {
                        await (section.load as (request?: unknown) => Promise<unknown>)(book.load.bind(book));
                        const matcher = section.search ?? section.find;
                        const found = matcher ? matcher.call(section, term) : [];
                        if (Array.isArray(found)) {
                            for (const match of found) {
                                if (match && match.cfi) {
                                    results.push({ cfi: match.cfi, excerpt: match.excerpt ?? '' });
                                    if (results.length >= limit) {
                                        break;
                                    }
                                }
                            }
                        }
                    } catch (reason) {
                        console.warn('Search failed in one section', reason);
                    } finally {
                        try {
                            section.unload();
                        } catch {
                            // ignore unload errors
                        }
                    }
                    if (results.length >= limit) {
                        break;
                    }
                }
                if (token === searchTokenRef.current) {
                    setSearchResults(results);
                    setSearching(false);
                    if (results.length === 0) {
                        showNotice('success', '未找到匹配内容');
                    }
                }
            } catch (reason) {
                console.warn('Search failed', reason);
                if (token === searchTokenRef.current) {
                    setSearching(false);
                    showNotice('error', '搜索失败，请重试');
                }
            }
        },
        [showNotice],
    );

    const createAnnotation = useCallback(
        async (cfiRange: string, selectedText: string, note: string, color: Annotation['color']) => {
            setAnnotationBusy(true);
            try {
                const created = await jsonRequest<Annotation>('POST', `/reader/courses/${course.id}/annotations`, {
                    cfi_range: cfiRange,
                    selected_text: selectedText,
                    note,
                    color,
                });
                setAnnotations((previous) => [...previous, created]);
                annotationsRef.current = [...annotationsRef.current, created];
                highlightAnnotationRef.current(created);
                clearSelection();
                setEditor(null);
                showNotice('success', note ? '笔记已保存' : '已添加划线');
            } catch (reason) {
                showNotice('error', reason instanceof Error ? reason.message : '保存失败，请重试');
            } finally {
                setAnnotationBusy(false);
            }
        },
        [clearSelection, course.id, showNotice],
    );

    const saveEditor = useCallback(async () => {
        if (!editor) {
            return;
        }
        if (editor.isNew) {
            await createAnnotation(editor.cfiRange, editor.selectedText, editor.note, editor.color);

            return;
        }
        if (!editor.annotation) {
            return;
        }
        setAnnotationBusy(true);
        try {
            const updated = await jsonRequest<Annotation>('PUT', `/reader/annotations/${editor.annotation.id}`, {
                note: editor.note,
                color: editor.color,
            });
            setAnnotations((previous) => previous.map((item) => (item.id === updated.id ? updated : item)));
            annotationsRef.current = annotationsRef.current.map((item) => (item.id === updated.id ? updated : item));
            highlightAnnotationRef.current(updated);
            setEditor(null);
            showNotice('success', '笔记已保存');
        } catch (reason) {
            showNotice('error', reason instanceof Error ? reason.message : '保存失败，请重试');
        } finally {
            setAnnotationBusy(false);
        }
    }, [createAnnotation, editor, showNotice]);

    const deleteAnnotation = useCallback(
        async (annotation: Annotation) => {
            setAnnotationBusy(true);
            try {
                await jsonRequest('DELETE', `/reader/annotations/${annotation.id}`);
                try {
                    renditionRef.current?.annotations.remove(annotation.cfi_range, 'highlight');
                } catch {
                    // ignore detach errors
                }
                setAnnotations((previous) => previous.filter((item) => item.id !== annotation.id));
                annotationsRef.current = annotationsRef.current.filter((item) => item.id !== annotation.id);
                setEditor(null);
                showNotice('success', '已删除划线/笔记');
            } catch (reason) {
                showNotice('error', reason instanceof Error ? reason.message : '删除失败，请重试');
            } finally {
                setAnnotationBusy(false);
            }
        },
        [showNotice],
    );

    const toggleBookmark = useCallback(async () => {
        if (!currentCfi) {
            return;
        }
        setBookmarkBusy(true);
        const existing = bookmarks.find((item) => item.cfi === currentCfi);
        try {
            if (existing) {
                await jsonRequest('DELETE', `/reader/bookmarks/${existing.id}`);
                setBookmarks((previous) => previous.filter((item) => item.id !== existing.id));
                showNotice('success', '已移除当前页书签');
            } else {
                const created = await jsonRequest<Bookmark>('POST', `/reader/courses/${course.id}/bookmarks`, {
                    cfi: currentCfi,
                    percentage,
                    chapter_title: chapterTitle,
                });
                setBookmarks((previous) => [created, ...previous]);
                showNotice('success', '已添加当前页书签');
            }
        } catch (reason) {
            showNotice('error', reason instanceof Error ? reason.message : '书签操作失败');
        } finally {
            setBookmarkBusy(false);
        }
    }, [bookmarks, chapterTitle, course.id, currentCfi, percentage, showNotice]);

    const removeBookmark = useCallback(
        async (bookmark: Bookmark) => {
            setBookmarkBusy(true);
            try {
                await jsonRequest('DELETE', `/reader/bookmarks/${bookmark.id}`);
                setBookmarks((previous) => previous.filter((item) => item.id !== bookmark.id));
                showNotice('success', '书签已删除');
            } catch (reason) {
                showNotice('error', reason instanceof Error ? reason.message : '删除书签失败');
            } finally {
                setBookmarkBusy(false);
            }
        },
        [showNotice],
    );

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            const target = event.target as HTMLElement | null;
            if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) {
                return;
            }
            if (event.key === 'Escape') {
                if (editor) {
                    setEditor(null);
                } else if (settingsOpen) {
                    setSettingsOpen(false);
                } else if (selection) {
                    clearSelection();
                } else if (sidebarTab) {
                    setSidebarTab(null);
                }

                return;
            }
            if (editor || settingsOpen) {
                return;
            }
            if (event.key === 'ArrowLeft') {
                event.preventDefault();
                prevPage();
            } else if (event.key === 'ArrowRight') {
                event.preventDefault();
                nextPage();
            }
        }
        window.addEventListener('keydown', onKeyDown);

        return () => window.removeEventListener('keydown', onKeyDown);
    }, [clearSelection, editor, nextPage, prevPage, selection, settingsOpen, sidebarTab]);

    useEffect(() => {
        function onFullscreenChange() {
            setIsFullscreen(Boolean(document.fullscreenElement));
        }
        document.addEventListener('fullscreenchange', onFullscreenChange);

        return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
    }, []);

    function toggleFullscreen() {
        if (document.fullscreenElement) {
            void document.exitFullscreen().catch(() => {});
        } else {
            void document.documentElement.requestFullscreen().catch(() => {});
        }
    }

    const isBookmarked = useMemo(() => bookmarks.some((item) => item.cfi === currentCfi), [bookmarks, currentCfi]);

    const toolbarButton =
        'inline-flex h-9 w-9 items-center justify-center rounded-lg transition-colors disabled:cursor-not-allowed disabled:opacity-40';

    const tabButton = (tab: SidebarTab, label: string, icon: React.ReactNode) => {
        const active = sidebarTab === tab;

        return (
            <button
                key={tab}
                type="button"
                onClick={() => setSidebarTab(active ? null : tab)}
                className="inline-flex h-9 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium transition-colors"
                style={{
                    backgroundColor: active ? `${palette.accent}1f` : 'transparent',
                    color: active ? palette.accent : palette.muted,
                }}
                title={label}
            >
                {icon}
                <span className="hidden sm:inline">{label}</span>
            </button>
        );
    };

    return (
        <div
            className="flex h-dvh flex-col overflow-hidden"
            style={{ backgroundColor: palette.outerBg, color: palette.text }}
        >
            <Head title={`${course.title} · 阅读`} />

            <header
                className="flex h-14 shrink-0 items-center gap-2 border-b px-3 sm:px-4"
                style={{ backgroundColor: palette.surface, borderColor: palette.border }}
            >
                <Link
                    href={`/courses/${course.id}`}
                    className={`${toolbarButton} shrink-0`}
                    style={{ color: palette.muted }}
                    title="返回课程详情"
                    aria-label="返回课程详情"
                >
                    <ArrowLeftIcon className="h-5 w-5" />
                </Link>
                <div className="min-w-0 flex-1">
                    <div className="truncate text-sm font-semibold">{course.title}</div>
                    <div className="truncate text-[11px]" style={{ color: palette.muted }}>
                        {chapterTitle || course.author || 'EPUB 阅读'}
                    </div>
                </div>

                <div className="flex items-center gap-0.5">
                    {tabButton('toc', '目录', <ListIcon className="h-4 w-4" />)}
                    {tabButton('search', '搜索', <SearchIcon className="h-4 w-4" />)}
                    {tabButton('bookmarks', '书签', <BookmarkIcon className="h-4 w-4" />)}
                    {tabButton('notes', '笔记', <NoteIcon className="h-4 w-4" />)}
                    <button
                        type="button"
                        onClick={() => {
                            setSettingsOpen((open) => !open);
                            setSelection(null);
                        }}
                        className={toolbarButton}
                        style={{ color: settingsOpen ? palette.accent : palette.muted }}
                        title="阅读设置"
                        aria-label="阅读设置"
                    >
                        <SettingsIcon className="h-4.5 w-4.5" />
                    </button>
                    <button
                        type="button"
                        onClick={toggleFullscreen}
                        className={`${toolbarButton} hidden sm:inline-flex`}
                        style={{ color: palette.muted }}
                        title={isFullscreen ? '退出全屏' : '全屏阅读'}
                        aria-label={isFullscreen ? '退出全屏' : '全屏阅读'}
                    >
                        {isFullscreen ? (
                            <MinimizeIcon className="h-4.5 w-4.5" />
                        ) : (
                            <MaximizeIcon className="h-4.5 w-4.5" />
                        )}
                    </button>
                </div>
            </header>

            {notice && (
                <div className="pointer-events-none absolute inset-x-0 top-16 z-40 flex justify-center px-4">
                    <div
                        className="rounded-xl px-4 py-2 text-sm shadow-lg"
                        style={{
                            backgroundColor: notice.kind === 'error' ? '#e11d48' : palette.surface,
                            color: notice.kind === 'error' ? '#ffffff' : palette.text,
                            border: `1px solid ${notice.kind === 'error' ? '#e11d48' : palette.border}`,
                        }}
                    >
                        {notice.text}
                    </div>
                </div>
            )}

            <div className="relative flex min-h-0 flex-1">
                <main className="relative flex min-w-0 flex-1 flex-col">
                    <div className="relative min-h-0 flex-1">
                        <div ref={viewerRef} className="h-full w-full" style={{ backgroundColor: palette.pageBg }} />

                        {loading && !error && (
                            <div
                                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 text-sm"
                                style={{ backgroundColor: palette.pageBg, color: palette.muted }}
                            >
                                <span className="h-7 w-7 animate-spin rounded-full border-2 border-current border-t-transparent" />
                                正在打开 EPUB…
                            </div>
                        )}

                        {error && (
                            <div
                                className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-4 px-6 text-center"
                                style={{ backgroundColor: palette.pageBg, color: palette.text }}
                            >
                                <BookIcon className="h-10 w-10 opacity-40" />
                                <p className="text-sm" style={{ color: palette.muted }}>
                                    {error}
                                </p>
                                <div className="flex gap-3">
                                    <button
                                        type="button"
                                        onClick={() => setReloadKey((key) => key + 1)}
                                        className="rounded-lg px-4 py-2 text-sm font-medium text-white"
                                        style={{ backgroundColor: palette.accent }}
                                    >
                                        重新加载
                                    </button>
                                    <Link
                                        href={`/courses/${course.id}`}
                                        className="rounded-lg border px-4 py-2 text-sm"
                                        style={{ borderColor: palette.border, color: palette.text }}
                                    >
                                        返回课程
                                    </Link>
                                </div>
                            </div>
                        )}

                        {!loading && !error && (
                            <>
                                <button
                                    type="button"
                                    onClick={prevPage}
                                    className="absolute top-1/2 left-2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full shadow-md transition-transform hover:scale-105 sm:flex"
                                    style={{
                                        backgroundColor: `${palette.surface}e6`,
                                        color: palette.text,
                                        border: `1px solid ${palette.border}`,
                                    }}
                                    title="上一页（←）"
                                    aria-label="上一页"
                                >
                                    <ArrowLeftIcon className="h-5 w-5" />
                                </button>
                                <button
                                    type="button"
                                    onClick={nextPage}
                                    className="absolute top-1/2 right-2 z-10 hidden h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full shadow-md transition-transform hover:scale-105 sm:flex"
                                    style={{
                                        backgroundColor: `${palette.surface}e6`,
                                        color: palette.text,
                                        border: `1px solid ${palette.border}`,
                                    }}
                                    title="下一页（→）"
                                    aria-label="下一页"
                                >
                                    <ArrowRightIcon className="h-5 w-5" />
                                </button>
                            </>
                        )}

                        {selection && !editor && (
                            <div
                                className="absolute bottom-5 left-1/2 z-30 flex max-w-[92%] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-2xl px-3 py-2 shadow-xl"
                                style={{
                                    backgroundColor: palette.surface,
                                    border: `1px solid ${palette.border}`,
                                    color: palette.text,
                                }}
                            >
                                <span className="px-1 text-xs" style={{ color: palette.muted }}>
                                    划线
                                </span>
                                {(Object.keys(annotationColors) as Annotation['color'][]).map((color) => (
                                    <button
                                        key={color}
                                        type="button"
                                        disabled={annotationBusy}
                                        onClick={() =>
                                            void createAnnotation(selection.cfiRange, selection.text, '', color)
                                        }
                                        className="h-6 w-6 rounded-full border-2 border-white shadow"
                                        style={{ backgroundColor: annotationColors[color].swatch }}
                                        title={annotationColors[color].label}
                                        aria-label={`${annotationColors[color].label}划线`}
                                    />
                                ))}
                                <span className="mx-1 h-5 w-px" style={{ backgroundColor: palette.border }} />
                                <button
                                    type="button"
                                    disabled={annotationBusy}
                                    onClick={() => {
                                        setEditor({
                                            annotation: null,
                                            cfiRange: selection.cfiRange,
                                            selectedText: selection.text,
                                            note: '',
                                            color: 'yellow',
                                            isNew: true,
                                        });
                                        setSelection(null);
                                    }}
                                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium"
                                    style={{ backgroundColor: `${palette.accent}1a`, color: palette.accent }}
                                >
                                    <NoteIcon className="h-3.5 w-3.5" />
                                    写笔记
                                </button>
                                <button
                                    type="button"
                                    onClick={clearSelection}
                                    className="rounded-lg p-1.5"
                                    style={{ color: palette.muted }}
                                    title="取消"
                                    aria-label="取消选择"
                                >
                                    <CloseIcon className="h-4 w-4" />
                                </button>
                            </div>
                        )}
                    </div>

                    <footer
                        className="flex h-12 shrink-0 items-center gap-3 border-t px-3 text-xs sm:px-4"
                        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                    >
                        <button
                            type="button"
                            onClick={prevPage}
                            disabled={loading || Boolean(error)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40"
                            style={{ color: palette.muted }}
                            title="上一页"
                            aria-label="上一页"
                        >
                            <ArrowLeftIcon className="h-4 w-4" />
                        </button>
                        <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-3" style={{ color: palette.muted }}>
                                <span className="truncate">{chapterTitle || '正在加载章节'}</span>
                                <span className="shrink-0 tabular-nums">{formatPercentage(percentage)}</span>
                            </div>
                            <div
                                className="mt-1.5 h-1.5 overflow-hidden rounded-full"
                                style={{ backgroundColor: palette.border }}
                            >
                                <div
                                    className="h-full rounded-full transition-[width] duration-300"
                                    style={{
                                        width: `${Math.min(100, Math.max(0, percentage))}%`,
                                        backgroundColor: palette.accent,
                                    }}
                                />
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={nextPage}
                            disabled={loading || Boolean(error)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors disabled:opacity-40"
                            style={{ color: palette.muted }}
                            title="下一页"
                            aria-label="下一页"
                        >
                            <ArrowRightIcon className="h-4 w-4" />
                        </button>
                    </footer>

                    {settingsOpen && (
                        <>
                            <button
                                type="button"
                                className="fixed inset-0 z-30 cursor-default"
                                aria-label="关闭阅读设置"
                                onClick={() => setSettingsOpen(false)}
                            />
                            <div
                                className="absolute top-3 right-3 z-40 w-72 max-w-[calc(100%-24px)] rounded-2xl p-4 shadow-2xl"
                                style={{
                                    backgroundColor: palette.surface,
                                    border: `1px solid ${palette.border}`,
                                    color: palette.text,
                                }}
                            >
                                <div className="mb-3 flex items-center justify-between">
                                    <span className="text-sm font-semibold">阅读设置</span>
                                    <button
                                        type="button"
                                        onClick={() => updateSettings(defaultReaderSettings)}
                                        className="text-xs underline-offset-2 hover:underline"
                                        style={{ color: palette.muted }}
                                    >
                                        恢复默认
                                    </button>
                                </div>

                                <div className="space-y-4">
                                    <div>
                                        <div className="mb-1.5 text-xs" style={{ color: palette.muted }}>
                                            主题
                                        </div>
                                        <div className="grid grid-cols-3 gap-2">
                                            {readerThemeOrder.map((theme: ReaderTheme) => {
                                                const active = settings.theme === theme;

                                                return (
                                                    <button
                                                        key={theme}
                                                        type="button"
                                                        onClick={() => updateSettings({ theme })}
                                                        className="rounded-xl border px-2 py-2 text-xs font-medium transition-all"
                                                        style={{
                                                            backgroundColor: readerThemes[theme].pageBg,
                                                            color: readerThemes[theme].pageColor,
                                                            borderColor: active ? palette.accent : palette.border,
                                                            boxShadow: active
                                                                ? `0 0 0 2px ${palette.accent}33`
                                                                : undefined,
                                                        }}
                                                    >
                                                        {readerThemes[theme].label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-1.5 flex items-center justify-between text-xs">
                                            <span style={{ color: palette.muted }}>字号</span>
                                            <span>{settings.fontSize}px</span>
                                        </div>
                                        <div className="flex items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateSettings({ fontSize: Math.max(14, settings.fontSize - 1) })
                                                }
                                                className="h-8 flex-1 rounded-lg border text-sm"
                                                style={{ borderColor: palette.border }}
                                            >
                                                A−
                                            </button>
                                            <div className="flex-1">
                                                <input
                                                    type="range"
                                                    min={14}
                                                    max={32}
                                                    step={1}
                                                    value={settings.fontSize}
                                                    onChange={(event) =>
                                                        updateSettings({ fontSize: Number(event.target.value) })
                                                    }
                                                    className="w-full accent-indigo-600"
                                                    aria-label="字号"
                                                />
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() =>
                                                    updateSettings({ fontSize: Math.min(32, settings.fontSize + 1) })
                                                }
                                                className="h-8 flex-1 rounded-lg border text-sm"
                                                style={{ borderColor: palette.border }}
                                            >
                                                A+
                                            </button>
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-1.5 text-xs" style={{ color: palette.muted }}>
                                            行距
                                        </div>
                                        <div className="grid grid-cols-4 gap-2">
                                            {[1.5, 1.8, 2.1, 2.4].map((lineHeight) => {
                                                const active = Math.abs(settings.lineHeight - lineHeight) < 0.01;

                                                return (
                                                    <button
                                                        key={lineHeight}
                                                        type="button"
                                                        onClick={() => updateSettings({ lineHeight })}
                                                        className="rounded-lg border py-1.5 text-xs"
                                                        style={{
                                                            borderColor: active ? palette.accent : palette.border,
                                                            color: active ? palette.accent : palette.text,
                                                            backgroundColor: active
                                                                ? `${palette.accent}14`
                                                                : 'transparent',
                                                        }}
                                                    >
                                                        {lineHeight}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>

                                    <div>
                                        <div className="mb-1.5 text-xs" style={{ color: palette.muted }}>
                                            字体
                                        </div>
                                        <div className="grid grid-cols-2 gap-2">
                                            {(Object.keys(readerFonts) as ReaderFont[]).map((font) => {
                                                const active = settings.font === font;

                                                return (
                                                    <button
                                                        key={font}
                                                        type="button"
                                                        onClick={() => updateSettings({ font })}
                                                        className="rounded-lg border py-1.5 text-xs"
                                                        style={{
                                                            borderColor: active ? palette.accent : palette.border,
                                                            color: active ? palette.accent : palette.text,
                                                            backgroundColor: active
                                                                ? `${palette.accent}14`
                                                                : 'transparent',
                                                            fontFamily: readerFonts[font].stack,
                                                        }}
                                                    >
                                                        {readerFonts[font].label}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </>
                    )}
                </main>

                {sidebarTab && (
                    <aside
                        className="absolute inset-y-0 right-0 z-30 flex w-full max-w-sm flex-col border-l shadow-2xl lg:static lg:z-auto lg:shadow-none"
                        style={{ backgroundColor: palette.surface, borderColor: palette.border }}
                    >
                        <div
                            className="flex h-12 shrink-0 items-center gap-1 border-b px-2"
                            style={{ borderColor: palette.border }}
                        >
                            {(
                                [
                                    ['toc', '目录', <ListIcon key="toc" className="h-4 w-4" />],
                                    ['search', '搜索', <SearchIcon key="search" className="h-4 w-4" />],
                                    ['bookmarks', '书签', <BookmarkIcon key="bookmarks" className="h-4 w-4" />],
                                    ['notes', '笔记', <NoteIcon key="notes" className="h-4 w-4" />],
                                ] as Array<[SidebarTab, string, React.ReactNode]>
                            ).map(([tab, label, icon]) => {
                                const active = sidebarTab === tab;

                                return (
                                    <button
                                        key={tab}
                                        type="button"
                                        onClick={() => setSidebarTab(tab)}
                                        className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors"
                                        style={{
                                            backgroundColor: active ? `${palette.accent}1f` : 'transparent',
                                            color: active ? palette.accent : palette.muted,
                                        }}
                                    >
                                        {icon}
                                        {label}
                                    </button>
                                );
                            })}
                            <button
                                type="button"
                                onClick={() => setSidebarTab(null)}
                                className="ml-auto inline-flex h-8 w-8 items-center justify-center rounded-lg"
                                style={{ color: palette.muted }}
                                title="关闭侧栏"
                                aria-label="关闭侧栏"
                            >
                                <CloseIcon className="h-4 w-4" />
                            </button>
                        </div>

                        <div className="min-h-0 flex-1 overflow-y-auto p-3">
                            {sidebarTab === 'toc' && (
                                <div>
                                    {toc.length === 0 ? (
                                        <p className="px-2 py-6 text-center text-sm" style={{ color: palette.muted }}>
                                            本书暂无目录信息
                                        </p>
                                    ) : (
                                        <TocTree
                                            items={toc}
                                            depth={0}
                                            palette={palette}
                                            activeHref={currentHref}
                                            onSelect={goTo}
                                        />
                                    )}
                                </div>
                            )}

                            {sidebarTab === 'search' && (
                                <div className="space-y-3">
                                    <form
                                        onSubmit={(event) => {
                                            event.preventDefault();
                                            void runSearch(searchQuery);
                                        }}
                                        className="flex gap-2"
                                    >
                                        <div className="relative flex-1">
                                            <SearchIcon
                                                className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2"
                                                style={{ color: palette.muted }}
                                            />
                                            <input
                                                type="search"
                                                value={searchQuery}
                                                onChange={(event) => setSearchQuery(event.target.value)}
                                                placeholder="搜索书中内容"
                                                className="h-9 w-full rounded-lg border pr-3 pl-8 text-sm outline-none"
                                                style={{
                                                    backgroundColor: palette.outerBg,
                                                    borderColor: palette.border,
                                                    color: palette.text,
                                                }}
                                            />
                                        </div>
                                        <button
                                            type="submit"
                                            disabled={searching}
                                            className="h-9 shrink-0 rounded-lg px-3 text-sm font-medium text-white disabled:opacity-60"
                                            style={{ backgroundColor: palette.accent }}
                                        >
                                            {searching ? '搜索中' : '搜索'}
                                        </button>
                                    </form>

                                    {searching && (
                                        <p className="px-1 text-xs" style={{ color: palette.muted }}>
                                            正在全书搜索，较大书籍可能需要几秒钟…
                                        </p>
                                    )}
                                    {!searching && searched && searchResults.length > 0 && (
                                        <p className="px-1 text-xs" style={{ color: palette.muted }}>
                                            共找到 {searchResults.length} 处匹配
                                            {searchResults.length >= 100 ? '（仅显示前 100 条）' : ''}
                                        </p>
                                    )}
                                    {!searching && searched && searchResults.length === 0 && (
                                        <p className="px-1 py-4 text-center text-sm" style={{ color: palette.muted }}>
                                            未找到包含「{searchQuery.trim()}」的内容
                                        </p>
                                    )}
                                    <ul className="space-y-1.5">
                                        {searchResults.map((result, index) => (
                                            <li key={`${result.cfi}-${index}`}>
                                                <button
                                                    type="button"
                                                    onClick={() => goTo(result.cfi)}
                                                    className="w-full rounded-xl border px-3 py-2.5 text-left text-sm leading-relaxed"
                                                    style={{ borderColor: palette.border, color: palette.text }}
                                                >
                                                    {highlightExcerpt(result.excerpt, searchQuery)}
                                                </button>
                                            </li>
                                        ))}
                                    </ul>
                                </div>
                            )}

                            {sidebarTab === 'bookmarks' && (
                                <div className="space-y-3">
                                    <button
                                        type="button"
                                        disabled={bookmarkBusy || loading || Boolean(error)}
                                        onClick={() => void toggleBookmark()}
                                        className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg text-sm font-medium text-white disabled:opacity-50"
                                        style={{ backgroundColor: palette.accent }}
                                    >
                                        <BookmarkIcon className="h-4 w-4" />
                                        {isBookmarked ? '移除当前页书签' : '添加当前页书签'}
                                    </button>
                                    {bookmarks.length === 0 ? (
                                        <p className="px-2 py-6 text-center text-sm" style={{ color: palette.muted }}>
                                            还没有书签，阅读时点击上方按钮添加
                                        </p>
                                    ) : (
                                        <ul className="space-y-2">
                                            {bookmarks.map((bookmark) => (
                                                <li
                                                    key={bookmark.id}
                                                    className="rounded-xl border p-3"
                                                    style={{ borderColor: palette.border }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => goTo(bookmark.cfi)}
                                                        className="block w-full text-left"
                                                    >
                                                        <div className="text-sm font-medium">
                                                            {bookmark.chapter_title || '未命名章节'}
                                                        </div>
                                                        <div className="mt-1 text-xs" style={{ color: palette.muted }}>
                                                            阅读进度 {formatPercentage(bookmark.percentage)}
                                                        </div>
                                                    </button>
                                                    <div className="mt-2 flex justify-end">
                                                        <button
                                                            type="button"
                                                            disabled={bookmarkBusy}
                                                            onClick={() => void removeBookmark(bookmark)}
                                                            className="inline-flex items-center gap-1 text-xs"
                                                            style={{ color: palette.muted }}
                                                        >
                                                            <TrashIcon className="h-3.5 w-3.5" />
                                                            删除
                                                        </button>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}

                            {sidebarTab === 'notes' && (
                                <div>
                                    {annotations.length === 0 ? (
                                        <p className="px-2 py-6 text-center text-sm" style={{ color: palette.muted }}>
                                            还没有划线和笔记，选中正文文字即可添加
                                        </p>
                                    ) : (
                                        <ul className="space-y-2">
                                            {annotations.map((annotation) => (
                                                <li
                                                    key={annotation.id}
                                                    className="rounded-xl border p-3"
                                                    style={{ borderColor: palette.border }}
                                                >
                                                    <button
                                                        type="button"
                                                        onClick={() => goTo(annotation.cfi_range)}
                                                        className="flex w-full gap-2.5 text-left"
                                                    >
                                                        <span
                                                            className="mt-0.5 h-4 w-1 shrink-0 rounded-full"
                                                            style={{
                                                                backgroundColor:
                                                                    annotationColors[annotation.color]?.swatch ??
                                                                    annotationColors.yellow.swatch,
                                                            }}
                                                        />
                                                        <span className="min-w-0 flex-1">
                                                            <span className="line-clamp-2 block text-sm">
                                                                {annotation.selected_text}
                                                            </span>
                                                            {annotation.note && (
                                                                <span
                                                                    className="mt-1.5 line-clamp-3 block rounded-lg px-2 py-1.5 text-xs"
                                                                    style={{ backgroundColor: palette.outerBg }}
                                                                >
                                                                    {annotation.note}
                                                                </span>
                                                            )}
                                                        </span>
                                                    </button>
                                                    <div className="mt-2 flex items-center justify-end gap-3 text-xs">
                                                        <button
                                                            type="button"
                                                            onClick={() => openAnnotation(annotation)}
                                                            style={{ color: palette.accent }}
                                                        >
                                                            编辑
                                                        </button>
                                                        <button
                                                            type="button"
                                                            disabled={annotationBusy}
                                                            onClick={() => void deleteAnnotation(annotation)}
                                                            style={{ color: palette.muted }}
                                                        >
                                                            删除
                                                        </button>
                                                    </div>
                                                </li>
                                            ))}
                                        </ul>
                                    )}
                                </div>
                            )}
                        </div>
                    </aside>
                )}
            </div>

            {editor && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
                    <div
                        className="w-full max-w-lg rounded-2xl p-5 shadow-2xl"
                        style={{ backgroundColor: palette.surface, color: palette.text }}
                    >
                        <div className="flex items-center justify-between">
                            <h2 className="text-base font-semibold">{editor.isNew ? '添加笔记' : '编辑笔记'}</h2>
                            <button
                                type="button"
                                onClick={() => setEditor(null)}
                                className="rounded-lg p-1.5"
                                style={{ color: palette.muted }}
                                aria-label="关闭"
                            >
                                <CloseIcon className="h-4 w-4" />
                            </button>
                        </div>
                        <blockquote
                            className="mt-4 max-h-32 overflow-y-auto rounded-xl border-l-4 px-3 py-2 text-sm leading-relaxed"
                            style={{ borderColor: palette.accent, backgroundColor: palette.outerBg }}
                        >
                            {editor.selectedText}
                        </blockquote>
                        <div className="mt-4">
                            <div className="mb-1.5 text-xs" style={{ color: palette.muted }}>
                                划线颜色
                            </div>
                            <div className="flex gap-2">
                                {(Object.keys(annotationColors) as Annotation['color'][]).map((color) => {
                                    const active = editor.color === color;

                                    return (
                                        <button
                                            key={color}
                                            type="button"
                                            onClick={() => setEditor({ ...editor, color })}
                                            className="h-7 w-7 rounded-full border-2 shadow-sm"
                                            style={{
                                                backgroundColor: annotationColors[color].swatch,
                                                borderColor: active ? palette.accent : 'transparent',
                                                transform: active ? 'scale(1.1)' : undefined,
                                            }}
                                            title={annotationColors[color].label}
                                            aria-label={`${annotationColors[color].label}划线`}
                                        />
                                    );
                                })}
                            </div>
                        </div>
                        <div className="mt-4">
                            <label
                                htmlFor="annotation-note"
                                className="mb-1.5 block text-xs"
                                style={{ color: palette.muted }}
                            >
                                笔记（可选）
                            </label>
                            <textarea
                                id="annotation-note"
                                rows={4}
                                value={editor.note}
                                onChange={(event) => setEditor({ ...editor, note: event.target.value })}
                                placeholder="写下你的想法…"
                                className="w-full resize-none rounded-xl border px-3 py-2 text-sm leading-relaxed outline-none"
                                style={{
                                    backgroundColor: palette.outerBg,
                                    borderColor: palette.border,
                                    color: palette.text,
                                }}
                                maxLength={5000}
                            />
                        </div>
                        <div className="mt-5 flex items-center justify-between gap-3">
                            {!editor.isNew && editor.annotation ? (
                                <button
                                    type="button"
                                    disabled={annotationBusy}
                                    onClick={() => void deleteAnnotation(editor.annotation as Annotation)}
                                    className="inline-flex items-center gap-1 text-sm text-rose-500 hover:text-rose-600 disabled:opacity-50"
                                >
                                    <TrashIcon className="h-4 w-4" />
                                    删除
                                </button>
                            ) : (
                                <span />
                            )}
                            <div className="flex items-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => setEditor(null)}
                                    className="rounded-lg border px-4 py-2 text-sm"
                                    style={{ borderColor: palette.border, color: palette.text }}
                                >
                                    取消
                                </button>
                                <button
                                    type="button"
                                    disabled={annotationBusy}
                                    onClick={() => void saveEditor()}
                                    className="rounded-lg px-4 py-2 text-sm font-medium text-white disabled:opacity-60"
                                    style={{ backgroundColor: palette.accent }}
                                >
                                    {annotationBusy ? '保存中…' : '保存'}
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
