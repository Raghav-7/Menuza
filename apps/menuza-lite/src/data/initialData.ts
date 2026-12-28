import { MenuzaState } from '../types';

export const sampleTemplateHtml = `<!doctype html><html><body style="font-family:sans-serif;margin:0;padding:16px;background:#f8fafc;">
  <div style="background:#0c8a78;color:#fff;padding:18px;border-radius:12px;text-align:center;">
    <h2 style="margin:0;">{{shop_name}}</h2>
    <div style="margin-top:6px;font-size:12px;">{{lang_switcher}}</div>
  </div>
  <div style="margin:12px 0;font-size:12px;color:#0f766e;font-weight:700;">{{categories}}</div>
  <div>{{items_loop}}</div>
</body></html>`;

export const initialData: MenuzaState = {
  businesses: [
    { id: 1, name: 'Marina Spice Kitchen', slug: 'marina-spice', owner: 2, active: true, template: 1, scans: 1428 },
    { id: 2, name: 'Mylapore Coffee House', slug: 'mylapore-coffee', owner: 3, active: true, template: 2, scans: 985 },
    { id: 3, name: 'T Nagar Tiffin', slug: 'tnagar-tiffin', owner: 3, active: false, template: 1, scans: 312 }
  ],
  users: [
    { id: 1, name: 'Priya Raman', email: 'priya@menuza.in', role: 'admin', active: true },
    { id: 2, name: 'Arun Kumar', email: 'arun@marinaspice.in', role: 'owner', business: 1, active: true },
    { id: 3, name: 'Meena Ravi', email: 'meena@coffee.in', role: 'owner', business: 2, active: true }
  ],
  templates: [
    { id: 1, name: 'Classic Teal', status: 'Published', valid: true, html: sampleTemplateHtml },
    { id: 2, name: 'Minimal Cafe', status: 'Published', valid: true, html: sampleTemplateHtml.replace('#0c8a78', '#1e293b') }
  ],
  categories: [
    { id: 1, en: 'Starters', ta: 'தொடக்க உணவுகள்' },
    { id: 2, en: 'Main Course', ta: 'முக்கிய உணவுகள்' },
    { id: 3, en: 'Beverages', ta: 'பானங்கள்' }
  ],
  items: [
    {
      id: 1, category: 1, en: 'Paneer Tikka', ta: 'பன்னீர் டிக்கா',
      description: 'Char-grilled cottage cheese with spices', descriptionTa: 'மசாலாவுடன் வறுத்த பன்னீர்',
      price: 220, diet: 'Veg', available: true, views: 420,
      ingredients: 'Paneer, curd, capsicum, tikka spices', allergens: 'Dairy',
      serving: 180, calories: 280, protein: 16, carbs: 10, fat: 19
    },
    {
      id: 2, category: 2, en: 'Chicken Biryani', ta: 'சிக்கன் பிரியாணி',
      description: 'Aromatic seeraga samba rice with tender chicken', descriptionTa: 'சீரக சம்பா அரிசி சிக்கன் பிரியாணி',
      price: 260, diet: 'Non-Veg', available: true, views: 615,
      ingredients: 'Seeraga samba rice, chicken, ghee, mint, whole spices', allergens: 'Dairy (ghee)',
      serving: 350, calories: 540, protein: 28, carbs: 58, fat: 21
    },
    {
      id: 3, category: 2, en: 'Kothu Parotta', ta: 'கொத்து பரோட்டா',
      description: 'Flaky parotta minced on tawa with egg & salna', descriptionTa: 'சால்னா மற்றும் முட்டையுடன் கொத்து பரோட்டா',
      price: 180, diet: 'Egg', available: false, views: 302,
      ingredients: 'Maida parotta, egg, onion, tomato, salna', allergens: 'Gluten, Egg',
      serving: 280, calories: 480, protein: 15, carbs: 62, fat: 18
    },
    {
      id: 4, category: 3, en: 'Filter Coffee', ta: 'ஃபில்டர் காபி',
      description: 'Traditional South Indian decoction coffee', descriptionTa: 'பாரம்பரிய தென்னிந்திய ஃபில்டர் காபி',
      price: 55, diet: 'Veg', available: true, views: 510,
      ingredients: 'Chicory-coffee decoction, toned milk, sugar', allergens: 'Dairy',
      serving: 150, calories: 110, protein: 4, carbs: 14, fat: 4
    }
  ],
  combos: [{ id: 1, name: 'Lunch Power Combo', items: [2, 4], discount: 10 }],
  profile: {
    name: 'Marina Spice Kitchen',
    description: 'Fresh flavours from Chennai',
    address: 'Marina Beach Road, Chennai',
    phone: '+91 90000 00000',
    whatsapp: '919000000000',
    googleReviewUrl: 'https://g.page/r/demo-review',
    hours: '9:00 AM – 10:00 PM'
  },
  branding: {
    color: '#0c8a78',
    accent: '#e8f8f2',
    title: 'Marina Spice Kitchen',
    tagline: 'Fresh flavours from Chennai'
  }
};

export const tamilDict: Record<string, string> = {
  'rose milk': 'ரோஸ் மில்க்',
  'masala dosa': 'மசாலா தோசை',
  'idli': 'இட்லி',
  'pongal': 'பொங்கல்',
  'chicken 65': 'சிக்கன் 65',
  'tea': 'தேநீர்'
};
