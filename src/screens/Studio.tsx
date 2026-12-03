import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, FolderInput, Pencil, Plus, Trash2, Wand2 } from 'lucide-react';
import { useStickerCollections, useStickers } from '../db/hooks';
import { createCollection, deleteCollection, deleteSticker, moveSticker, renameSticker, updateCollection } from '../db/stickers';
import { StickerThumb } from '../components/StickerPicker';
import { EmptyState, Sheet, confirmDialog, promptDialog } from '../components/ui';
import { Mascot } from '../components/Brand';
import { useAssetUrl } from '../lib/assets';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { Sticker, StickerCollection } from '../types';

const PACK_EMOJI = ['✨', '🌸', '⭐', '📚', '🎨', '🐱', '🍓', '🌈', '💌', '🔥'];

function StickerSheet({ sticker, collections, onClose }: { sticker: Sticker | null; collections: StickerCollection[]; onClose: () => void }) {
  const url = useAssetUrl(sticker?.assetId);
  const [moving, setMoving] = useState(false);
  if (!sticker) return null;
  return (
    <Sheet
      open
      onClose={() => {
        setMoving(false);
        onClose();
      }}
      title={sticker.name}
      testId="sticker-sheet"
    >
      <div className="checker-stage" style={{ minHeight: 180 }}>
        {url && <img src={url} alt={sticker.name} style={{ maxHeight: 200, maxWidth: '80%' }} />}
      </div>
      {moving ? (
        <div className="menu-list" style={{ marginTop: 12 }}>
          <button
            className={`menu-item ${sticker.collectionId === null ? 'sel' : ''}`}
            onClick={async () => {
              await moveSticker(sticker.id, null);
              onClose();
            }}
          >
            {t('Unsorted')}
          </button>
          {collections.map((c) => (
            <button
              key={c.id}
              className={`menu-item ${sticker.collectionId === c.id ? 'sel' : ''}`}
              onClick={async () => {
                await moveSticker(sticker.id, c.id);
                toast(t('Moved'), 'success');
                setMoving(false);
                onClose();
              }}
            >
              {c.emoji} {c.name}
            </button>
          ))}
        </div>
      ) : (
        <div className="menu-list" style={{ marginTop: 12 }}>
          <button
            className="menu-item"
            onClick={async () => {
              const n = await promptDialog(t('Rename sticker'), sticker.name);
              if (n?.trim()) await renameSticker(sticker.id, n);
              onClose();
            }}
            data-testid="rename-sticker"
          >
            <Pencil size={20} /> {t('Rename')}
          </button>
          <button className="menu-item" onClick={() => setMoving(true)}>
            <FolderInput size={20} /> {t('Move to pack')}
          </button>
          <button
            className="menu-item danger"
            onClick={async () => {
              if (await confirmDialog(t('Delete sticker?'), t('It is removed from your library. Pages that already use it keep their copy.'), { danger: true, confirm: t('Delete') })) {
                await deleteSticker(sticker.id);
                toast(t('Deleted'));
              }
              onClose();
            }}
            data-testid="delete-sticker"
          >
            <Trash2 size={20} /> {t('Delete')}
          </button>
        </div>
      )}
    </Sheet>
  );
}

export function Studio() {
  const nav = useNavigate();
  const collections = useStickerCollections() ?? [];
  const [col, setCol] = useState<string | 'all' | 'unsorted'>('all');
  const all = useStickers('all');
  const stickers = col === 'all' ? all : all?.filter((s) => (col === 'unsorted' ? s.collectionId === null : s.collectionId === col));
  const [open, setOpen] = useState<Sticker | null>(null);
  const current = collections.find((c) => c.id === col);
  const count = (id: string | null) => all?.filter((s) => s.collectionId === id).length ?? 0;

  return (
    <div className="screen no-nav studio" data-testid="studio">
      <div className="topbar">
        <button className="icon-btn" onClick={() => nav(-1)} aria-label={t('Back')}>
          <ArrowLeft size={20} />
        </button>
        <div className="title">
          <div className="xs bold studio-kicker">KLAD STUDIO</div>
          <h1 style={{ fontSize: 24 }}>{t('My stickers')}</h1>
        </div>
      </div>

      <button className="studio-hero" onClick={() => nav('/studio/new')} data-testid="studio-new">
        <span className="grow">
          <span className="hero-kicker">{t('Sticker Maker')}</span>
          <span className="qc-title" style={{ display: 'block' }}>
            {t('Turn photos, doodles and words into stickers')}
          </span>
          <span className="hero-btn" style={{ marginTop: 10, display: 'inline-flex' }}>
            <Wand2 size={16} /> {t('Make a sticker')}
          </span>
        </span>
        <Mascot size={96} mood="love" float />
      </button>

      <div className="section-head" style={{ marginTop: 22 }}>
        <h2>{t('Sticker packs')}</h2>
        <button
          className="link"
          onClick={async () => {
            const n = await promptDialog(t('New sticker pack'), '', { placeholder: t('Pack name'), confirm: t('Create') });
            if (n?.trim()) {
              const c = await createCollection(n, '#FF9A3D', PACK_EMOJI[collections.length % PACK_EMOJI.length]);
              setCol(c.id);
            }
          }}
          data-testid="studio-new-pack"
        >
          <Plus size={14} style={{ verticalAlign: -2 }} /> {t('New pack')}
        </button>
      </div>
      <div className="chips scroll" style={{ marginBottom: 14 }}>
        <button className={`chip ${col === 'all' ? 'on' : ''}`} onClick={() => setCol('all')}>
          {t('All')} · {all?.length ?? 0}
        </button>
        <button className={`chip ${col === 'unsorted' ? 'on' : ''}`} onClick={() => setCol('unsorted')}>
          {t('Unsorted')} · {count(null)}
        </button>
        {collections.map((c) => (
          <button key={c.id} className={`chip ${col === c.id ? 'on' : ''}`} onClick={() => setCol(c.id)} data-testid="pack-chip">
            {c.emoji} {c.name} · {count(c.id)}
          </button>
        ))}
      </div>
      {current && (
        <div className="row" style={{ marginBottom: 14 }}>
          <button
            className="btn sm btn-soft"
            onClick={async () => {
              const n = await promptDialog(t('Rename pack'), current.name);
              if (n?.trim()) await updateCollection(current.id, { name: n.trim() });
            }}
          >
            <Pencil size={14} /> {t('Rename')}
          </button>
          <button className="btn sm btn-soft" onClick={() => updateCollection(current.id, { emoji: PACK_EMOJI[(PACK_EMOJI.indexOf(current.emoji) + 1) % PACK_EMOJI.length] })}>
            {current.emoji} {t('Icon')}
          </button>
          <button
            className="btn sm btn-soft"
            onClick={async () => {
              if (await confirmDialog(t('Delete pack?'), t('Its stickers are kept and become unsorted.'), { danger: true, confirm: t('Delete') })) {
                await deleteCollection(current.id);
                setCol('all');
              }
            }}
          >
            <Trash2 size={14} /> {t('Delete')}
          </button>
        </div>
      )}
      {stickers && stickers.length === 0 ? (
        <EmptyState title={t('No stickers here yet')} text={t('Make your first sticker from a photo, a doodle or a word.')} mood="wow" action={<button className="btn btn-coral" onClick={() => nav('/studio/new')}>{t('Make a sticker')}</button>} />
      ) : (
        <div className="sticker-grid big" data-testid="studio-grid">
          {stickers?.map((s) => (
            <div key={s.id} className="sticker-cell">
              <StickerThumb sticker={s} onClick={() => setOpen(s)} />
              <span className="xs bold ellipsis">{s.name}</span>
            </div>
          ))}
        </div>
      )}
      <StickerSheet sticker={open} collections={collections} onClose={() => setOpen(null)} />
    </div>
  );
}
