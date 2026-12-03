import { Component } from "react";
import { BASE_PATH } from './base';
import 'bootstrap/dist/css/bootstrap.min.css';
import './App.css';
import HomePage from './components/HomePage';
import About from './components/About';
import Landing from './components/Landing';
import Privacy from './components/Privacy';
import QrScanner from './components/QrScanner';
import Offers from './components/Offers';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';

/** Query parameters that belong to the app: printed QR markers and shared links open it directly. */
const APP_PARAMS = ['at', 'venue', 'items', 'done', 'fieldtest', 'demo', 'from'];

/**
 * The bare address (https://locoo.it/) shows the product page. Links with app
 * parameters - the QR markers say /?venue=...&at=... - still open the app.
 */
const Root = () => {
  const location = useLocation();
  const params = new URLSearchParams(location.search);
  if (APP_PARAMS.some((p) => params.has(p))) return <HomePage />;
  return <Navigate to={`/welcome${location.search}`} replace />;
};

class App extends Component {
  render() {
    return (
      <BrowserRouter basename={BASE_PATH}>
        <Routes>
          <Route path="/" element={<Root />} />
          <Route path="/app" element={<HomePage />} />
          <Route path="/qrScanner/:id" element={<QrScanner />} />
          <Route path="/shop" element={<QrScanner />} />
          <Route path="/offers" element={<Offers />} />
          <Route path="/welcome" element={<Landing />} />
          <Route path="/about" element={<About />} />
          <Route path="/privacy" element={<Privacy />} />
          <Route path="*" element={<Navigate to="/welcome" replace />} />
        </Routes>
      </BrowserRouter>
    );
  }
}

export default App;
