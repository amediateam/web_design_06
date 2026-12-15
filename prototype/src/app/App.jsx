// TODO: inferred from build — migration routing, not original React Router.
import React, { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import Layout from '../components/Layout.jsx';
const Home = lazy(() => import('../pages/Home.jsx'));
const Info = lazy(() => import('../pages/Info.jsx'));
export default function App() {
  return <Layout><Suspense fallback={<p role="status">Loading…</p>}><Routes>
    <Route path="/" element={<Home />} />
    <Route path="/why" element={<Info kind="why" />} />
    <Route path="/terms" element={<Info kind="terms" />} />
    <Route path="/privacy-policy" element={<Navigate replace to="/terms#privacy" />} />
    <Route path="/changelog" element={<Info kind="changelog" />} />
    <Route path="*" element={<Info kind="notFound" />} />
  </Routes></Suspense></Layout>;
}
