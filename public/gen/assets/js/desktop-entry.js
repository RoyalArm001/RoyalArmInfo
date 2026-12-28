(function () {
    const qs = new URLSearchParams(location.search);
    if (qs.get('desktop') === '1' || location.pathname === '/share' || location.pathname === '/gen/share') return;

    const isTouch = ('ontouchstart' in window) || (navigator.maxTouchPoints > 0);
    const isSmall = window.matchMedia && window.matchMedia('(max-width: 820px)').matches;
    const ua = navigator.userAgent || '';
    const isMobileUA = /Android|iPhone|iPad|iPod|IEMobile|Opera Mini/i.test(ua);

    if (isMobileUA || (isTouch && isSmall && window.matchMedia('(pointer: coarse)').matches)) {
      location.replace('/gen/mobile.html' + location.search + location.hash);
    }
  })();
