import { useEffect, useState } from 'react';
import { CloudCheck, Loader2, TriangleAlert } from 'lucide-react';
import { onSaveStatus, type SaveStatus } from '../db/autosave';
import { t } from '../i18n';

export function SaveBadge() {
  const [s, setS] = useState<SaveStatus>('idle');
  useEffect(() => onSaveStatus(setS), []);
  return (
    <span className={`save-badge ${s}`} data-testid="save-status" data-status={s} aria-live="polite">
      {s === 'saving' || s === 'pending' ? <Loader2 size={15} className="spin" /> : s === 'error' ? <TriangleAlert size={15} /> : <CloudCheck size={15} />}
      <span>{s === 'saving' || s === 'pending' ? t('Saving…') : s === 'error' ? t('Retrying…') : t('Saved')}</span>
    </span>
  );
}
