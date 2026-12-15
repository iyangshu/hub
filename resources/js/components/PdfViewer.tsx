import { useEffect, useRef, useState } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl;

type Props = {
    url: string;
    title?: string;
};

export default function PdfViewer({ url, title }: Props) {
    const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
    const [pageNumber, setPageNumber] = useState(1);
    const [pageCount, setPageCount] = useState(0);
    const [zoom, setZoom] = useState(1);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [reloadKey, setReloadKey] = useState(0);
    const [containerWidth, setContainerWidth] = useState(0);

    const wrapperRef = useRef<HTMLDivElement>(null);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const element = wrapperRef.current;
        if (!element) {
            return;
        }
        const update = () => setContainerWidth(element.clientWidth);
        update();
        const observer = new ResizeObserver(update);
        observer.observe(element);

        return () => observer.disconnect();
    }, []);

    useEffect(() => {
        let cancelled = false;
        setLoading(true);
        setError(null);
        setDoc(null);
        setPageNumber(1);
        setPageCount(0);

        const task = pdfjsLib.getDocument({ url });
        task.promise
            .then((document) => {
                if (cancelled) {
                    void task.destroy();
                    return;
                }
                setDoc(document);
                setPageCount(document.numPages);
                setLoading(false);
            })
            .catch((reason: unknown) => {
                if (cancelled) {
                    return;
                }
                console.error('Failed to load PDF', reason);
                setError('PDF 加载失败，请确认文件存在或稍后重试。');
                setLoading(false);
            });

        return () => {
            cancelled = true;
            void task.destroy();
        };
    }, [url, reloadKey]);

    useEffect(() => {
        if (!doc || containerWidth <= 0) {
            return;
        }

        let cancelled = false;
        let renderTask: RenderTask | null = null;

        const render = async () => {
            try {
                const page = await doc.getPage(pageNumber);
                if (cancelled) {
                    return;
                }
                const canvas = canvasRef.current;
                if (!canvas) {
                    return;
                }
                const base = page.getViewport({ scale: 1 });
                const cssWidth = Math.max(240, Math.floor(containerWidth * zoom));
                const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
                const viewport = page.getViewport({ scale: (cssWidth / base.width) * pixelRatio });

                canvas.width = Math.floor(viewport.width);
                canvas.height = Math.floor(viewport.height);
                canvas.style.width = `${cssWidth}px`;
                canvas.style.height = `${Math.floor(viewport.height / pixelRatio)}px`;

                renderTask = page.render({ canvas, viewport });
                await renderTask.promise;
            } catch (reason: unknown) {
                const name = (reason as { name?: string } | null)?.name;
                if (!cancelled && name !== 'RenderingCancelledException' && name !== 'AbortException') {
                    console.error('Failed to render PDF page', reason);
                    setError('PDF 页面渲染失败，请重试。');
                }
            }
        };

        void render();

        return () => {
            cancelled = true;
            renderTask?.cancel();
        };
    }, [doc, pageNumber, zoom, containerWidth]);

    const buttonClass =
        'inline-flex h-8 items-center justify-center rounded-lg border border-slate-200 bg-white px-2.5 text-sm text-slate-600 transition-colors hover:border-indigo-200 hover:text-indigo-600 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-slate-200 disabled:hover:text-slate-600';

    return (
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100" aria-label={title}>
            <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 bg-white px-3 py-2.5">
                <div className="flex items-center gap-1.5">
                    <button
                        type="button"
                        className={buttonClass}
                        onClick={() => setPageNumber((n) => Math.max(1, n - 1))}
                        disabled={!doc || pageNumber <= 1}
                    >
                        上一页
                    </button>
                    <span className="min-w-24 text-center text-sm text-slate-600">
                        {doc ? `第 ${pageNumber} / ${pageCount} 页` : '加载中…'}
                    </span>
                    <button
                        type="button"
                        className={buttonClass}
                        onClick={() => setPageNumber((n) => Math.min(pageCount, n + 1))}
                        disabled={!doc || pageNumber >= pageCount}
                    >
                        下一页
                    </button>
                </div>

                <div className="ml-auto flex items-center gap-1.5">
                    <button
                        type="button"
                        className={buttonClass}
                        onClick={() => setZoom((z) => Math.max(0.5, Math.round((z - 0.1) * 10) / 10))}
                        disabled={!doc || zoom <= 0.5}
                        aria-label="缩小"
                    >
                        −
                    </button>
                    <span className="w-12 text-center text-sm text-slate-600">{Math.round(zoom * 100)}%</span>
                    <button
                        type="button"
                        className={buttonClass}
                        onClick={() => setZoom((z) => Math.min(2.5, Math.round((z + 0.1) * 10) / 10))}
                        disabled={!doc || zoom >= 2.5}
                        aria-label="放大"
                    >
                        +
                    </button>
                    <button type="button" className={buttonClass} onClick={() => setZoom(1)} disabled={!doc}>
                        适应宽度
                    </button>
                </div>
            </div>

            <div ref={wrapperRef} className="max-h-[78vh] overflow-auto p-3">
                {loading && (
                    <div className="flex h-72 flex-col items-center justify-center gap-3 text-sm text-slate-500">
                        <span className="h-6 w-6 animate-spin rounded-full border-2 border-slate-300 border-t-indigo-600" />
                        正在加载 PDF…
                    </div>
                )}

                {error && !loading && (
                    <div className="flex h-72 flex-col items-center justify-center gap-3 text-sm text-slate-500">
                        <p className="text-rose-600">{error}</p>
                        <button
                            type="button"
                            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-slate-600 hover:border-indigo-200 hover:text-indigo-600"
                            onClick={() => {
                                setError(null);
                                setReloadKey((key) => key + 1);
                            }}
                        >
                            重新加载
                        </button>
                    </div>
                )}

                <div className={loading || error ? 'hidden' : 'flex min-h-72 justify-center'}>
                    <canvas ref={canvasRef} className="block bg-white shadow-sm" />
                </div>
            </div>
        </div>
    );
}
