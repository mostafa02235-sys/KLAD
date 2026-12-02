import { Capacitor } from '@capacitor/core';
import { Haptics, ImpactStyle, NotificationType } from '@capacitor/haptics';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import { blobToDataUrl } from '../db/backup';

export const isNative = () => Capacitor.isNativePlatform();

let hapticsOn = true;
export function setHapticsEnabled(v: boolean) {
  hapticsOn = v;
}

export function tap(style: 'light' | 'medium' | 'heavy' = 'light') {
  if (!hapticsOn) return;
  if (isNative()) {
    void Haptics.impact({ style: style === 'light' ? ImpactStyle.Light : style === 'medium' ? ImpactStyle.Medium : ImpactStyle.Heavy }).catch(() => {});
  } else if (navigator.vibrate) {
    try {
      navigator.vibrate(style === 'light' ? 6 : 12);
    } catch {
      /* ignore */
    }
  }
}

export function success() {
  if (!hapticsOn) return;
  if (isNative()) void Haptics.notification({ type: NotificationType.Success }).catch(() => {});
}

export function safeFileName(name: string): string {
  return (name.replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim() || 'KLAD').slice(0, 80);
}

/**
 * Save a generated file. On Android it is written to the app cache and the
 * system share sheet opens (save to Files/Drive, send, print via a viewer…).
 * In a browser it downloads.
 */
export async function deliverFile(blob: Blob, fileName: string, opts: { share?: boolean; title?: string } = {}): Promise<'shared' | 'downloaded' | 'saved'> {
  const name = safeFileName(fileName.replace(/\.[a-z0-9]+$/i, '')) + (fileName.match(/\.[a-z0-9]+$/i)?.[0] ?? '');
  if (isNative()) {
    const dataUrl = await blobToDataUrl(blob);
    const base64 = dataUrl.split(',')[1];
    const res = await Filesystem.writeFile({ path: name, data: base64, directory: Directory.Cache });
    try {
      await Share.share({ title: opts.title ?? name, files: [res.uri], dialogTitle: opts.title ?? 'Share from KLAD' });
      return 'shared';
    } catch (e) {
      // user dismissed the sheet — still also keep a copy in Documents
      if (String(e).toLowerCase().includes('cancel')) return 'saved';
      await Filesystem.writeFile({ path: `KLAD/${name}`, data: base64, directory: Directory.Documents, recursive: true });
      return 'saved';
    }
  }
  if (opts.share && navigator.canShare) {
    const file = new File([blob], name, { type: blob.type });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: opts.title ?? name });
        return 'shared';
      } catch {
        /* fall back to download */
      }
    }
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  return 'downloaded';
}

/** Printing is available in browsers; Android WebView has no print dialog, so we share the PDF instead. */
export const canPrint = () => !isNative() && typeof window.print === 'function';
