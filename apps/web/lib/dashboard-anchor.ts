'use client';

function updateHash(anchorId: string) {
  const nextHash = `#${anchorId}`;

  if (window.location.hash === nextHash) {
    return;
  }

  window.history.replaceState(null, '', nextHash);
}

export function clearDashboardAnchor(anchorId: string) {
  if (typeof window === 'undefined') {
    return;
  }

  if (window.location.hash !== `#${anchorId}`) {
    return;
  }

  const nextUrl = `${window.location.pathname}${window.location.search}`;
  window.history.replaceState(null, '', nextUrl);
}

export function scrollToDashboardAnchor(anchorId: string, behavior: ScrollBehavior = 'smooth') {
  if (typeof window === 'undefined') {
    return;
  }

  const attemptScroll = () => {
    const element = document.getElementById(anchorId);

    if (!element) {
      return false;
    }

    element.scrollIntoView({
      behavior,
      block: 'start',
      inline: 'nearest',
    });
    updateHash(anchorId);
    return true;
  };

  if (attemptScroll()) {
    return;
  }

  let attempts = 0;
  const maxAttempts = 14;

  const tick = () => {
    attempts += 1;

    if (attemptScroll() || attempts >= maxAttempts) {
      return;
    }

    window.requestAnimationFrame(tick);
  };

  window.requestAnimationFrame(tick);
}
