import type { Theme } from '../../types';
import { isColour, menuColours } from '../../utils/colour';

const THEMES: { value: Theme; name: string; colour: string }[] = [
  { value: 'teal', name: 'Classic Teal', colour: '#087969' },
  { value: 'coffee', name: 'Filter Coffee', colour: '#6b3f22' },
  { value: 'leaf', name: 'Banana Leaf', colour: '#2f6b2f' },
  { value: 'chilli', name: 'Red Chilli', colour: '#a32a1c' },
];

interface Props { theme: Theme; brandColor: string | null; onChange: (change: { theme?: Theme; brandColor: string | null }) => void }

export function ThemePicker({ theme, brandColor, onChange }: Props) {
  const shown = brandColor && menuColours(brandColor).theme;
  const themeColour = THEMES.find((option) => option.value === theme)?.colour ?? '#087969';
  return (
    <fieldset className="plain-fieldset">
      <legend className="field-label">Menu colour</legend>
      <div className="choices theme-choices">
        {THEMES.map((option) => (
          <label key={option.value} className="choice">
            <input type="radio" name="theme" checked={!brandColor && theme === option.value} onChange={() => onChange({ theme: option.value, brandColor: null })} />
            <span className="theme-swatch" style={{ background: option.colour }} aria-hidden="true" />
            <span>{option.name}</span>
          </label>
        ))}
        <label className="choice">
          <input type="radio" name="theme" checked={Boolean(brandColor)} onChange={() => onChange({ brandColor: brandColor ?? themeColour })} />
          <span className="theme-swatch theme-swatch-own" style={shown ? { background: shown } : undefined} aria-hidden="true" />
          <span>Your own colour</span>
        </label>
      </div>
      {brandColor && shown && (
        <div className="own-colour">
          <label className="own-colour-input">
            <span>Choose your colour</span>
            <input type="color" value={brandColor} onChange={({ target }) => { if (isColour(target.value)) onChange({ brandColor: target.value }); }} />
          </label>
          <div className="own-colour-sample" style={{ background: menuColours(brandColor).deep }}><span style={{ background: shown }}>Your menu will look like this</span></div>
          <p className="field-hint" role="status">{shown === brandColor ? '' : 'Text in the colour you chose would be hard to read, so your menu uses this darker shade of it.'}</p>
        </div>
      )}
    </fieldset>
  );
}
