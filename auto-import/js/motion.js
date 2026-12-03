/* Движение: плавный скролл (Lenis + GSAP ScrollTrigger на общем тикере)
   и один приём — линия маршрута в блоке «Как проходит сделка» прорисовывается по скроллу.
   При prefers-reduced-motion всё выключено, линия видна целиком. */
(() => {
  if (!window.gsap || !window.ScrollTrigger) return;
  gsap.registerPlugin(ScrollTrigger);
  const mm = gsap.matchMedia();
  mm.add('(prefers-reduced-motion: no-preference)', () => {
    let lenis = null, raf = null;
    if (window.Lenis) {
      lenis = new Lenis({ lerp: 0.12, anchors: { offset: -72 } });
      lenis.on('scroll', ScrollTrigger.update);
      raf = (t) => lenis.raf(t * 1000);
      gsap.ticker.add(raf);
      gsap.ticker.lagSmoothing(0);
    }
    const line = document.querySelector('.steps__line span');
    const steps = gsap.utils.toArray('.step');
    if (line) {
      gsap.fromTo(line, { scaleY: 0 }, {
        scaleY: 1, ease: 'none',
        scrollTrigger: { trigger: '.steps', start: 'top 70%', end: 'bottom 60%', scrub: 0.4 },
      });
      steps.forEach((s) => {
        ScrollTrigger.create({
          trigger: s, start: 'top 68%',
          onEnter: () => s.classList.add('is-on'), onLeaveBack: () => s.classList.remove('is-on'),
        });
      });
      document.documentElement.classList.add('has-route');
    }
    return () => { if (raf) gsap.ticker.remove(raf); if (lenis) lenis.destroy(); document.documentElement.classList.remove('has-route'); };
  });
})();
