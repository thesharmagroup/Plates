import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter, HashRouter, Route, Routes } from 'react-router';
import { installPreview } from './preview/mock';
import './styles/app.css';
import { SVG_DEFS } from './lib/defs.svg';
import { StoreProvider } from './store';
import Layout from './components/Layout';
import Home from './pages/Home';
import Shop from './pages/Shop';
import ProductPage from './pages/Product';
import { CartPage, CheckoutPage, SuccessPage, WishlistPage } from './pages/Cart';
import Custom from './pages/Custom';
import About from './pages/About';
import Policy from './pages/Policy';
import NotFound from './pages/NotFound';
import { AdminShell } from './admin/Admin';
import Dishes from './admin/Dishes';
import Orders from './admin/Orders';
import Settings from './admin/Settings';

document.documentElement.classList.add('js');
const PREVIEW = !!import.meta.env.VITE_PREVIEW;
if (PREVIEW) installPreview();
const Router = PREVIEW ? HashRouter : BrowserRouter;
document.getElementById('defs')!.innerHTML = SVG_DEFS;

createRoot(document.getElementById('root')!).render(
  <StrictMode><StoreProvider><Router><Routes>
    <Route element={<Layout />}>
      <Route index element={<Home />} />
      <Route path="shop" element={<Shop />} />
      <Route path="shop/:col" element={<Shop />} />
      <Route path="search" element={<Shop search />} />
      <Route path="product/:slug" element={<ProductPage />} />
      <Route path="cart" element={<CartPage />} />
      <Route path="wishlist" element={<WishlistPage />} />
      <Route path="checkout" element={<CheckoutPage />} />
      <Route path="checkout/success" element={<SuccessPage />} />
      <Route path="design-your-own" element={<Custom />} />
      <Route path="about" element={<About />} />
      {['shipping', 'returns', 'privacy', 'contact'].map(p => <Route key={p} path={p} element={<Policy page={p} />} />)}
      <Route path="admin" element={<AdminShell />}><Route index element={<Dishes />} /><Route path="orders" element={<Orders />} /><Route path="settings" element={<Settings />} /></Route>
      <Route path="*" element={<NotFound />} />
    </Route>
  </Routes></Router></StoreProvider></StrictMode>,
);
