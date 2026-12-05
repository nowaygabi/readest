// @vitest-environment node
import { describe, expect, test, vi } from 'vitest';
import {
  inspectGoogleDrivePickerSelection,
  type GoogleDrivePickerItem,
} from '@/services/sync/providers/gdrive/googleDriveConnect';
import type { FetchFn } from '@/services/sync/providers/gdrive/GoogleDriveProvider';

const FOLDER_MIME = 'application/vnd.google-apps.folder';
const json = (body: unknown, status = 200): Response =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  });

describe('inspectGoogleDrivePickerSelection', () => {
  test('checks folder capabilities and lists only children visible to the selected token', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          id: 'FOLDER',
          name: 'Readest Mod',
          mimeType: FOLDER_MIME,
          capabilities: { canListChildren: true },
        }),
      )
      .mockResolvedValueOnce(
        json({
          files: [
            { id: 'BOOK_A', name: 'A.epub', mimeType: 'application/epub+zip', capabilities: { canDownload: true } },
            { id: 'SUBFOLDER', name: 'Series', mimeType: FOLDER_MIME },
          ],
        }),
      );
    const fetchFn = mockFetch as unknown as FetchFn;

    const report = await inspectGoogleDrivePickerSelection(['FOLDER'], 'ACCESS_TOKEN', fetchFn);

    expect(report.selectedCount).toBe(1);
    expect(report.items).toEqual([
      {
        id: 'FOLDER',
        name: 'Readest Mod',
        mimeType: FOLDER_MIME,
        canListChildren: true,
        canDownload: undefined,
        visibleChildren: 2,
        visibleFolders: 1,
        visibleDownloadableFiles: 1,
      },
    ]);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(mockFetch.mock.calls[0]?.[1]?.headers).toEqual({
      Authorization: 'Bearer ACCESS_TOKEN',
    });
  });

  test('does not attempt to list children when the selected folder denies listing', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(
      json({
        id: 'FOLDER',
        name: 'Readest Mod',
        mimeType: FOLDER_MIME,
        capabilities: { canListChildren: false },
      }),
    ) as unknown as FetchFn;

    const report = await inspectGoogleDrivePickerSelection(['FOLDER'], 'TOKEN', fetchFn);

    expect(report.items[0]).toMatchObject({
      id: 'FOLDER',
      canListChildren: false,
    } satisfies Partial<GoogleDrivePickerItem>);
    expect(report.items[0]?.visibleChildren).toBeUndefined();
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  test('fails closed when a selected folder cannot list its children', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          id: 'FOLDER',
          name: 'Old library',
          mimeType: FOLDER_MIME,
          capabilities: { canListChildren: true },
        }),
      )
      .mockResolvedValueOnce(new Response('', { status: 403 })) as unknown as FetchFn;

    await expect(
      inspectGoogleDrivePickerSelection(['FOLDER'], 'TOKEN', fetchFn),
    ).rejects.toThrow(/contents \(HTTP 403\)/);
    expect(fetchFn).toHaveBeenCalledTimes(2);
  });

  test('inspects explicitly selected files by ID and reports download capability', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(
      json({
        id: 'BOOK',
        name: 'Novel.epub',
        mimeType: 'application/epub+zip',
        capabilities: { canDownload: true },
      }),
    ) as unknown as FetchFn;

    const report = await inspectGoogleDrivePickerSelection(['BOOK'], 'TOKEN', fetchFn);

    expect(report.items[0]).toMatchObject({
      id: 'BOOK',
      name: 'Novel.epub',
      canDownload: true,
    });
    expect(fetchFn).toHaveBeenCalledTimes(1);
  });

  test('deduplicates selected IDs and rejects an empty selection', async () => {
    const fetchFn = vi.fn().mockResolvedValue(
      json({ id: 'BOOK', name: 'Novel.epub', mimeType: 'application/epub+zip' }),
    ) as unknown as FetchFn;

    const report = await inspectGoogleDrivePickerSelection(['BOOK', 'BOOK'], 'TOKEN', fetchFn);
    expect(report.selectedCount).toBe(1);
    expect(fetchFn).toHaveBeenCalledTimes(1);

    await expect(inspectGoogleDrivePickerSelection([], 'TOKEN', fetchFn)).rejects.toThrow(
      /no selected Drive items/i,
    );
  });

  test('fails closed when the selected item cannot be inspected', async () => {
    const fetchFn = vi.fn().mockResolvedValueOnce(new Response('', { status: 403 })) as unknown as FetchFn;
    await expect(
      inspectGoogleDrivePickerSelection(['BOOK'], 'TOKEN', fetchFn),
    ).rejects.toThrow(/HTTP 403/);
  });
  test('paginates folder children and requests shared-drive compatibility', async () => {
    const mockFetch = vi
      .fn()
      .mockResolvedValueOnce(
        json({
          id: 'FOLDER',
          name: 'Old library',
          mimeType: FOLDER_MIME,
          capabilities: { canListChildren: true },
        }),
      )
      .mockResolvedValueOnce(
        json({
          files: [{ id: 'BOOK_A', name: 'A.epub', mimeType: 'application/epub+zip' }],
          nextPageToken: 'NEXT_PAGE',
        }),
      )
      .mockResolvedValueOnce(
        json({
          files: [{ id: 'BOOK_B', name: 'B.pdf', mimeType: 'application/pdf' }],
        }),
      );
    const fetchFn = mockFetch as unknown as FetchFn;

    const report = await inspectGoogleDrivePickerSelection(['FOLDER'], 'TOKEN', fetchFn);

    expect(report.items[0]?.visibleChildren).toBe(2);
    expect(report.items[0]?.visibleFolders).toBe(0);
    expect(report.items[0]?.visibleDownloadableFiles).toBe(0);
    expect(mockFetch).toHaveBeenCalledTimes(3);

    const metadataUrl = new URL(String(mockFetch.mock.calls[0]?.[0]));
    expect(metadataUrl.searchParams.get('supportsAllDrives')).toBe('true');

    const firstPageUrl = new URL(String(mockFetch.mock.calls[1]?.[0]));
    expect(firstPageUrl.searchParams.get('supportsAllDrives')).toBe('true');
    expect(firstPageUrl.searchParams.get('includeItemsFromAllDrives')).toBe('true');
    expect(firstPageUrl.searchParams.has('pageToken')).toBe(false);

    const secondPageUrl = new URL(String(mockFetch.mock.calls[2]?.[0]));
    expect(secondPageUrl.searchParams.get('pageToken')).toBe('NEXT_PAGE');
  });

});
