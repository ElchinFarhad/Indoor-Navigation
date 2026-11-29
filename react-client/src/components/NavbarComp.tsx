import { Navbar, Container, Nav } from 'react-bootstrap';
import { NavLink, Link } from 'react-router-dom';
import { currentLang, LANGS, selectLang, t } from '../i18n';
import Logo from './Logo';

/** Top bar shared by the destination list and the information pages. */
const NavbarComp = () => {
  const other = LANGS.find((l) => l.id !== currentLang())!;
  return (
    <Navbar className="app-navbar" variant="dark">
      <Container>
        {/* The brand leads to the product page; Home stays the app itself. */}
        <Navbar.Brand as={Link} to="/welcome" className="app-navbar__brand" aria-label={t('About Locoo')}>
          <Logo size={30} light />
        </Navbar.Brand>
        <Nav className="ms-auto">
          <NavLink to="/" end className={({ isActive }) => `app-navbar__link app-navbar__link--home${isActive ? ' is-active' : ''}`}>
            {t('Home')}
          </NavLink>
          <NavLink to="/about" className={({ isActive }) => `app-navbar__link${isActive ? ' is-active' : ''}`}>
            {t('About')}
          </NavLink>
          {/* The label is the language you would switch to, in that language. */}
          <button type="button" className="app-navbar__lang" lang={other.id} aria-label={other.name} onClick={() => selectLang(other.id)}>
            {other.id.toUpperCase()}
          </button>
        </Nav>
      </Container>
    </Navbar>
  );
};

export default NavbarComp;
