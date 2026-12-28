import React, { useState } from 'react';
import { DietType, MenuItem, MenuzaState } from '../types';
import { tamilDict } from '../data/initialData';
import { buildQrSvg } from '../utils/qr';
import { Modal } from './Modal';

interface Props {
  section: string;
  state: MenuzaState;
  setState: React.Dispatch<React.SetStateAction<MenuzaState>>;
  notify: (msg: string) => void;
  goToCustomer: () => void;
}

export const BusinessOwnerView: React.FC<Props> = ({ section, state, setState, notify, goToCustomer }) => {
  const [search, setSearch] = useState('');
  const [editingItem, setEditingItem] = useState<Partial<MenuItem> | null>(null);
  const [taDraft, setTaDraft] = useState('');

  const openItemModal = (item?: MenuItem) => {
    setEditingItem(item || { category: state.categories[0]?.id || 1, diet: 'Veg', available: true, price: 100 });
    setTaDraft(item?.ta || '');
  };

  const handleSaveItem = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingItem) return;
    const fd = new FormData(e.currentTarget);
    const nextItem: MenuItem = {
      id: editingItem.id || Date.now(),
      category: Number(fd.get('category')),
      en: String(fd.get('en') || ''),
      ta: String(fd.get('ta') || ''),
      description: String(fd.get('description') || ''),
      descriptionTa: String(fd.get('descriptionTa') || ''),
      price: Number(fd.get('price') || 0),
      diet: (fd.get('diet') as DietType) || 'Veg',
      available: editingItem.available ?? true,
      views: editingItem.views || 0,
      ingredients: String(fd.get('ingredients') || ''),
      allergens: String(fd.get('allergens') || ''),
      calories: fd.get('calories') ? Number(fd.get('calories')) : undefined,
      protein: fd.get('protein') ? Number(fd.get('protein')) : undefined
    };

    setState((s) => ({
      ...s,
      items: editingItem.id
        ? s.items.map((x) => (x.id === editingItem.id ? nextItem : x))
        : [nextItem, ...s.items]
    }));
    setEditingItem(null);
    notify('Menu item saved');
  };

  const toggleStock = (id: number) => {
    setState((s) => ({
      ...s,
      items: s.items.map((i) => (i.id === id ? { ...i, available: !i.available } : i))
    }));
    notify('Stock updated');
  };

  return (
    <>
      {section === 'Overview' && (
        <>
          <section className="hero">
            <div>
              <div className="overline">{state.profile.name.toUpperCase()} / OWNER WORKSPACE</div>
              <h2>Your menu, beautifully managed.</h2>
              <p>Update dishes, toggle stock in 1 tap, and track real customer QR scans.</p>
            </div>
            <span className="hero-tag">● Shop active</span>
          </section>
          <div className="stats">
            <div className="stat"><small>Menu items</small><strong>{state.items.length}</strong></div>
            <div className="stat"><small>Available</small><strong>{state.items.filter((i) => i.available).length}</strong></div>
            <div className="stat"><small>Sold out</small><strong>{state.items.filter((i) => !i.available).length}</strong></div>
            <div className="stat"><small>QR scans</small><strong>1,428</strong></div>
          </div>
          <div className="banner">
            Design Locked: <strong>Classic Teal</strong> (managed by Super Admin).{' '}
            <button className="primary" style={{ marginLeft: 10, padding: '5px 10px', fontSize: 12 }} onClick={goToCustomer}>
              Preview Mobile Menu Book &rarr;
            </button>
          </div>
        </>
      )}

      {section === 'Menu Items' && (
        <div className="panel">
          <h2>Menu Management (Content Only)</h2>
          <div className="row">
            <button className="primary" onClick={() => openItemModal()}>＋ Add Item</button>
            <input type="search" placeholder="Search dishes..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <table>
            <thead><tr><th>Dish</th><th>Category</th><th>Price</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {state.items
                .filter((i) => i.en.toLowerCase().includes(search.toLowerCase()))
                .map((i) => (
                  <tr key={i.id}>
                    <td><strong>{i.en}</strong><br /><small className="muted">{i.ta}</small></td>
                    <td>{state.categories.find((c) => c.id === i.category)?.en}</td>
                    <td>₹{i.price}</td>
                    <td><span className={`pill ${i.available ? '' : 'off'}`}>{i.available ? 'In Stock' : 'Sold Out'}</span></td>
                    <td className="actions">
                      <button onClick={() => openItemModal(i)}>Edit</button>
                      <button onClick={() => toggleStock(i.id)}>{i.available ? 'Sold Out' : 'In Stock'}</button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'QR Code' && (
        <div className="panel" style={{ textAlign: 'center' }}>
          <h2>My Permanent Printable QR</h2>
          <div className="qr-box">
            <div style={{ fontSize: 11, fontWeight: 750, color: '#0c8a78' }}>SCAN FOR DIGITAL MENU</div>
            <strong style={{ display: 'block', margin: '4px 0 8px' }}>{state.profile.name}</strong>
            <div dangerouslySetInnerHTML={{ __html: buildQrSvg('https://menuza.in/m/marina-spice') }} />
            <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>/m/marina-spice</div>
          </div>
          <button className="primary" onClick={() => window.print()}>Print Sticker (PDF)</button>
        </div>
      )}

      {section === 'Analytics' && (
        <div className="stats">
          <div className="stat"><small>Total Views</small><strong>1,842</strong></div>
          <div className="stat"><small>Unique Visitors</small><strong>1,210</strong></div>
          <div className="stat"><small>Android Share</small><strong>78%</strong></div>
          <div className="stat"><small>Tamil Usage</small><strong>38%</strong></div>
        </div>
      )}

      {editingItem && (
        <Modal title={editingItem.id ? 'Edit Menu Item' : 'Add Menu Item'} onClose={() => setEditingItem(null)}>
          <form className="form" onSubmit={handleSaveItem}>
            <label className="field">English Name<input name="en" defaultValue={editingItem.en} required /></label>
            <label className="field">
              <span className="field-head">
                <span>Tamil Name</span>
                <button
                  type="button"
                  className="auto-tr-btn"
                  onClick={(e) => {
                    const f = e.currentTarget.closest('form')!;
                    const en = (f.elements.namedItem('en') as HTMLInputElement).value.trim();
                    if (!en) return notify('Enter English name first');
                    setTaDraft(tamilDict[en.toLowerCase()] || `${en} (தமிழ்)`);
                  }}
                >
                  ✨ Auto-Translate
                </button>
              </span>
              <input name="ta" value={taDraft} onChange={(e) => setTaDraft(e.target.value)} />
            </label>
            <label className="field">English Description<input name="description" defaultValue={editingItem.description} /></label>
            <label className="field">Tamil Description<input name="descriptionTa" defaultValue={editingItem.descriptionTa} /></label>
            <label className="field">Price (₹)<input name="price" type="number" defaultValue={editingItem.price} required /></label>
            <label className="field">Diet
              <select name="diet" defaultValue={editingItem.diet}>
                <option value="Veg">Veg</option>
                <option value="Non-Veg">Non-Veg</option>
                <option value="Egg">Egg</option>
              </select>
            </label>
            <label className="field">Category
              <select name="category" defaultValue={editingItem.category}>
                {state.categories.map((c) => <option key={c.id} value={c.id}>{c.en}</option>)}
              </select>
            </label>
            <details className="opt-nutrition">
              <summary>Optional: Ingredients, Allergens &amp; Nutrition</summary>
              <div className="form" style={{ marginTop: 10 }}>
                <label className="field">Ingredients<input name="ingredients" defaultValue={editingItem.ingredients} /></label>
                <label className="field">Allergens<input name="allergens" defaultValue={editingItem.allergens} /></label>
                <label className="field">Calories (kcal)<input name="calories" type="number" defaultValue={editingItem.calories} /></label>
                <label className="field">Protein (g)<input name="protein" type="number" defaultValue={editingItem.protein} /></label>
              </div>
            </details>
            <div style={{ width: '100%', textAlign: 'right' }}>
              <button type="submit" className="primary">Save Item</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
