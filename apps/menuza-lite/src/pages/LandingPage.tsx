import { Link } from 'react-router';
import { useAuth } from '../auth/AuthProvider';
import { Brand } from '../components/Brand';
import { LinkButton } from '../components/Button';
import { DemoBanner } from '../components/DemoBanner';
import { FoodMark } from '../components/FoodMark';
import { Kolam } from '../components/Kolam';
import { usePageTitle } from '../hooks/usePageTitle';
import { useApi } from '../services/ApiProvider';
import '../styles/marketing.css';
import type { FoodType } from '../types';
import { formatInr } from '../utils/money';

const SAMPLE: { en: string; ta: string; price: number; type: FoodType }[] = [
  { en: 'Masala Dosa', ta: 'மசாலா தோசை', price: 110, type: 'veg' },
  { en: 'Chicken Biryani', ta: 'சிக்கன் பிரியாணி', price: 260, type: 'non_veg' },
  { en: 'Egg Biryani', ta: 'முட்டை பிரியாணி', price: 180, type: 'egg' },
  { en: 'Filter Coffee', ta: 'ஃபில்டர் காபி', price: 55, type: 'veg' },
];
const STEPS = [
  { title: 'Add your dishes', text: 'Type the name and price. Add Tamil, a photo and a description when you have them.' },
  { title: 'Print your QR code', text: 'One for the restaurant, and one for each table if you want to know where an order comes from.' },
  { title: 'Get order requests on WhatsApp', text: 'Customers pick dishes and send you the list. You confirm it in the chat, as you do today.' },
];
const FEATURES = [
  { title: 'Change a price in seconds', text: 'The next customer to open your menu sees the new price. Nothing to reprint.' },
  { title: 'Mark a dish sold out', text: 'It stays on the menu, clearly marked, and cannot be added to an order.' },
  { title: 'English and Tamil', text: 'Customers choose. You write the Tamil yourself, so it reads the way you speak.' },
  { title: 'Combos at one price', text: 'Put a biryani and a drink together. Customers see what is inside and what they save.' },
  { title: 'Your colours, your name', text: 'Use your restaurant’s own colour, logo and cover photo. Text always stays easy to read.' },
  { title: 'See what people look at', text: 'Menu opens, most viewed dishes and busy tables. No customer names or numbers are collected.' },
];

export default function LandingPage() {
  usePageTitle('Digital menus for restaurants');
  const { user } = useAuth();
  const isDemo = useApi().mode === 'demo';
  return (
    <div className="site">
      <DemoBanner />
      <div className="hero">
        <Kolam className="hero-kolam" />
        <header className="site-top">
          <Brand light />
          <nav aria-label="Account">
            {user ? <Link to="/dashboard">Dashboard</Link> : <Link to="/login">Sign in</Link>}
          </nav>
        </header>
        <div className="hero-grid">
          <div className="hero-text">
            <h1>Your menu on every customer’s phone, in English and Tamil</h1>
            <p>Give your customers a better way to explore your menu, make it easier to order through WhatsApp, and manage your restaurant menu from one simple dashboard.</p>
            <div className="row">
              <LinkButton variant="primary" className="hero-cta" to={user ? '/dashboard' : '/signup'}>{user ? 'Open dashboard' : 'Create your menu'}</LinkButton>
              {isDemo && <Link className="hero-link" to="/m/marina-spice?table=T01">See a sample menu</Link>}
            </div>
          </div>
          <div className="sample-menu" role="img" aria-label="Part of a menu showing dish names in English and Tamil with prices">
            {SAMPLE.map((dish) => (
              <div className="sample-dish" key={dish.en}>
                <FoodMark type={dish.type} />
                <div><strong>{dish.en}</strong><span lang="ta">{dish.ta}</span></div>
                <b>{formatInr(dish.price)}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
      <main className="site-main">
        <section aria-labelledby="steps-title">
          <h2 id="steps-title">How it works</h2>
          <ol className="steps">{STEPS.map((step) => <li key={step.title}><h3>{step.title}</h3><p>{step.text}</p></li>)}</ol>
        </section>
        <section aria-labelledby="features-title">
          <h2 id="features-title">Made for running a small restaurant</h2>
          <dl className="features">{FEATURES.map((feature) => <div key={feature.title}><dt>{feature.title}</dt><dd>{feature.text}</dd></div>)}</dl>
        </section>
      </main>
      <footer className="site-foot"><span>Menuza, Chennai</span><Link to="/privacy">Privacy</Link></footer>
    </div>
  );
}
