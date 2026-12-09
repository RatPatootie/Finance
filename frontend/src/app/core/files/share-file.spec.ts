import { TestBed } from '@angular/core/testing';
import { FileSharer, SHARE_ENV } from './share-file';

describe('FileSharer', () => {
  function make(canShare: boolean, share: () => Promise<void> = async () => undefined) {
    const env = { canShare: vi.fn(() => canShare), share: vi.fn(share), download: vi.fn() };
    TestBed.configureTestingModule({ providers: [{ provide: SHARE_ENV, useValue: env }] });
    return { sharer: TestBed.inject(FileSharer), env };
  }
  const file = new File(['x'], 'a.json');

  it('shares when files can be shared', async () => {
    const { sharer, env } = make(true);
    expect(await sharer.shareOrDownload(file)).toBe('shared');
    expect(env.share).toHaveBeenCalledWith({ files: [file] });
  });

  it('treats a closed share sheet as cancelled, not an error', async () => {
    const { sharer } = make(true, () => Promise.reject(Object.assign(new Error('x'), { name: 'AbortError' })));
    expect(await sharer.shareOrDownload(file)).toBe('cancelled');
  });

  it('passes other share errors on', async () => {
    const { sharer } = make(true, () => Promise.reject(new Error('boom')));
    await expect(sharer.shareOrDownload(file)).rejects.toThrow('boom');
  });

  it('downloads when files cannot be shared', async () => {
    const { sharer, env } = make(false);
    expect(await sharer.shareOrDownload(file)).toBe('downloaded');
    expect(env.download).toHaveBeenCalledWith(file);
    expect(env.share).not.toHaveBeenCalled();
  });
});
