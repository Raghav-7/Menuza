import type { Theme } from '../../types';

const THEMES: { value: Theme; name: string; colour: string }[] = [
  { value: 'teal', name: 'Classic Teal', colour: '#087969' },
  { value: 'coffee', name: 'Filter Coffee', colour: '#6b3f22' },
  { value: 'leaf', name: 'Banana Leaf', colour: '#2f6b2f' },
  { value: 'chilli', name: 'Red Chilli', colour: '#a32a1c' },
];

export function ThemePicker({ value, onChange }: { value: Theme; onChange: (theme: Theme) => void }) {
  return (
    <fieldset className="plain-fieldset">
      <legend className="field-label">Menu colour</legend>
      <div className="choices theme-choices">
        {THEMES.map((theme) => (
          <label key={theme.value} className="choice">
            <input type="radio" name="theme" checked={value === theme.value} onChange={() => onChange(theme.value)} />
            <span className="theme-swatch" style={{ background: theme.colour }} aria-hidden="true" />
            <span>{theme.name}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
