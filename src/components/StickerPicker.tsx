import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { Sheet, busy } from './ui';
import { useStickerCollections, useStickers } from '../db/hooks';
import { ART_STICKERS, EMOJI_SET } from '../stickers/builtin';
import { artSticker, emojiSticker, fromSticker, type PickedSticker } from '../stickers/library';
import { useAssetUrl } from '../lib/assets';
import { toast } from '../store/app';
import { t } from '../i18n';
import type { Sticker } from '../types';

export function StickerThumb({ sticker, onClick, selected }: { sticker: Sticker; onClick?: () => void; selected?: boolean }) {
  const url = useAssetUrl(sticker.assetId);
  return (
    <button className={`sticker-thumb ${selected ? 'on' : ''}`} onClick={onClick} title={sticker.name} data-testid="sticker-thumb" data-name={sticker.name}>
      {url && <img src={url} alt={sticker.name} draggable={false} />}
    </button>
  );
}

const svgUrl = (svg: string) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

/** Pick from your own stickers, KLAD art or emoji. */
export function StickerPicker({ open, onClose, onPick }: { open: boolean; onClose: () => void; onPick: (s: PickedSticker) => void }) {
  const nav = useNavigate();
  const [tab, setTab] = useState<'mine' | 'art' | 'emoji'>('mine');
  const [col, setCol] = useState<string | 'all'>('all');
  const collections = useStickerCollections() ?? [];
  const mine = useStickers(col === 'all' ? 'all' : col) ?? [];
  const pick = async (make: () => Promise<PickedSticker>) => {
    busy.start(t('Adding sticker…'));
    try {
      onPick(await make());
    } catch (e) {
      toast((e as Error).message, 'error');
    } finally {
      busy.stop();
    }
  };
  return (
    <Sheet open={open} onClose={onClose} title={t('Stickers')} testId="sticker-picker">
      <div className="chips" style={{ marginBottom: 12 }}>
        <button className={`chip ${tab === 'mine' ? 'on' : ''}`} onClick={() => setTab('mine')}>
          {t('My stickers')}
        </button>
        <button className={`chip ${tab === 'art' ? 'on' : ''}`} onClick={() => setTab('art')} data-testid="picker-art">
          {t('KLAD art')}
        </button>
        <button className={`chip ${tab === 'emoji' ? 'on' : ''}`} onClick={() => setTab('emoji')}>
          {t('Emoji')}
        </button>
      </div>
      {tab === 'mine' && (
        <>
          {collections.length > 0 && (
            <div className="chips scroll" style={{ marginBottom: 12 }}>
              <button className={`chip ${col === 'all' ? 'on' : ''}`} onClick={() => setCol('all')}>
                {t('All')}
              </button>
              {collections.map((c) => (
                <button key={c.id} className={`chip ${col === c.id ? 'on' : ''}`} onClick={() => setCol(c.id)}>
                  {c.emoji} {c.name}
                </button>
              ))}
            </div>
          )}
          <div className="sticker-grid">
            <button
              className="sticker-thumb make"
              onClick={() => {
                onClose();
                nav('/studio/new');
              }}
            >
              <Plus size={24} />
              <span className="xs bold">{t('Make new')}</span>
            </button>
            {mine.map((s) => (
              <StickerThumb key={s.id} sticker={s} onClick={() => onPick(fromSticker(s))} />
            ))}
          </div>
          {mine.length === 0 && <p className="small muted" style={{ marginTop: 10 }}>{t('Your saved stickers appear here. Make one in KLAD Studio, or use KLAD art and emoji.')}</p>}
        </>
      )}
      {tab === 'art' && (
        <div className="sticker-grid">
          {ART_STICKERS.map((a) => (
            <button key={a.id} className="sticker-thumb" title={a.name} onClick={() => pick(() => artSticker(a.id))} data-testid={`art-${a.id}`}>
              <img src={svgUrl(a.svg)} alt={a.name} />
            </button>
          ))}
        </div>
      )}
      {tab === 'emoji' && (
        <div className="emoji-grid">
          {EMOJI_SET.map((e) => (
            <button key={e} onClick={() => pick(() => emojiSticker(e))}>
              {e}
            </button>
          ))}
        </div>
      )}
    </Sheet>
  );
}
