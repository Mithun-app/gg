// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { prepareItemPhoto } from './photo';

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('local photo safety', () => {
  it('rejects SVG and other active or unsupported image formats', async () => {
    const file = new File(['<svg/>'], 'item.svg', { type: 'image/svg+xml' });
    await expect(prepareItemPhoto(file)).rejects.toThrow('Choose a JPG, PNG, or WebP image.');
  });

  it('rejects oversized images before decoding them', async () => {
    const file = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'item.png', { type: 'image/png' });
    await expect(prepareItemPhoto(file)).rejects.toThrow('smaller than 5 MB');
  });

  it('resizes supported photos, re-encodes as JPEG, and revokes the source URL', async () => {
    const createObjectURL = vi.fn(() => 'blob:local-photo');
    const revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', { createObjectURL, revokeObjectURL });
    class DecodedImage {
      naturalWidth = 2560;
      naturalHeight = 1280;
      onload: (() => void) | null = null;
      onerror: (() => void) | null = null;
      set src(_value: string) { queueMicrotask(() => this.onload?.()); }
    }
    vi.stubGlobal('Image', DecodedImage);
    const originalCreateElement = document.createElement.bind(document);
    const canvas = originalCreateElement('canvas');
    const drawImage = vi.fn();
    vi.spyOn(document, 'createElement').mockImplementation(((tagName: string) => tagName === 'canvas' ? canvas : originalCreateElement(tagName)) as typeof document.createElement);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ drawImage } as unknown as CanvasRenderingContext2D);
    vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/jpeg;base64,optimized');

    const result = await prepareItemPhoto(new File(['image'], 'item.png', { type: 'image/png' }));
    expect(result).toBe('data:image/jpeg;base64,optimized');
    expect(canvas.width).toBe(1280);
    expect(canvas.height).toBe(640);
    expect(drawImage).toHaveBeenCalledOnce();
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:local-photo');
  });
});
