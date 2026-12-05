import clsx from 'clsx';
import React, { useState } from 'react';
import { useEnv } from '@/context/EnvContext';
import { useTranslation } from '@/hooks/useTranslation';
import { isWebAppPlatform } from '@/services/environment';
import { useSettingsStore } from '@/store/settingsStore';
import { eventDispatcher } from '@/utils/event';
import {
  runGoogleDriveConnect,
  runGoogleDriveDisconnect,
  runGoogleDrivePickerInspection,
} from '@/services/sync/providers/gdrive/googleDriveConnect';
import { hasValidWebDriveToken } from '@/services/sync/providers/gdrive/auth/webTokenStore';
import { Tips } from '../primitives';
import FileSyncForm from './FileSyncForm';
import { persistCloudProviderEnabled } from './cloudSync';

const disconnectButtonClass = clsx(
  'eink-bordered',
  'h-10 rounded-lg px-4 text-sm font-medium',
  'text-error hover:bg-error/10',
  'transition-colors duration-150',
  'focus-visible:ring-error/40 focus-visible:outline-hidden focus-visible:ring-2',
);

const primaryButtonClass = clsx(
  'btn btn-contrast',
  'h-10 min-h-10 rounded-lg border-0 px-5 text-sm font-medium',
  'focus-visible:ring-base-content/40 focus-visible:outline-hidden focus-visible:ring-2',
);

/**
 * Google Drive provider panel, embedded in the Integrations Google Drive
 * sub-page (which owns the header). Three states:
 *
 * - **Active** (`googleDrive.enabled`): the shared {@link FileSyncForm} controls
 *   + Disconnect (which clears the keychain token — a full teardown).
 * - **Configured but inactive** (a token exists — `accountLabel` is set — but
 *   Drive itself is switched off): "Use Google Drive" re-activates it WITHOUT
 *   a fresh sign-in, so switching back is frictionless; Disconnect tears it down.
 * - **Not connected**: the OAuth Connect button.
 *
 * Activating turns Drive on; every other provider is left exactly as it was
 * (#5062).
 */
const GoogleDriveForm: React.FC = () => {
  const _ = useTranslation();
  const { settings, setSettings, saveSettings } = useSettingsStore();
  const { envConfig } = useEnv();

  const stored = settings.googleDrive;
  const isActive = !!stored?.enabled;
  const isConfigured = !!stored?.accountLabel;
  const [isConnecting, setIsConnecting] = useState(false);
  const [isInspectingLibrary, setIsInspectingLibrary] = useState(false);
  const [inspectionSummary, setInspectionSummary] = useState<string | null>(null);

  // On web the access token is short-lived (no refresh token) and lives in
  // sessionStorage, so an active connection can sit with an expired/absent
  // token. When that happens, swap Disconnect → Reconnect and disable Sync now;
  // the user-facing "session expired" notice is a one-time toast in the reader
  // (see useFileSync), not a hint here.
  const sessionExpired = isActive && isWebAppPlatform() && !hasValidWebDriveToken();

  const persistGDrive = async (patch: Partial<typeof stored>) => {
    const latest = useSettingsStore.getState().settings;
    const next = { ...latest, googleDrive: { ...latest.googleDrive, ...patch } };
    setSettings(next);
    await saveSettings(envConfig, next);
  };

  // Switch Drive on, optionally stamping a freshly-resolved account label.
  // Every other provider is left untouched (#5062).
  const activate = async (accountLabel?: string) => {
    await persistCloudProviderEnabled(envConfig, 'gdrive', true, (s) =>
      accountLabel === undefined ? s : { ...s, googleDrive: { ...s.googleDrive, accountLabel } },
    );
  };

  const handleInspectOldLibrary = async () => {
    if (isInspectingLibrary) return;
    setIsInspectingLibrary(true);
    setInspectionSummary(null);
    try {
      const report = await runGoogleDrivePickerInspection();
      const folders = report.items.filter(
        (item) => item.mimeType === 'application/vnd.google-apps.folder',
      );
      const files = report.items.filter(
        (item) => item.mimeType !== 'application/vnd.google-apps.folder',
      );
      const downloadableFiles = files.filter((item) => item.canDownload === true).length;
      const folderDetails = folders.map((folder) => {
        if (folder.canListChildren !== true) {
          return `${folder.name}: folder visible, listing permission not confirmed`;
        }
        if (folder.visibleChildren === 0) {
          return `${folder.name}: no child items visible to this app`;
        }
        return `${folder.name}: ${folder.visibleChildren} child item(s) visible (${folder.visibleDownloadableFiles ?? 0} downloadable file(s), ${folder.visibleFolders ?? 0} subfolder(s))`;
      });
      const details = [
        `Picker selected ${report.selectedCount} item(s): ${folders.length} folder(s) and ${files.length} file(s).`,
        `${downloadableFiles} selected file(s) report download capability.`,
        ...folderDetails,
        'This inspection only reads metadata. Google grants this app access to the items you selected; no file contents were copied, moved, renamed, or deleted.',
      ];
      if (folders.some((folder) => folder.canListChildren !== true || folder.visibleChildren === 0)) {
        details.push(
          'A folder appearing here does not prove its books are accessible. The next recovery step may require selecting the book files individually.',
        );
      }
      setInspectionSummary(details.join(' '));
      eventDispatcher.dispatch('toast', {
        type: 'info',
        message: _('Google Drive access checked'),
      });
    } catch (e) {
      console.warn('[gdrive] Picker inspection failed', e);
      setInspectionSummary(
        e instanceof Error ? e.message : _('Could not inspect the selected Google Drive items'),
      );
      eventDispatcher.dispatch('toast', {
        type: 'error',
        message: _('Could not inspect the selected Google Drive items'),
      });
    } finally {
      setIsInspectingLibrary(false);
    }
  };

  const recoveryButton = isWebAppPlatform() ? null : (
    <button
      type='button'
      onClick={handleInspectOldLibrary}
      disabled={isInspectingLibrary}
      className={clsx(primaryButtonClass, isInspectingLibrary && 'opacity-60')}
    >
      {isInspectingLibrary ? (
        <>
          <span className='loading loading-spinner loading-sm' />
          {_('Checking Drive access…')}
        </>
      ) : (
        _('Find old library')
      )}
    </button>
  );

  const handleConnect = async () => {
    if (isConnecting) return;
    setIsConnecting(true);
    try {
      const { accountLabel } = await runGoogleDriveConnect();
      // Only mark connected after the token persisted (runGoogleDriveConnect
      // throws if the keychain save fails).
      await activate(accountLabel ?? undefined);
      eventDispatcher.dispatch('toast', { type: 'info', message: _('Connected') });
    } catch (e) {
      console.warn('[gdrive] connect failed', e);
      eventDispatcher.dispatch('toast', { type: 'error', message: _('Failed to connect') });
    } finally {
      setIsConnecting(false);
    }
  };

  const handleActivate = async () => {
    await activate();
    eventDispatcher.dispatch('toast', { type: 'info', message: _('Connected') });
  };

  const handleDisconnect = async () => {
    await runGoogleDriveDisconnect();
    // Switch Drive off and clear its account label (a full teardown). Other
    // providers keep syncing.
    await persistCloudProviderEnabled(envConfig, 'gdrive', false, (s) => ({
      ...s,
      googleDrive: { ...s.googleDrive, accountLabel: undefined },
    }));
    eventDispatcher.dispatch('toast', { type: 'info', message: _('Disconnected') });
  };

  if (isActive) {
    return (
      <div className='space-y-5'>
        <FileSyncForm
          kind='gdrive'
          stored={stored}
          persist={persistGDrive}
          syncNowDisabled={sessionExpired}
        />
        {inspectionSummary && (
          <Tips>
            <li>{inspectionSummary}</li>
          </Tips>
        )}
        <div className='flex justify-end gap-2'>
          {recoveryButton}
          {sessionExpired ? (
            <button
              type='button'
              onClick={handleConnect}
              disabled={isConnecting}
              className={clsx(primaryButtonClass, isConnecting && 'opacity-60')}
            >
              {isConnecting ? (
                <>
                  <span className='loading loading-spinner loading-sm' />
                  {_('Waiting for sign-in…')}
                </>
              ) : (
                _('Reconnect')
              )}
            </button>
          ) : (
            <button type='button' onClick={handleDisconnect} className={disconnectButtonClass}>
              {_('Disconnect')}
            </button>
          )}
        </div>
      </div>
    );
  }

  if (isConfigured) {
    return (
      <div className='space-y-5'>
        {inspectionSummary && (
          <Tips>
            <li>{inspectionSummary}</li>
          </Tips>
        )}
        <div className='flex justify-end gap-2'>
          {recoveryButton}
          <button type='button' onClick={handleDisconnect} className={disconnectButtonClass}>
            {_('Disconnect')}
          </button>
          <button type='button' onClick={handleActivate} className={primaryButtonClass}>
            {_('Use Google Drive')}
          </button>
        </div>
        <Tips>
          <li>
            {_('Connected as {{account}}. Turn {{provider}} on to start syncing.', {
              account: stored.accountLabel,
              provider: 'Google Drive',
            })}
          </li>
        </Tips>
      </div>
    );
  }

  return (
    <div className='space-y-5'>
      {inspectionSummary && (
        <Tips>
          <li>{inspectionSummary}</li>
        </Tips>
      )}
      <div className='flex justify-end gap-2 pt-1'>
        {recoveryButton}
        <button
          type='button'
          onClick={handleConnect}
          disabled={isConnecting}
          className={clsx(primaryButtonClass, isConnecting && 'opacity-60')}
        >
          {isConnecting ? (
            <>
              <span className='loading loading-spinner loading-sm' />
              {_('Waiting for sign-in…')}
            </>
          ) : (
            _('Connect')
          )}
        </button>
      </div>
      <Tips>
        <li>{_('Sign-in opens in your browser.')}</li>
        <li>{_('Readest accesses files it creates or that you explicitly select for it.')}</li>
        <li>{_('Finding an old library grants access only to selected items and checks their metadata without changing file contents.')}</li>
      </Tips>
    </div>
  );
};

export default GoogleDriveForm;
