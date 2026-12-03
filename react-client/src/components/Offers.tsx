import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { building } from '../db/dijkstra';
import { locale, plural, t } from '../i18n';
import { Offer } from '../nav/building';
import NavbarComp from './NavbarComp';
import { loadList, productDetail, saveList } from './ShoppingList';

/** "€ 1,99" / "€1.99", in the interface language. */
export function formatPrice(value: number): string {
  return new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR' }).format(value);
}

/** Discount in whole percent, or null without an earlier price. */
export function discountPercent(offer: Offer): number | null {
  return offer.was && offer.was > offer.price ? Math.round((1 - offer.price / offer.was) * 100) : null;
}

function formatDay(day: string): string {
  const date = new Date(`${day}T12:00:00`);
  return isNaN(date.getTime()) ? day : date.toLocaleDateString(locale(), { day: 'numeric', month: 'long' });
}

/**
 * The products on offer in the current store: price, earlier price and where
 * they are. Each can be added to the shopping list or navigated to directly.
 */
const Offers = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const atParam = new URLSearchParams(location.search).get('at');
  const startId = atParam !== null && building.node(parseInt(atParam, 10)) ? parseInt(atParam, 10) : null;
  const back = `/app${startId !== null ? `?at=${startId}` : ''}`;

  const [ids, setIds] = useState<string[]>(() => loadList());
  useEffect(() => saveList(ids), [ids]);
  const toggle = (id: string) => setIds((list) => (list.indexOf(id) >= 0 ? list.filter((x) => x !== id) : list.concat(id)));
  const goTo = (id: string) => navigate(`/shop?items=${id}${startId !== null ? `&from=${startId}` : ''}`);

  return (
    <div className="page page--store">
      <NavbarComp />
      <main className="content offers">
        <Link className="offers__back" to={back}>
          ‹ {t('Shopping list')}
        </Link>
        <h1>{t('Offers')}</h1>
        <p className="offers__lead">
          {building.offers.length > 0
            ? plural(building.offers.length, '{n} product on offer at {store}.', '{n} products on offer at {store}.', { store: building.name })
            : t('There are no offers at the moment.')}
        </p>

        <ul className="offers__list">
          {building.offers.map((offer) => {
            const p = offer.product;
            const on = ids.indexOf(p.id) >= 0;
            const off = discountPercent(offer);
            return (
              <li key={p.id} className="offer">
                <div className="offer__top">
                  {p.image ? (
                    <img src={p.image} alt="" loading="lazy" width={64} height={64} onError={(e) => ((e.target as HTMLImageElement).style.visibility = 'hidden')} />
                  ) : (
                    <span className="offer__noimg" aria-hidden="true" />
                  )}
                  <div className="offer__text">
                    <strong>{p.name}</strong>
                    <small>{productDetail(p)}</small>
                    <small className="offer__where">{p.section.name}</small>
                  </div>
                  {off !== null && <span className="offer__badge">−{off}%</span>}
                </div>
                <div className="offer__price">
                  <b aria-label={t('Price {price}', { price: formatPrice(offer.price) })}>{formatPrice(offer.price)}</b>
                  {offer.was && <s aria-label={t('Was {price}', { price: formatPrice(offer.was) })}>{formatPrice(offer.was)}</s>}
                  {offer.until && <span className="offer__until">{t('Until {day}', { day: formatDay(offer.until) })}</span>}
                </div>
                <div className="offer__actions">
                  <button type="button" className={`btn-nav btn-nav--ghost offer__add${on ? ' is-on' : ''}`} aria-pressed={on} onClick={() => toggle(p.id)}>
                    {on ? `✓ ${t('In your list')}` : `+ ${t('Add to list')}`}
                  </button>
                  <button type="button" className="btn-nav btn-nav--primary" onClick={() => goTo(p.id)}>
                    {t('Take me there')}
                  </button>
                </div>
              </li>
            );
          })}
        </ul>

        {ids.length > 0 && (
          <Link className="btn-nav btn-nav--primary offers__list-link" to={back}>
            {plural(ids.length, 'Shopping list · {n} item', 'Shopping list · {n} items')}
          </Link>
        )}
        {building.offersNote && <p className="footnote">{building.offersNote}</p>}
      </main>
    </div>
  );
};

export default Offers;
