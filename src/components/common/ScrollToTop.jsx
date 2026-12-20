import { useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';
import { ROUTE_PATHS } from '@/routes/routePaths';
import { useUiStore } from '@/stores/useUiStore';

function isProductsPath(pathname) {
  return pathname === ROUTE_PATHS.PRODUCTS || pathname.startsWith('/category/');
}

function isPaginationOnlyChange(prevSearch, nextSearch) {
  const prevParams = new URLSearchParams(prevSearch);
  const nextParams = new URLSearchParams(nextSearch);
  const prevPage = prevParams.get('page') || '1';
  const nextPage = nextParams.get('page') || '1';
  if (prevPage === nextPage) return false;
  prevParams.delete('page');
  nextParams.delete('page');
  prevParams.sort();
  nextParams.sort();
  return prevParams.toString() === nextParams.toString();
}

function scrollContainersToTop() {
  window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  const containers = document.querySelectorAll('[data-scroll-container]');
  containers.forEach((el) => {
    if (el.scrollTop > 0) {
      el.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    }
  });
}

export function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const prevLocationRef = useRef({
    pathname: location.pathname,
    search: location.search,
  });

  useLayoutEffect(() => {
    const prev = prevLocationRef.current;
    const pathnameChanged = prev.pathname !== location.pathname;
    const searchChanged = prev.search !== location.search;

    prevLocationRef.current = {
      pathname: location.pathname,
      search: location.search,
    };

    if (pathnameChanged || searchChanged) {
      useUiStore.getState().closeAllOverlays();
    }

    if (location.hash) {
      let targetId = location.hash.slice(1);
      try {
        targetId = decodeURIComponent(targetId);
      } catch {
        // Keep raw hash fragment if decoding fails.
      }
      const target = targetId ? document.getElementById(targetId) : null;
      if (target) {
        target.scrollIntoView({ behavior: 'instant' });
      }
      return;
    }

    if (navigationType === 'POP') {
      return;
    }

    if (!pathnameChanged && isProductsPath(location.pathname)) {
      if (isPaginationOnlyChange(prev.search, location.search)) {
        const grid = document.getElementById('products-results-grid');
        if (grid) {
          grid.scrollIntoView({ behavior: 'instant', block: 'start' });
        }
      }
      return;
    }

    if (pathnameChanged) {
      scrollContainersToTop();
    }
  }, [location.pathname, location.search, location.hash, navigationType]);

  return null;
}
