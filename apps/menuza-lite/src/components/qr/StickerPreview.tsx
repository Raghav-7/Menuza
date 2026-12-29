import { useEffect, useRef } from 'react';
import { drawSticker, loadStickerFonts, type Sticker, type StickerLook } from '../../utils/sticker';

/** The same drawing as in the printed file. */
export function StickerPreview({ sticker, look }: { sticker: Sticker; look: StickerLook }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { url, name, table } = sticker;
  const { design, theme, deep, logo } = look;
  useEffect(() => {
    let current = true;
    void loadStickerFonts(name).catch(() => undefined).then(() => {
      const context = canvas.current?.getContext('2d');
      if (current && context) drawSticker(context, { url, name, table }, { design, theme, deep, logo }, context.canvas.width);
    });
    return () => { current = false; };
  }, [url, name, table, design, theme, deep, logo]);
  return <canvas ref={canvas} className="sticker-preview" width={720} height={1020} role="img" aria-label={`QR code for ${name}, ${table ? `Table ${table}` : 'whole restaurant'}`} />;
}
