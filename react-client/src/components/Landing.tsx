import { Link } from 'react-router-dom';
import { BASE_PATH } from '../base';
import { VENUES } from '../db/venues';
import { currentLang, LANGS, selectLang, t } from '../i18n';
import Logo, { LocooMark } from './Logo';
import './Landing.css';

const CONTACT: string = import.meta.env.VITE_OPERATOR_CONTACT || '';

/* Small line icons, drawn in the current text colour. */
const Icon = ({ name }: { name: 'scan' | 'arrow' | 'map' | 'voice' | 'list' | 'stairs' | 'lock' | 'phone' }) => {
  const paths: { [k: string]: string } = {
    scan: 'M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M7 12h10',
    arrow: 'M20 4L4 11l7 2 2 7z',
    map: 'M12 21s-6-5.3-6-10a6 6 0 1 1 12 0c0 4.7-6 10-6 10zM12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM4 21h16',
    voice: 'M4 10v4h3l5 4V6L7 10H4zM16 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11',
    list: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01',
    stairs: 'M4 20h4v-4h4v-4h4V8h4',
    lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
    phone: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  };
  return (
    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={paths[name]} />
    </svg>
  );
};

/**
 * The product page: what Locoo is, how it works, what it offers to people and
 * to stores, and the way into the app. The app itself stays at "/".
 */
const Landing = () => {
  const lang = currentLang();
  const other = LANGS.find((l) => l.id !== lang)!;
  const shot = `${BASE_PATH}/landing/nav-${lang === 'it' ? 'it' : 'en'}.webp`;
  // A venue is chosen when the app starts, so these are full page loads.
  const venueLink = (id: string) => `${BASE_PATH}/?venue=${encodeURIComponent(id)}`;

  return (
    <div className="lc">
      <header className="lc-header">
        <div className="lc-wrap lc-header__row">
          <Link to="/welcome" className="lc-header__brand" aria-label="Locoo">
            <Logo size={38} />
          </Link>
          <nav className="lc-header__nav" aria-label={t('Sections of the page')}>
            <a href="#how">{t('How it works')}</a>
            <a href="#features">{t('Features')}</a>
            <a href="#stores">{t('For stores')}</a>
            <a href="#try">{t('Try it out')}</a>
          </nav>
          <div className="lc-header__end">
            <button type="button" className="lc-lang" lang={other.id} aria-label={other.name} onClick={() => selectLang(other.id)}>
              {other.id.toUpperCase()}
            </button>
            <Link to="/" className="lc-btn lc-btn--small">
              {t('Start now')} <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* ------------------------------------------------------------ hero */}
        <section className="lc-hero">
          <div className="lc-wrap lc-hero__grid">
            <div className="lc-hero__text">
              <h1>
                {t('Find your way')} <span className="lc-hero__accent">{t('inside.')}</span>
              </h1>
              <p className="lc-hero__lead">{t('Indoor navigation made simple: scan one QR code and your phone guides you to the room, the shelf or the product.')}</p>
              <div className="lc-hero__ctas">
                <Link to="/" className="lc-btn">
                  {t('Start navigating')} <span aria-hidden="true">→</span>
                </Link>
                <a href="#stores" className="lc-btn lc-btn--ghost">
                  {t('For stores')}
                </a>
              </div>
              <ul className="lc-chips">
                <li>
                  <Icon name="scan" />
                  <span>{t('Scan once')}</span>
                </li>
                <li>
                  <Icon name="arrow" />
                  <span>{t('Follow the arrows')}</span>
                </li>
                <li>
                  <Icon name="map" />
                  <span>{t('See the map')}</span>
                </li>
                <li>
                  <Icon name="voice" />
                  <span>{t('Get voice directions')}</span>
                </li>
              </ul>
            </div>
            <div className="lc-hero__art" aria-hidden="true">
              <div className="lc-hero__blob" />
              <div className="lc-hero__mascot">
                <LocooMark size={210} />
              </div>
              <div className="lc-phone">
                <img src={shot} alt="" width={320} height={545} />
              </div>
            </div>
          </div>
        </section>

        {/* ----------------------------------------------------- how it works */}
        <section className="lc-section" id="how">
          <div className="lc-wrap">
            <p className="lc-eyebrow">{t('How it works')}</p>
            <h2>{t('Three steps, nothing to install')}</h2>
            <ol className="lc-steps">
              <li>
                <span className="lc-steps__num">1</span>
                <h3>{t('Scan the QR code')}</h3>
                <p>{t('At the entrance, with the phone’s camera. The app opens in the browser.')}</p>
              </li>
              <li>
                <span className="lc-steps__num">2</span>
                <h3>{t('Choose where to go')}</h3>
                <p>{t('A room, a department, a product, or your whole shopping list.')}</p>
              </li>
              <li>
                <span className="lc-steps__num">3</span>
                <h3>{t('Just walk')}</h3>
                <p>{t('Arrows on the camera image, a live map and a calm voice take you there. No more scanning.')}</p>
              </li>
            </ol>
          </div>
        </section>

        {/* ---------------------------------------------------------- features */}
        <section className="lc-section lc-section--tint" id="features">
          <div className="lc-wrap">
            <p className="lc-eyebrow">{t('Features')}</p>
            <h2>{t('Everything you need to find your way')}</h2>
            <div className="lc-grid">
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="arrow" /></span>
                <h3>{t('Arrows on the camera')}</h3>
                <p>{t('Directions drawn on the floor in front of you, turn by turn.')}</p>
              </article>
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="map" /></span>
                <h3>{t('A live map')}</h3>
                <p>{t('See where you are and the route to your destination, on every floor.')}</p>
              </article>
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="list" /></span>
                <h3>{t('Shopping lists')}</h3>
                <p>{t('Add products and follow the shortest way past every shelf, ending at the checkout.')}</p>
              </article>
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="voice" /></span>
                <h3>{t('Voice guidance')}</h3>
                <p>{t('Short spoken directions, in English or Italian, so you can keep your eyes up.')}</p>
              </article>
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="stairs" /></span>
                <h3>{t('Step-free routes')}</h3>
                <p>{t('Choose routes that use the lift instead of the stairs.')}</p>
              </article>
              <article className="lc-card">
                <span className="lc-card__icon"><Icon name="lock" /></span>
                <h3>{t('Private by design')}</h3>
                <p>{t('No app, no account, no tracking: the camera image and your position stay on your phone.')}</p>
              </article>
            </div>
          </div>
        </section>

        {/* ------------------------------------------------------------ stores */}
        <section className="lc-section" id="stores">
          <div className="lc-wrap lc-stores">
            <div>
              <p className="lc-eyebrow">{t('For stores and buildings')}</p>
              <h2>{t('Help customers find everything, without new hardware')}</h2>
              <p className="lc-lead">{t('Locoo needs a floor plan and a few QR stickers. No beacons, no app to publish, no personal data to manage.')}</p>
              <div className="lc-hero__ctas">
                {CONTACT ? (
                  <a className="lc-btn" href={`mailto:${CONTACT}?subject=${encodeURIComponent('Locoo')}`}>
                    {t('Contact us')} <span aria-hidden="true">→</span>
                  </a>
                ) : null}
                <a className="lc-btn lc-btn--ghost" href={venueLink('supermarket')}>
                  {t('See the supermarket demo')}
                </a>
              </div>
            </div>
            <ul className="lc-benefits">
              <li>
                <strong>{t('Customers find products faster')}</strong>
                <span>{t('Departments, shelves and single products, with directions.')}</span>
              </li>
              <li>
                <strong>{t('Fewer questions to staff')}</strong>
                <span>{t('More time for the work in the departments.')}</span>
              </li>
              <li>
                <strong>{t('A more accessible place')}</strong>
                <span>{t('Helpful for new visitors and for anyone who finds it hard to get their bearings.')}</span>
              </li>
              <li>
                <strong>{t('Up and running quickly')}</strong>
                <span>{t('Your floor plan and product list, in any format, are all we need to start.')}</span>
              </li>
            </ul>
          </div>
        </section>

        {/* --------------------------------------------------------------- try */}
        <section className="lc-section lc-section--tint" id="try">
          <div className="lc-wrap">
            <p className="lc-eyebrow">{t('Try it out')}</p>
            <h2>{t('Open a demo place')}</h2>
            <p className="lc-lead">{t('Each demo has a simulated walk, so you can see the guidance without being there.')}</p>
            <div className="lc-try">
              {VENUES.map((v) => (
                <a key={v.id} className="lc-try__card" href={venueLink(v.id)}>
                  <span className="lc-card__icon"><Icon name={v.type === 'store' ? 'list' : 'map'} /></span>
                  <strong>{v.name}</strong>
                  <span className="lc-try__go">
                    {t('Open')} <span aria-hidden="true">→</span>
                  </span>
                </a>
              ))}
            </div>
          </div>
        </section>
      </main>

      <footer className="lc-footer">
        <div className="lc-wrap lc-footer__row">
          <Logo size={28} light />
          <p>{t('Started as a master’s thesis at Politecnico di Torino.')}</p>
          <nav aria-label={t('More')}>
            <Link to="/">{t('Open the app')}</Link>
            <Link to="/about">{t('How it works')}</Link>
            <Link to="/privacy">{t('Privacy')}</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
