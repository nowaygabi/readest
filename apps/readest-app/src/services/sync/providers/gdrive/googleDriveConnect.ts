/**
 * Wire the platform OAuth runner + env client id + keychain into the
 * {@link connectGoogleDrive} orchestration, so the settings UI's Connect button
 * is a single call. The runner is platform-resolved (desktop deep-link, Android
 * Custom Tab, iOS web-auth session); see {@link resolveOAuthRunner}.
 */
import { fetch as tauriFetch } from '@tauri-apps/plugin-http';
import { type as osType } from '@tauri-apps/plugin-os';
import { isTauriAppPlatform, isWebAppPlatform } from '@/services/environment';
import { getGoogleClientId, getGoogleWebClientId } from './buildGoogleDriveProvider';
import { buildGoogleDrivePickerOAuthConfig } from './googleOAuthConfig';
import { FILES_ENDPOINT, FOLDER_MIME, escapeDriveLiteral } from './driveRest';
import { createDriveTokenPersistence } from './driveTokenStore';
import { runDesktopDeepLinkOAuth } from '@/services/sync/providers/oauth/oauthDesktop';
import { runAndroidOAuth } from '@/services/sync/providers/oauth/oauthAndroid';
import { runIosOAuth } from '@/services/sync/providers/oauth/oauthIos';
import { resetFileSyncProviderCache } from '@/services/sync/file/providerRegistry';
import { beginWebDriveRedirect, webDriveRedirectUri } from './auth/webRedirectFlow';
import { clearWebDriveToken } from './auth/webTokenStore';
import type { OAuthClientConfig } from '@/services/sync/providers/oauth/oauthFlow';
import type { TokenSet } from '@/services/sync/providers/oauth/tokenEndpoint';
import {
  connectGoogleDrive,
  disconnectGoogleDrive,
  DRIVE_FILE_SCOPE,
  type ConnectGoogleDriveResult,
} from './connectGoogleDrive';
import type { FetchFn } from './GoogleDriveProvider';

const resolveFetch = (): FetchFn =>
  (isTauriAppPlatform() ? tauriFetch : globalThis.fetch) as unknown as FetchFn;

/**
 * Pick the platform OAuth runner: Android uses a Chrome Custom Tab; iOS uses an
 * `ASWebAuthenticationSession`; desktop (macOS/Windows/Linux) uses the system
 * browser + deep-link.
 */
const resolveOAuthRunner = (): ((
  config: OAuthClientConfig,
  fetchFn: FetchFn,
) => Promise<TokenSet>) => {
  try {
    const os = osType();
    if (os === 'android') return runAndroidOAuth;
    if (os === 'ios') return runIosOAuth;
  } catch {
    // osType() is Tauri-only; off-Tauri this path isn't reached anyway.
  }
  return runDesktopDeepLinkOAuth;
};

/** Run the platform Drive sign-in and return the connected account label. */
export const runGoogleDriveConnect = async (): Promise<ConnectGoogleDriveResult> => {
  // The memoised provider holds the previous connection's auth (and its
  // path->id cache, which is account-scoped under drive.file); a (re)connect
  // must not keep serving it.
  resetFileSyncProviderCache();
  // Web: full-page redirect to Google (the popup/GIS path is broken by the
  // app's COOP). This navigates away and never resolves — the token returns to
  // the /gdrive-callback route, which finalizes the connection and routes back.
  if (isWebAppPlatform()) {
    const webClientId = getGoogleWebClientId();
    if (!webClientId) {
      throw new Error('Google Drive is not configured for the web build');
    }
    beginWebDriveRedirect({
      clientId: webClientId,
      scope: DRIVE_FILE_SCOPE,
      redirectUri: webDriveRedirectUri(),
      returnPath: window.location.pathname + window.location.search,
    });
    return new Promise<ConnectGoogleDriveResult>(() => {});
  }

  const clientId = getGoogleClientId();
  if (!clientId) {
    throw new Error('Google Drive is not configured in this build');
  }
  const persistence = await createDriveTokenPersistence();
  if (!persistence) {
    throw new Error('Google Drive requires a Readest app build with secure storage');
  }
  return connectGoogleDrive({
    clientId,
    fetchFn: resolveFetch(),
    persistence,
    runOAuth: resolveOAuthRunner(),
  });
};

/** Forget the stored Drive token (the settings flag is cleared by the caller). */
export const runGoogleDriveDisconnect = async (): Promise<void> => {
  resetFileSyncProviderCache();
  if (isWebAppPlatform()) {
    clearWebDriveToken();
    return;
  }
  const persistence = await createDriveTokenPersistence();
  if (persistence) await disconnectGoogleDrive(persistence);
};


/** Minimal metadata returned by the read-only Google Picker access probe. */
export interface GoogleDrivePickerItem {
  id: string;
  name: string;
  mimeType: string;
  canListChildren?: boolean;
  canDownload?: boolean;
  visibleChildren?: number;
  visibleFolders?: number;
  visibleDownloadableFiles?: number;
}

/** Read-only report; it contains no tokens and is never persisted. */
export interface GoogleDrivePickerInspectionReport {
  selectedCount: number;
  items: GoogleDrivePickerItem[];
}

/**
 * Inspect only the Drive item IDs explicitly returned by Google Picker.
 * Folder selection is NOT assumed to authorize descendants: the probe checks
 * canListChildren and counts only the children the current token can actually
 * list. It never writes, moves, deletes, or persists anything.
 */
export const inspectGoogleDrivePickerSelection = async (
  pickedFileIds: string[],
  accessToken: string,
  fetchFn: FetchFn,
): Promise<GoogleDrivePickerInspectionReport> => {
  const ids = [...new Set(pickedFileIds.map((id) => id.trim()).filter(Boolean))];
  if (ids.length === 0) {
    throw new Error('Google Picker returned no selected Drive items');
  }

  const headers = { Authorization: `Bearer ${accessToken}` };
  const items: GoogleDrivePickerItem[] = [];

  for (const id of ids) {
    const metadataUrl = new URL(`${FILES_ENDPOINT}/${encodeURIComponent(id)}`);
    metadataUrl.searchParams.set('supportsAllDrives', 'true');
    metadataUrl.searchParams.set(
      'fields',
      'id,name,mimeType,capabilities(canListChildren,canDownload)',
    );
    const metadataResponse = await fetchFn(metadataUrl.toString(), { method: 'GET', headers });
    if (!metadataResponse.ok) {
      throw new Error(`Google Drive could not inspect a selected item (HTTP ${metadataResponse.status})`);
    }

    const metadata = (await metadataResponse.json()) as {
      id: string;
      name?: string;
      mimeType?: string;
      capabilities?: { canListChildren?: boolean; canDownload?: boolean };
    };
    const item: GoogleDrivePickerItem = {
      id: metadata.id,
      name: metadata.name ?? '(unnamed item)',
      mimeType: metadata.mimeType ?? 'application/octet-stream',
      canListChildren: metadata.capabilities?.canListChildren,
      canDownload: metadata.capabilities?.canDownload,
    };

    if (item.mimeType === FOLDER_MIME && item.canListChildren) {
      let pageToken: string | undefined;
      let visibleChildren = 0;
      let visibleFolders = 0;
      let visibleDownloadableFiles = 0;
      do {
        const listUrl = new URL(FILES_ENDPOINT);
        listUrl.searchParams.set(
          'q',
          `'${escapeDriveLiteral(id)}' in parents and trashed = false`,
        );
        listUrl.searchParams.set(
          'fields',
          'nextPageToken,files(id,name,mimeType,capabilities(canDownload))',
        );
        listUrl.searchParams.set('pageSize', '1000');
        listUrl.searchParams.set('supportsAllDrives', 'true');
        listUrl.searchParams.set('includeItemsFromAllDrives', 'true');
        if (pageToken) listUrl.searchParams.set('pageToken', pageToken);

        const childrenResponse = await fetchFn(listUrl.toString(), { method: 'GET', headers });
        if (!childrenResponse.ok) {
          throw new Error(
            `Google Drive could not list a selected folder's contents (HTTP ${childrenResponse.status})`,
          );
        }
        const page = (await childrenResponse.json()) as {
          files?: Array<{
            mimeType?: string;
            capabilities?: { canDownload?: boolean };
          }>;
          nextPageToken?: string;
        };
        const children = page.files ?? [];
        visibleChildren += children.length;
        visibleFolders += children.filter((child) => child.mimeType === FOLDER_MIME).length;
        visibleDownloadableFiles += children.filter(
          (child) => child.mimeType !== FOLDER_MIME && child.capabilities?.canDownload === true,
        ).length;
        pageToken = page.nextPageToken;
      } while (pageToken);
      item.visibleChildren = visibleChildren;
      item.visibleFolders = visibleFolders;
      item.visibleDownloadableFiles = visibleDownloadableFiles;
    }

    items.push(item);
  }

  return { selectedCount: ids.length, items };
};

/**
 * Launch the isolated Picker flow and inspect the explicitly selected items.
 * The newly exchanged token stays in memory for this operation only: it is not
 * written to the keychain and cannot replace the normal sync connection.
 */
export const runGoogleDrivePickerInspection =
  async (): Promise<GoogleDrivePickerInspectionReport> => {
    if (isWebAppPlatform()) {
      throw new Error('Google Drive library recovery is currently available in the native app only');
    }
    const clientId = getGoogleClientId();
    if (!clientId) throw new Error('Google Drive is not configured in this build');

    const fetchFn = resolveFetch();
    let pickedFileIds: string[] = [];
    const config = buildGoogleDrivePickerOAuthConfig(clientId, DRIVE_FILE_SCOPE, (ids) => {
      pickedFileIds = ids;
    });
    const tokens = await resolveOAuthRunner()(config, fetchFn);

    return inspectGoogleDrivePickerSelection(pickedFileIds, tokens.accessToken, fetchFn);
  };
