import { useCallback, useEffect, useRef, useState } from 'react';
import { Copy } from 'lucide-react';
import { TextLayer } from 'pdfjs-dist';
import type { PDFDocumentProxy, RenderTask } from 'pdfjs-dist/types/src/display/api';
import type { HighlightRecord, HighlightRect, HighlightStyleType } from '../types';

interface PdfPageSurfaceProps {
  pdfProxy: PDFDocumentProxy;
  pageNumber: number;
  zoom: number;
  shouldRender: boolean;
  defaultSize: { width: number; height: number };
  pageHighlights: HighlightRecord[];
  activeHighlightColor: string;
  activeStyleType: HighlightStyleType;
  areaDrawMode: boolean;
  highlighterCursor: string;
  searchTerm: string;
  pageWordLabel: string;
  areaLabel: string;
  extractCopyLabel: string;
  pinchActiveRef: React.MutableRefObject<{ startDist: number; startZoom: number } | null>;
  onPageSizeMeasured: (pageNumber: number, size: { width: number; height: number }) => void;
  onSaveHighlight: (
    pageNumber: number,
    selectedText: string,
    rects: HighlightRect[],
    clientX: number,
    clientY: number
  ) => Promise<void>;
  onOpenHighlightBar: (highlightId: string, clientX: number, clientY: number) => void;
  onSelectionSnapshot: () => void;
  onOpenImageTextSheet: (pageNumber: number) => void;
}

function mergeLineRects(rects: HighlightRect[]): HighlightRect[] {
  if (rects.length <= 1) return rects;
  const sorted = [...rects].sort((a, b) => a.y - b.y || a.x - b.x);
  const merged: HighlightRect[] = [];

  for (const r of sorted) {
    const prev = merged[merged.length - 1];
    if (
      prev &&
      Math.abs(r.y - prev.y) < 0.008 &&
      Math.abs(r.h - prev.h) < 0.012 &&
      r.x <= prev.x + prev.w + 0.015
    ) {
      const right = Math.max(prev.x + prev.w, r.x + r.w);
      const bottom = Math.max(prev.y + prev.h, r.y + r.h);
      prev.x = Math.min(prev.x, r.x);
      prev.y = Math.min(prev.y, r.y);
      prev.w = right - prev.x;
      prev.h = bottom - prev.y;
    } else {
      merged.push({ ...r });
    }
  }
  return merged;
}

function parseHighlightRects(rectsJson: string): HighlightRect[] {
  try {
    const parsed = JSON.parse(rectsJson);
    return Array.isArray(parsed) ? (parsed as HighlightRect[]) : [];
  } catch {
    return [];
  }
}

export function PdfPageSurface({
  pdfProxy,
  pageNumber,
  zoom,
  shouldRender,
  defaultSize,
  pageHighlights,
  activeHighlightColor,
  activeStyleType,
  areaDrawMode,
  highlighterCursor,
  searchTerm,
  pageWordLabel,
  areaLabel,
  extractCopyLabel,
  pinchActiveRef,
  onPageSizeMeasured,
  onSaveHighlight,
  onOpenHighlightBar,
  onSelectionSnapshot,
  onOpenImageTextSheet,
}: PdfPageSurfaceProps) {
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const textLayerRef = useRef<HTMLDivElement | null>(null);
  const renderTaskRef = useRef<RenderTask | null>(null);
  const textLayerInstanceRef = useRef<TextLayer | null>(null);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);
  const dragPointerIdRef = useRef<number | null>(null);

  const [pageSize, setPageSize] = useState(defaultSize);
  const [hasEmbeddedText, setHasEmbeddedText] = useState(true);
  const [dragBox, setDragBox] = useState<{
    startX: number;
    startY: number;
    curX: number;
    curY: number;
  } | null>(null);

  const useAreaDraw = areaDrawMode;

  // Keep placeholder aspect synced with first page default until this page measures itself
  useEffect(() => {
    setPageSize((prev) =>
      prev.width === 612 && prev.height === 792 ? defaultSize : prev
    );
  }, [defaultSize]);

  useEffect(() => {
    if (!shouldRender) return;
    let cancelled = false;

    const renderPage = async () => {
      try {
        if (renderTaskRef.current) {
          renderTaskRef.current.cancel();
          renderTaskRef.current = null;
        }
        if (textLayerInstanceRef.current) {
          textLayerInstanceRef.current.cancel();
          textLayerInstanceRef.current = null;
        }

        const page = await pdfProxy.getPage(pageNumber);
        if (cancelled || !canvasRef.current) return;

        const baseVp = page.getViewport({ scale: 1 });
        const measured = { width: baseVp.width, height: baseVp.height };
        setPageSize(measured);
        onPageSizeMeasured(pageNumber, measured);

        const viewport = page.getViewport({ scale: zoom });
        const displayWidth = Math.max(1, Math.floor(viewport.width));
        const displayHeight = Math.max(1, Math.floor(viewport.height));

        // Cap canvas dimensions & pixel count so large 20-25 MB PDF pages never exceed browser canvas limits
        const rawScale = Math.min(Math.max(window.devicePixelRatio || 1, 2), 2.5);
        const maxByPixels = Math.sqrt(10_000_000 / Math.max(1, displayWidth * displayHeight));
        const maxByDim = Math.min(4096 / displayWidth, 4096 / displayHeight);
        const outputScale = Math.max(1, Math.min(rawScale, maxByPixels, maxByDim));

        const canvas = canvasRef.current;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        const bufferCanvas = window.document.createElement('canvas');
        bufferCanvas.width = Math.max(1, Math.floor(displayWidth * outputScale));
        bufferCanvas.height = Math.max(1, Math.floor(displayHeight * outputScale));
        const bufferCtx = bufferCanvas.getContext('2d');
        if (!bufferCtx) return;

        try {
          const transform =
            outputScale !== 1 ? [outputScale, 0, 0, outputScale, 0, 0] : undefined;
          const task = page.render({
            canvas: bufferCanvas,
            canvasContext: bufferCtx,
            viewport,
            transform,
          });
          renderTaskRef.current = task;
          await task.promise;

          if (cancelled || !canvasRef.current) return;

          canvas.width = bufferCanvas.width;
          canvas.height = bufferCanvas.height;
          canvas.style.width = `${displayWidth}px`;
          canvas.style.height = `${displayHeight}px`;
          ctx.drawImage(bufferCanvas, 0, 0);
        } finally {
          bufferCanvas.width = 0;
          bufferCanvas.height = 0;
        }

        if (cancelled || !textLayerRef.current) return;
        const textContainer = textLayerRef.current;
        textContainer.innerHTML = '';
        textContainer.style.width = `${displayWidth}px`;
        textContainer.style.height = `${displayHeight}px`;
        textContainer.style.setProperty('--total-scale-factor', String(zoom));

        try {
          const textContent = await page.getTextContent();
          if (cancelled) return;
          const hasTextItems = textContent.items.some(
            (item) => 'str' in item && typeof item.str === 'string' && item.str.trim().length > 0
          );
          setHasEmbeddedText(hasTextItems);

          const tl = new TextLayer({
            textContentSource: textContent,
            container: textContainer,
            viewport,
          });
          textLayerInstanceRef.current = tl;
          await tl.render();
          if (cancelled) return;

          if (searchTerm.trim()) {
            const needle = searchTerm.trim().toLowerCase();
            textContainer.querySelectorAll('span').forEach((span) => {
              if (span.textContent?.toLowerCase().includes(needle)) {
                span.classList.add('search-hit');
              }
            });
          }
        } catch {
          // Keep visual canvas rendered even if text layer extraction fails for a page
        }
      } catch (err) {
        if (
          err &&
          typeof err === 'object' &&
          'name' in err &&
          (err as { name: string }).name === 'RenderingCancelledException'
        ) {
          return;
        }
      }
    };

    void renderPage();

    return () => {
      cancelled = true;
      try {
        renderTaskRef.current?.cancel();
        textLayerInstanceRef.current?.cancel();
      } catch {
        // ignore
      }
    };
  }, [pdfProxy, pageNumber, zoom, shouldRender, searchTerm, onPageSizeMeasured]);

  const openHighlightAtPoint = useCallback(
    (clientX: number, clientY: number): boolean => {
      if (!wrapperRef.current || pageHighlights.length === 0) return false;
      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      if (wrapperRect.width <= 0 || wrapperRect.height <= 0) return false;

      const nx = (clientX - wrapperRect.left) / wrapperRect.width;
      const ny = (clientY - wrapperRect.top) / wrapperRect.height;

      const hit = [...pageHighlights].reverse().find((hl) => {
        const rects = parseHighlightRects(hl.rects_json);
        return rects.some((r) => nx >= r.x && nx <= r.x + r.w && ny >= r.y && ny <= r.y + r.h);
      });
      if (!hit) return false;
      onOpenHighlightBar(hit.id, clientX, clientY);
      return true;
    },
    [pageHighlights, onOpenHighlightBar]
  );

  const highlightLineAtPoint = useCallback(
    async (targetEl: HTMLElement | null, clientX: number) => {
      if (!targetEl || !textLayerRef.current || !wrapperRef.current) return;
      const span = targetEl.closest('span');
      if (!span || !textLayerRef.current.contains(span)) return;

      const spanRect = span.getBoundingClientRect();
      const midY = spanRect.top + spanRect.height / 2;
      const allSpans = Array.from(textLayerRef.current.querySelectorAll('span'));
      const sameLineSpans = allSpans.filter((s) => {
        if (!s.textContent?.trim()) return false;
        const r = s.getBoundingClientRect();
        if (r.width < 1 || r.height < 1) return false;
        const sMid = r.top + r.height / 2;
        return Math.abs(sMid - midY) <= Math.max(6, spanRect.height * 0.55);
      });

      const targetSpans = sameLineSpans.length > 0 ? sameLineSpans : [span];
      targetSpans.sort((a, b) => a.getBoundingClientRect().left - b.getBoundingClientRect().left);

      const wrapperRect = wrapperRef.current.getBoundingClientRect();
      const rects: HighlightRect[] = targetSpans.map((s) => {
        const r = s.getBoundingClientRect();
        return {
          x: (r.left - wrapperRect.left) / wrapperRect.width,
          y: (r.top - wrapperRect.top) / wrapperRect.height,
          w: r.width / wrapperRect.width,
          h: r.height / wrapperRect.height,
        };
      });

      const merged = mergeLineRects(rects);
      const lineText = targetSpans.map((s) => s.textContent ?? '').join(' ').replace(/\s+/g, ' ').trim();
      if (!lineText) return;

      window.getSelection()?.removeAllRanges();
      await onSaveHighlight(pageNumber, lineText, merged, clientX, spanRect.top - 14);
    },
    [onSaveHighlight, pageNumber]
  );

  const handlePdfSelectionEnd = useCallback(async () => {
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !textLayerRef.current || !wrapperRef.current) return;
    const text = sel.toString().trim();
    if (!text) return;

    const range = sel.getRangeAt(0);
    const touchesTextLayer =
      textLayerRef.current.contains(range.startContainer) ||
      textLayerRef.current.contains(range.endContainer) ||
      range.intersectsNode(textLayerRef.current);
    if (!touchesTextLayer) return;

    const wrapperRect = wrapperRef.current.getBoundingClientRect();
    if (wrapperRect.width <= 0 || wrapperRect.height <= 0) return;

    const rawRects = Array.from(range.getClientRects());
    const normalized: HighlightRect[] = [];
    for (const r of rawRects) {
      if (r.width < 2 || r.height < 2) continue;
      const left = Math.max(wrapperRect.left, Math.min(wrapperRect.right, r.left));
      const right = Math.max(wrapperRect.left, Math.min(wrapperRect.right, r.right));
      const top = Math.max(wrapperRect.top, Math.min(wrapperRect.bottom, r.top));
      const bottom = Math.max(wrapperRect.top, Math.min(wrapperRect.bottom, r.bottom));
      if (right - left < 2 || bottom - top < 2) continue;
      normalized.push({
        x: (left - wrapperRect.left) / wrapperRect.width,
        y: (top - wrapperRect.top) / wrapperRect.height,
        w: (right - left) / wrapperRect.width,
        h: (bottom - top) / wrapperRect.height,
      });
    }

    const merged = mergeLineRects(normalized);
    if (merged.length === 0) return;

    const anchorRect = rawRects[0];
    sel.removeAllRanges();
    await onSaveHighlight(
      pageNumber,
      text,
      merged,
      anchorRect.left + anchorRect.width / 2,
      anchorRect.top - 14
    );
  }, [onSaveHighlight, pageNumber]);

  const handleTextLayerTouchEnd = useCallback(
    (e: React.TouchEvent<HTMLDivElement>) => {
      if (e.touches.length > 0) return;
      const touch = e.changedTouches[0];
      if (!touch) return;

      const sel = window.getSelection();
      if (sel && !sel.isCollapsed && sel.toString().trim().length > 0) {
        onSelectionSnapshot();
        lastTapRef.current = null;
        return;
      }

      const now = Date.now();
      const prevTap = lastTapRef.current;
      if (
        prevTap &&
        now - prevTap.time < 340 &&
        Math.hypot(touch.clientX - prevTap.x, touch.clientY - prevTap.y) < 36
      ) {
        e.preventDefault();
        lastTapRef.current = null;
        void highlightLineAtPoint(e.target as HTMLElement, touch.clientX);
      } else {
        lastTapRef.current = { time: now, x: touch.clientX, y: touch.clientY };
        if (openHighlightAtPoint(touch.clientX, touch.clientY)) {
          e.stopPropagation();
        }
      }
    },
    [highlightLineAtPoint, onSelectionSnapshot, openHighlightAtPoint]
  );

  const handlePagePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!useAreaDraw || e.button !== 0 || !wrapperRef.current) return;
    if (pinchActiveRef.current) return;
    const rect = wrapperRef.current.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    dragPointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragBox({ startX: nx, startY: ny, curX: nx, curY: ny });
  };

  const handlePagePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragBox || dragPointerIdRef.current !== e.pointerId || !wrapperRef.current) return;
    if (pinchActiveRef.current) {
      setDragBox(null);
      dragPointerIdRef.current = null;
      return;
    }
    const rect = wrapperRef.current.getBoundingClientRect();
    const nx = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width));
    const ny = Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height));
    setDragBox((prev) => (prev ? { ...prev, curX: nx, curY: ny } : null));
  };

  const handlePagePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragBox || dragPointerIdRef.current !== e.pointerId) return;
    dragPointerIdRef.current = null;
    try {
      e.currentTarget.releasePointerCapture(e.pointerId);
    } catch {
      // ignore
    }

    const x = Math.min(dragBox.startX, dragBox.curX);
    const y = Math.min(dragBox.startY, dragBox.curY);
    const w = Math.abs(dragBox.curX - dragBox.startX);
    const h = Math.abs(dragBox.curY - dragBox.startY);
    setDragBox(null);

    if (w > 0.012 && h > 0.008) {
      void onSaveHighlight(
        pageNumber,
        `${areaLabel} (${pageWordLabel} ${pageNumber})`,
        [{ x, y, w, h }],
        e.clientX,
        e.clientY - 12
      );
    } else {
      openHighlightAtPoint(e.clientX, e.clientY);
    }
  };

  const displayWidth = Math.floor(pageSize.width * zoom);
  const displayHeight = Math.floor(pageSize.height * zoom);

  return (
    <div
      ref={wrapperRef}
      data-reader-page={pageNumber}
      onPointerDown={shouldRender ? handlePagePointerDown : undefined}
      onPointerMove={shouldRender ? handlePagePointerMove : undefined}
      onPointerUp={shouldRender ? handlePagePointerUp : undefined}
      style={{
        width: `${displayWidth}px`,
        height: `${displayHeight}px`,
        cursor: shouldRender && useAreaDraw ? highlighterCursor : undefined,
        ['--hl-selection-color' as string]: `${activeHighlightColor}66`,
      }}
      className={`relative shrink-0 border border-[#DCD5C7] bg-white shadow-sm dark:border-[#2E2A24] ${
        shouldRender && useAreaDraw ? 'select-none touch-none' : ''
      }`}
    >
      {shouldRender ? (
        <>
          <canvas ref={canvasRef} className="block" />

          {/* Saved Highlights & Text Color Overlays */}
          <div className="pointer-events-none absolute inset-0 z-1">
            {pageHighlights.map((hl) => {
              const rects = parseHighlightRects(hl.rects_json);
              const isInk = hl.style_type === 'text';
              return rects.map((r, idx) => (
                <div
                  key={`${hl.id}-${idx}`}
                  style={{
                    left: `${r.x * 100}%`,
                    top: `${r.y * 100}%`,
                    width: `${r.w * 100}%`,
                    height: `${r.h * 100}%`,
                    backgroundColor: hl.color,
                    mixBlendMode: isInk ? 'screen' : 'multiply',
                  }}
                  className={`absolute rounded-[2px] ${
                    isInk ? 'opacity-100' : 'opacity-45'
                  }`}
                />
              ));
            })}

            {dragBox && (
              <div
                style={{
                  left: `${Math.min(dragBox.startX, dragBox.curX) * 100}%`,
                  top: `${Math.min(dragBox.startY, dragBox.curY) * 100}%`,
                  width: `${Math.abs(dragBox.curX - dragBox.startX) * 100}%`,
                  height: `${Math.abs(dragBox.curY - dragBox.startY) * 100}%`,
                  backgroundColor: activeHighlightColor,
                  mixBlendMode: activeStyleType === 'text' ? 'screen' : 'multiply',
                }}
                className={`absolute rounded-[3px] ${
                  activeStyleType === 'text' ? 'opacity-95' : 'opacity-45'
                }`}
              />
            )}
          </div>

          <div
            ref={textLayerRef}
            onClick={(e) => {
              const sel = window.getSelection();
              if (sel && !sel.isCollapsed) return;
              if (openHighlightAtPoint(e.clientX, e.clientY)) {
                e.stopPropagation();
              }
            }}
            onMouseUp={(e) => {
              if (e.detail >= 2) return;
              if (!useAreaDraw) void handlePdfSelectionEnd();
            }}
            onDoubleClick={(e) => {
              if (useAreaDraw) return;
              e.preventDefault();
              void highlightLineAtPoint(e.target as HTMLElement, e.clientX);
            }}
            onTouchEnd={(e) => {
              if (!useAreaDraw) handleTextLayerTouchEnd(e);
            }}
            className={`textLayer ${useAreaDraw ? 'pointer-events-none' : ''}`}
          />

          {!hasEmbeddedText && (
            <button
              type="button"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onOpenImageTextSheet(pageNumber);
              }}
              className="absolute right-3 bottom-3 z-20 inline-flex items-center gap-1.5 rounded-lg border border-[#DCD5C7] bg-[#FCFBF8]/95 px-2.5 py-1.5 text-[11px] font-semibold text-[#1E1B18] shadow-md backdrop-blur-xs transition-colors hover:bg-[#EEF4F0] hover:text-[#234E3E] dark:border-[#2E2A24] dark:bg-[#1C1A17]/95 dark:text-[#EFECE6] cursor-pointer"
            >
              <Copy className="h-3.5 w-3.5 text-[#234E3E] dark:text-[#6EE7B7]" />
              <span>{extractCopyLabel}</span>
            </button>
          )}
        </>
      ) : (
        <div className="flex h-full w-full items-center justify-center font-mono-tabular text-xs text-[#8A8277]">
          {pageNumber}
        </div>
      )}
    </div>
  );
}
