import React, { useState } from 'react';
import { Business, MenuTemplate, MenuzaState } from '../types';
import { buildQrSvg } from '../utils/qr';
import { renderTemplateWithData, sanitizeTemplateHtml, validateTemplateSlots } from '../utils/sanitize';
import { Modal } from './Modal';

interface Props {
  section: string;
  state: MenuzaState;
  setState: React.Dispatch<React.SetStateAction<MenuzaState>>;
  notify: (msg: string) => void;
}

export const SuperAdminView: React.FC<Props> = ({ section, state, setState, notify }) => {
  const [search, setSearch] = useState('');
  const [qrBiz, setQrBiz] = useState<Business | null>(null);
  const [previewTpl, setPreviewTpl] = useState<MenuTemplate | null>(null);
  const [showAddBiz, setShowAddBiz] = useState(false);

  const toggleBiz = (id: number) => {
    setState((s) => ({
      ...s,
      businesses: s.businesses.map((b) => (b.id === id ? { ...b, active: !b.active } : b))
    }));
    notify('Business status updated');
  };

  const handleTemplateUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const raw = await file.text();
    const valid = validateTemplateSlots(raw);
    const sanitized = sanitizeTemplateHtml(raw);
    setState((s) => ({
      ...s,
      templates: [
        ...s.templates,
        { id: Date.now(), name: file.name, status: 'Draft', valid, html: sanitized }
      ]
    }));
    notify(valid ? 'HTML template validated & saved as Draft' : 'Missing required {{slots}}');
  };

  const handleAddBiz = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const name = String(fd.get('name') || '').trim();
    const slug = String(fd.get('slug') || '').trim() || name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    if (!name) return;
    setState((s) => ({
      ...s,
      businesses: [
        ...s.businesses,
        { id: Date.now(), name, slug, owner: 2, active: true, template: 1, scans: 0 }
      ]
    }));
    setShowAddBiz(false);
    notify('Business created');
  };

  return (
    <>
      {section === 'Overview' && (
        <>
          <section className="hero">
            <div>
              <div className="overline">MENUZA LITE / PLATFORM COMMAND CENTER</div>
              <h2>Good to see you, Priya.</h2>
              <p>Manage Chennai businesses, validate HTML menu templates, and monitor QR engagement.</p>
            </div>
            <span className="hero-tag">● Phase 1 Active</span>
          </section>
          <div className="stats">
            <div className="stat"><small>Registered businesses</small><strong>{state.businesses.length}</strong></div>
            <div className="stat"><small>Active businesses</small><strong>{state.businesses.filter((b) => b.active).length}</strong></div>
            <div className="stat"><small>Published templates</small><strong>{state.templates.filter((t) => t.status === 'Published').length}</strong></div>
            <div className="stat"><small>Total menu items</small><strong>{state.items.length}</strong></div>
          </div>
          <div className="panel">
            <h2>Recently registered businesses</h2>
            <table>
              <thead><tr><th>Business</th><th>Path</th><th>Scans</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {state.businesses.map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.name}</strong></td>
                    <td><code>/m/{b.slug}</code></td>
                    <td>{b.scans}</td>
                    <td><span className={`pill ${b.active ? '' : 'off'}`}>{b.active ? 'Active' : 'Inactive'}</span></td>
                    <td className="actions">
                      <button onClick={() => setQrBiz(b)}>QR</button>
                      <button onClick={() => toggleBiz(b.id)}>{b.active ? 'Deactivate' : 'Activate'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}

      {section === 'Businesses' && (
        <div className="panel">
          <h2>Business management</h2>
          <div className="row">
            <input type="search" placeholder="Search businesses..." value={search} onChange={(e) => setSearch(e.target.value)} />
            <button className="primary" onClick={() => setShowAddBiz(true)}>＋ Add business</button>
          </div>
          <table>
            <thead><tr><th>Business</th><th>Slug</th><th>Scans</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {state.businesses
                .filter((b) => b.name.toLowerCase().includes(search.toLowerCase()))
                .map((b) => (
                  <tr key={b.id}>
                    <td><strong>{b.name}</strong></td>
                    <td><code>/m/{b.slug}</code></td>
                    <td>{b.scans}</td>
                    <td><span className={`pill ${b.active ? '' : 'off'}`}>{b.active ? 'Active' : 'Inactive'}</span></td>
                    <td className="actions">
                      <button onClick={() => setQrBiz(b)}>QR Code</button>
                      <button onClick={() => toggleBiz(b.id)}>{b.active ? 'Suspend' : 'Activate'}</button>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'Templates' && (
        <div className="panel">
          <h2>HTML Template Manager (DOMPurify + Slot Validated)</h2>
          <div className="row">
            <input type="file" accept=".html,text/html" onChange={handleTemplateUpload} />
          </div>
          <table>
            <thead><tr><th>Template</th><th>Validation</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {state.templates.map((t) => (
                <tr key={t.id}>
                  <td><strong>{t.name}</strong></td>
                  <td>{t.valid ? '✓ Passed' : '⚠ Missing slots'}</td>
                  <td>{t.status}</td>
                  <td className="actions">
                    <button onClick={() => setPreviewTpl(t)}>Live Preview</button>
                    <button
                      onClick={() => {
                        if (!t.valid) return notify('Fix missing placeholders first');
                        setState((s) => ({
                          ...s,
                          templates: s.templates.map((x) =>
                            x.id === t.id ? { ...x, status: x.status === 'Published' ? 'Draft' : 'Published' } : x
                          )
                        }));
                      }}
                    >
                      {t.status === 'Published' ? 'Unpublish' : 'Publish'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'QR Codes' && (
        <div className="panel">
          <h2>Printable QR Studio</h2>
          <table>
            <thead><tr><th>Business</th><th>Permanent URL</th><th>Scans</th><th>Action</th></tr></thead>
            <tbody>
              {state.businesses.map((b) => (
                <tr key={b.id}>
                  <td><strong>{b.name}</strong></td>
                  <td><code>/m/{b.slug}</code></td>
                  <td>{b.scans}</td>
                  <td><button className="primary" onClick={() => setQrBiz(b)}>View &amp; Print QR</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {section === 'Analytics' && (
        <div className="stats">
          <div className="stat"><small>Total Scans</small><strong>2,725</strong></div>
          <div className="stat"><small>Unique Visitors</small><strong>1,946</strong></div>
          <div className="stat"><small>Mobile Share</small><strong>94%</strong></div>
          <div className="stat"><small>Tamil Usage</small><strong>38%</strong></div>
        </div>
      )}

      {qrBiz && (
        <Modal title={`Printable QR: ${qrBiz.name}`} onClose={() => setQrBiz(null)}>
          <div className="qr-box">
            <div style={{ fontSize: 11, fontWeight: 750, color: '#0c8a78' }}>SCAN FOR DIGITAL MENU</div>
            <strong style={{ display: 'block', margin: '4px 0 8px' }}>{qrBiz.name}</strong>
            <div dangerouslySetInnerHTML={{ __html: buildQrSvg(`https://menuza.in/m/${qrBiz.slug}`) }} />
            <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>/m/{qrBiz.slug}</div>
          </div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="primary" onClick={() => window.print()}>Print Sticker (PDF)</button>
          </div>
        </Modal>
      )}

      {previewTpl && (
        <Modal title={`Sandboxed Preview: ${previewTpl.name}`} onClose={() => setPreviewTpl(null)}>
          <iframe
            className="sandbox-frame"
            sandbox="allow-same-origin"
            srcDoc={renderTemplateWithData(previewTpl.html, state.branding.title, state.categories, state.items)}
          />
        </Modal>
      )}

      {showAddBiz && (
        <Modal title="Create Business Owner" onClose={() => setShowAddBiz(false)}>
          <form className="form" onSubmit={handleAddBiz}>
            <label className="field">Business Name<input name="name" required placeholder="e.g. T. Nagar Mess" /></label>
            <label className="field">Permanent Slug<input name="slug" placeholder="t-nagar-mess" /></label>
            <div style={{ width: '100%', textAlign: 'right' }}>
              <button type="submit" className="primary">Create Business</button>
            </div>
          </form>
        </Modal>
      )}
    </>
  );
};
