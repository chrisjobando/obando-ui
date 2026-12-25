export type PreviewView = 'desktop' | 'tablet' | 'mobile';

export interface PreviewViewport {
  width: number;
  height: number;
  scale: number;
}

export function isPreviewView(value: unknown): value is PreviewView {
  return value === 'desktop' || value === 'tablet' || value === 'mobile';
}

export function previewViewport(
  view: PreviewView,
  availableWidth: number,
  availableHeight: number
): PreviewViewport {
  if (!isPreviewView(view) || !Number.isFinite(availableWidth) || !Number.isFinite(availableHeight) ||
      availableWidth < 0 || availableHeight < 0) {
    throw new RangeError('Preview requires a valid view and finite, nonnegative available dimensions.');
  }
  const width = view === 'mobile' ? 390 : view === 'tablet' ? 768 : Math.max(1280, availableWidth);
  const scale = availableWidth > 0 ? Math.min(1, availableWidth / width) : 1;
  const available = Math.floor(availableHeight / scale);
  const height = view === 'mobile' ? Math.min(844, available) :
    view === 'tablet' ? Math.min(1024, available) : available;
  return { width, height, scale };
}
