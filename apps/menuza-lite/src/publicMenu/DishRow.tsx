import { memo } from 'react';
import { FoodMark } from '../components/FoodMark';
import type { Language, PublicItem } from '../types';
import { localized, localizedLang } from '../utils/localized';
import { formatInr } from '../utils/money';
import { MenuImage } from './MenuImage';
import { QuantityControl } from './QuantityControl';
import { STRINGS } from './strings';

interface Props {
  item: PublicItem;
  language: Language;
  quantity: number;
  onOpen: (id: string) => void;
  onChange: (id: string, by: number) => void;
}

/** One line of the menu, in both the list and the book. Memoised: a cart tap redraws one dish, not all of them. */
export const DishRow = memo(function DishRow({ item, language, quantity, onOpen, onChange }: Props) {
  const t = STRINGS[language];
  const name = localized(language, item.nameEn, item.nameTa);
  const description = localized(language, item.descriptionEn, item.descriptionTa);
  return (
    <li className={`pm-dish ${item.available ? '' : 'pm-dish-off'}`}>
      <div className="pm-dish-text">
        <FoodMark type={item.foodType} language={language} />
        <h3 lang={localizedLang(language, item.nameTa)}>
          <button type="button" className="pm-dish-open" aria-haspopup="dialog" onClick={() => onOpen(item.id)}>{name}</button>
        </h3>
        {description && <p lang={localizedLang(language, item.descriptionTa)}>{description}</p>}
      </div>
      <div className="pm-dish-side">
        <strong className="pm-price">{formatInr(item.price)}</strong>
        <MenuImage path={item.imagePath} width={116} height={87} className="pm-dish-photo" />
        {item.available
          ? <QuantityControl id={item.id} name={name} quantity={quantity} onChange={onChange} t={t} />
          : <span className="pm-sold-out">{t.soldOut}</span>}
      </div>
    </li>
  );
});
