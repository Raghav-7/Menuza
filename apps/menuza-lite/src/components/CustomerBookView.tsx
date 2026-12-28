import React, { useState, useRef } from 'react';
import { Language, MenuItem, MenuzaState } from '../types';
import { Modal } from './Modal';

interface Props {
  state: MenuzaState;
  language: Language;
  setLanguage: (l: Language) => void;
  selectedFoods: Record<number, number>;
  setSelectedFoods: React.Dispatch<React.SetStateAction<Record<number, number>>>;
}

export const CustomerBookView: React.FC<Props> = ({
  state,
  language,
  setLanguage,
  selectedFoods,
  setSelectedFoods
}) => {
  const [bookPage, setBookPage] = useState(0);
  const [vegOnly, setVegOnly] = useState(false);
  const [showSelection, setShowSelection] = useState(false);
  const [detailItem, setDetailItem] = useState<MenuItem | null>(null);
  const touchStartX = useRef(0);

  const label = (x: { en: string; ta?: string }) => (language === 'ta' ? x.ta || x.en : x.en);
  const selCount = Object.values(selectedFoods).reduce((a, b) => a + b, 0);

  const addFood = (id: number) => {
    setSelectedFoods((prev) => ({ ...prev, [id]: (prev[id] || 0) + 1 }));
  };

  const updateQty = (id: number, delta: number) => {
    setSelectedFoods((prev) => {
      const next = Math.max(0, (prev[id] || 0) + delta);
      const copy = { ...prev };
      if (next === 0) delete copy[id];
      else copy[id] = next;
      return copy;
    });
  };

  const totalPages = 2 + state.categories.length; // Cover + categories + Combos/Review
  const flipBy = (delta: number) => setBookPage((p) => Math.max(0, Math.min(totalPages - 1, p + delta)));

  if (showSelection) {
    const rows = Object.entries(selectedFoods)
      .map(([id, qty]) => ({ item: state.items.find((i) => i.id === Number(id)), qty }))
      .filter((r): r is { item: MenuItem; qty: number } => Boolean(r.item));
    const totalPrice = rows.reduce((s, r) => s + r.item.price * r.qty, 0);
    const totalCal = rows.reduce((s, r) => s + (r.item.calories || 0) * r.qty, 0);
    const waText = encodeURIComponent(
      `Hi ${state.profile.name}, I'd like to inquire/order:\n` +
        rows.map((r) => `- ${r.item.en} x${r.qty} (₹${r.item.price * r.qty})`).join('\n') +
        `\nTotal: ₹${totalPrice}`
    );

    return (
      <div className="mobile-device">
        <div className="mobile-status"><span>9:41 AM</span><span>menuza.in/m/marina-spice</span><span>4G</span></div>
        <div className="mobile-topbar">
          <button onClick={() => setShowSelection(false)}>&larr; Back to Book</button>
          <strong>Selection ({selCount})</strong>
        </div>
        <div style={{ padding: 16 }}>
          {rows.length ? (
            <>
              {rows.map(({ item, qty }) => (
                <div className="book-item" key={item.id}>
                  <div>
                    <strong>{label(item)}</strong>
                    <div className="muted" style={{ fontSize: 12 }}>₹{item.price} &bull; {item.calories ?? '—'} kcal</div>
                  </div>
                  <div className="actions" style={{ alignItems: 'center' }}>
                    <button onClick={() => updateQty(item.id, -1)}>−</button>
                    <strong>{qty}</strong>
                    <button onClick={() => updateQty(item.id, 1)}>+</button>
                  </div>
                </div>
              ))}
              <div style={{ margin: '14px 0', padding: 12, background: '#eef9f6', borderRadius: 10, display: 'flex', justifyContent: 'space-between' }}>
                <span>Total ({totalCal} kcal)</span>
                <strong>₹{totalPrice}</strong>
              </div>
              <a href={`https://wa.me/${state.profile.whatsapp}?text=${waText}`} target="_blank" rel="noopener noreferrer">
                <button className="primary" style={{ width: '100%' }}>Send Selection on WhatsApp</button>
              </a>
            </>
          ) : (
            <p className="empty">No dishes selected yet.</p>
          )}
        </div>
      </div>
    );
  }

  const bookmarkTitles = [
    language === 'ta' ? 'முகப்பு' : 'Cover',
    ...state.categories.map((c) => label(c)),
    language === 'ta' ? 'சலுகைகள்' : 'Combos'
  ];

  return (
    <>
      <div className="mobile-device">
        <div className="mobile-status">
          <span>9:41 AM</span>
          <span>menuza.in/m/marina-spice</span>
          <span>4G</span>
        </div>
        <div className="mobile-topbar">
          <div style={{ display: 'flex', gap: 4 }}>
            <button className={language === 'en' ? 'primary' : ''} onClick={() => setLanguage('en')}>EN</button>
            <button className={language === 'ta' ? 'primary' : ''} onClick={() => setLanguage('ta')}>தமிழ்</button>
            <button className={vegOnly ? 'primary' : ''} onClick={() => setVegOnly((v) => !v)}>Veg</button>
          </div>
          <button className="primary" onClick={() => setShowSelection(true)}>Selection ({selCount})</button>
        </div>

        <div className="book-stage">
          <div className="book-bookmarks">
            {bookmarkTitles.map((t, idx) => (
              <button
                key={idx}
                className={`bookmark-btn ${idx === bookPage ? 'active' : ''}`}
                onClick={() => setBookPage(idx)}
              >
                {t}
              </button>
            ))}
          </div>

          <div
            className="book-viewport"
            onTouchStart={(e) => { touchStartX.current = e.changedTouches[0].screenX; }}
            onTouchEnd={(e) => {
              const diff = e.changedTouches[0].screenX - touchStartX.current;
              if (Math.abs(diff) > 45) flipBy(diff < 0 ? 1 : -1);
            }}
          >
            <div className="book-stack">
              {/* Cover Page (0) */}
              <div
                className={`book-page ${0 < bookPage ? 'flipped' : ''}`}
                style={{ zIndex: 0 < bookPage ? 1 : totalPages + 10 }}
              >
                <div className="page-face book-cover" style={{ background: `linear-gradient(145deg, #102c35 0%, ${state.branding.color} 100%)` }}>
                  <div className="cover-frame">
                    <div style={{ fontSize: 11, letterSpacing: '0.18em', opacity: 0.85 }}>
                      {language === 'ta' ? 'டிஜிட்டல் மெனு புத்தகம்' : 'DIGITAL MENU BOOK'}
                    </div>
                    <div>
                      <div className="cover-crest" style={{ margin: '0 auto 14px' }}>◈</div>
                      <h2 style={{ margin: 0, fontSize: 24 }}>{state.branding.title}</h2>
                      <p style={{ margin: '8px 0 0', fontSize: 13, opacity: 0.9 }}>{state.branding.tagline}</p>
                    </div>
                    <div style={{ width: '100%' }}>
                      <div style={{ fontSize: 11.5, opacity: 0.8, marginBottom: 12 }}>{state.profile.address}</div>
                      <button
                        className="primary"
                        style={{ background: '#fff', color: '#102c35', borderColor: '#fff', width: '100%', fontWeight: 750 }}
                        onClick={() => flipBy(1)}
                      >
                        {language === 'ta' ? 'மெனுவை திறக்கவும் →' : 'Open Menu Book →'}
                      </button>
                    </div>
                  </div>
                </div>
                <div className="page-face page-back">
                  <div><strong>{state.branding.title}</strong><p style={{ fontSize: 12 }}>{state.profile.hours}</p></div>
                </div>
              </div>

              {/* Category Pages (1..N) */}
              {state.categories.map((cat, idx) => {
                const pageIdx = idx + 1;
                const flipped = pageIdx < bookPage;
                const items = state.items.filter((i) => i.category === cat.id && (!vegOnly || i.diet === 'Veg'));
                return (
                  <div
                    key={cat.id}
                    className={`book-page ${flipped ? 'flipped' : ''}`}
                    style={{ zIndex: flipped ? pageIdx + 1 : totalPages - pageIdx + 10 }}
                  >
                    <div className="page-face page-front">
                      <div className="page-head">
                        <h3>{label(cat)}</h3>
                        <span className="pill">{items.length}</span>
                      </div>
                      <div className="page-body">
                        {items.length ? items.map((i) => (
                          <div className={`book-item ${i.available ? '' : 'sold'}`} key={i.id}>
                            <div style={{ flex: 1 }}>
                              <div style={{ fontWeight: 700, fontSize: 14 }}>{label(i)}</div>
                              <div style={{ fontSize: 11.5, color: '#6b6456', marginTop: 2 }}>
                                {language === 'ta' ? i.descriptionTa || i.description : i.description}
                              </div>
                              <div style={{ fontSize: 11, color: '#7c7465', marginTop: 3 }}>
                                {i.diet}{i.calories ? ` · ${i.calories} kcal` : ''}{i.available ? '' : ' · Sold out'}
                              </div>
                              <div style={{ display: 'flex', gap: 10, alignItems: 'center', marginTop: 6 }}>
                                <button className="add-food" disabled={!i.available} onClick={() => addFood(i.id)}>
                                  ＋ {language === 'ta' ? 'சேர்க்க' : 'Add'}
                                </button>
                                <button className="food-details-btn" onClick={() => setDetailItem(i)}>
                                  {language === 'ta' ? 'விவரங்கள்' : 'Nutrition →'}
                                </button>
                              </div>
                            </div>
                            <strong style={{ fontSize: 14.5, color: '#0c8a78' }}>₹{i.price}</strong>
                          </div>
                        )) : <p className="empty">No matching items</p>}
                      </div>
                      <div className="page-foot">
                        <span>{state.branding.title}</span>
                        <span style={{ cursor: 'pointer', color: '#0c8a78', fontWeight: 700 }} onClick={() => flipBy(1)}>
                          {language === 'ta' ? 'அடுத்த பக்கம் →' : 'Turn page →'}
                        </span>
                      </div>
                    </div>
                    <div className="page-face page-back"><div><strong>{label(cat)}</strong></div></div>
                  </div>
                );
              })}

              {/* Back Page (Combos & Google Review) */}
              <div
                className={`book-page ${totalPages - 1 < bookPage ? 'flipped' : ''}`}
                style={{ zIndex: totalPages - 1 < bookPage ? totalPages : 11 }}
              >
                <div className="page-face page-front">
                  <div className="page-head">
                    <h3>{language === 'ta' ? 'சலுகைகள் & விமர்சனம்' : 'Combos & Review'}</h3>
                    <span className="pill">★</span>
                  </div>
                  <div className="page-body">
                    {state.combos.map((c) => {
                      const dishes = c.items.map((id) => state.items.find((i) => i.id === id)).filter(Boolean) as MenuItem[];
                      const cost = dishes.reduce((v, i) => v + i.price, 0);
                      return (
                        <div key={c.id} style={{ padding: 12, border: '1px solid #dceae5', borderRadius: 10, marginBottom: 10, background: '#fff' }}>
                          <strong>{c.name}</strong>
                          <p style={{ fontSize: 12, margin: '4px 0 8px' }}>{dishes.map((d) => label(d)).join(' + ')}</p>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                            <strong>₹{Math.round(cost * (1 - c.discount / 100))} ({c.discount}% off)</strong>
                            <button className="primary" style={{ padding: '5px 10px', fontSize: 12 }} onClick={() => dishes.forEach((d) => addFood(d.id))}>Add</button>
                          </div>
                        </div>
                      );
                    })}
                    <div style={{ marginTop: 14, padding: 12, background: '#eef9f6', borderRadius: 10, textAlign: 'center', fontSize: 12.5 }}>
                      <div style={{ marginBottom: 6 }}>Enjoyed our food?</div>
                      <a href={state.profile.googleReviewUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#0c8a78', fontWeight: 700 }}>
                        ★ Leave us a Google Review
                      </a>
                    </div>
                  </div>
                  <div className="page-foot">
                    <span style={{ cursor: 'pointer' }} onClick={() => flipBy(-1)}>← Prev</span>
                    <button className="primary" style={{ padding: '5px 10px', fontSize: 11.5 }} onClick={() => setShowSelection(true)}>
                      View Selection &rarr;
                    </button>
                  </div>
                </div>
                <div className="page-face page-back"><div><strong>Thank you!</strong></div></div>
              </div>
            </div>
          </div>

          <div className="book-controls">
            <button onClick={() => flipBy(-1)} style={{ padding: '7px 11px', fontSize: 12 }}>&larr; Prev</button>
            <span className="muted" style={{ fontSize: 12, fontWeight: 650 }}>Page {bookPage + 1} of {totalPages}</span>
            <button className="primary" onClick={() => flipBy(1)} style={{ padding: '7px 11px', fontSize: 12 }}>Next &rarr;</button>
          </div>
        </div>
      </div>

      {detailItem && (
        <Modal title={detailItem.en} onClose={() => setDetailItem(null)}>
          <p>{detailItem.description}</p>
          <p><strong>Ingredients:</strong> {detailItem.ingredients || 'Not provided'}</p>
          <p><strong>Allergens:</strong> {detailItem.allergens || 'Not provided'}</p>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 8, marginTop: 12 }}>
            <div><small className="muted">Calories</small><div><strong>{detailItem.calories ?? '—'} kcal</strong></div></div>
            <div><small className="muted">Protein</small><div><strong>{detailItem.protein ?? '—'} g</strong></div></div>
            <div><small className="muted">Carbs</small><div><strong>{detailItem.carbs ?? '—'} g</strong></div></div>
          </div>
        </Modal>
      )}
    </>
  );
};
