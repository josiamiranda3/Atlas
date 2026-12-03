import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, useNavigate, useLocation } from 'react-router-dom';
import { ExplorerLayout } from '@/layouts/ExplorerLayout';
import { useExplorerStore, AppModuleId } from '@/stores/explorerStore';

const ROUTE_MODULE_MAP: Record<string, AppModuleId> = {
  '/': 'explore',
  '/explore': 'explore',
  '/satellite': 'satellite',
  '/weather': 'weather',
  '/events': 'events',
  '/oceans': 'oceans',
  '/space': 'space',
  '/discover': 'discover',
  '/timeline': 'timeline',
  '/measure': 'measure',
  '/journal': 'journal',
};

const MODULE_ROUTE_MAP: Record<AppModuleId, string> = {
  explore: '/explore',
  satellite: '/satellite',
  weather: '/weather',
  events: '/events',
  oceans: '/oceans',
  space: '/space',
  discover: '/discover',
  timeline: '/timeline',
  measure: '/measure',
  journal: '/journal',
};

const RouteSync: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const activeModule = useExplorerStore((s) => s.activeModule);
  const setActiveModule = useExplorerStore((s) => s.setActiveModule);

  // 1. Sync from URL to Store
  useEffect(() => {
    const matched = ROUTE_MODULE_MAP[location.pathname];
    if (matched && matched !== activeModule) {
      setActiveModule(matched);
    }
  }, [location.pathname]);

  // 2. Sync from Store to URL
  useEffect(() => {
    const expectedRoute = MODULE_ROUTE_MAP[activeModule];
    if (expectedRoute && location.pathname !== expectedRoute && !(location.pathname === '/' && activeModule === 'explore')) {
      navigate(expectedRoute, { replace: true });
    }
  }, [activeModule]);

  return <ExplorerLayout />;
};

export const AppRouter: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="*" element={<RouteSync />} />
      </Routes>
    </BrowserRouter>
  );
};
