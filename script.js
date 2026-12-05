// Small enhancements. The page works fine without any of this.

(function () {
  'use strict';

  /* Header border appears once the page scrolls ------------------- */

  var header = document.querySelector('.site-header');

  if (header) {
    var onScroll = function () {
      header.classList.toggle('is-stuck', window.scrollY > 8);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  }

  /* Highlight the nav link for the section in view ---------------- */

  var links = Array.prototype.slice.call(document.querySelectorAll('.nav-links a'));
  var sections = links
    .map(function (link) { return document.querySelector(link.hash); })
    .filter(Boolean);

  if (sections.length && 'IntersectionObserver' in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.classList.toggle('is-active', link.hash === '#' + entry.target.id);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px' });

    sections.forEach(function (section) { observer.observe(section); });
  }

  /* Phone menu ---------------------------------------------------- */

  var nav = document.querySelector('.nav');
  var menuToggle = document.querySelector('.menu-toggle');

  if (nav && menuToggle) {
    var setMenu = function (open) {
      nav.classList.toggle('is-open', open);
      menuToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    menuToggle.addEventListener('click', function () {
      setMenu(!nav.classList.contains('is-open'));
    });

    // Picking a section closes the menu; Escape does too.
    nav.querySelectorAll('.nav-links a').forEach(function (link) {
      link.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setMenu(false);
    });
  }

  /* Card videos: play at the speed in data-speed --------------------- */

  document.querySelectorAll('video[data-speed]').forEach(function (video) {
    var speed = parseFloat(video.dataset.speed) || 1;
    var setSpeed = function () {
      video.defaultPlaybackRate = speed;
      video.playbackRate = speed;
    };
    setSpeed();
    video.addEventListener('loadedmetadata', setSpeed);

  });

  /* Videos marked data-play-in-view load and play only while on screen,
     so the page doesn't download them up front. Visitors who ask for
     reduced motion get the poster and controls instead. ---------------- */

  var inView = document.querySelectorAll('video[data-play-in-view]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduceMotion || !('IntersectionObserver' in window)) {
    inView.forEach(function (video) { video.controls = true; });
  } else {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (entry.isIntersecting) {
          var playing = video.play();
          if (playing && playing.catch) playing.catch(function () { video.controls = true; });
        } else {
          video.pause();
        }
      });
    }, { threshold: 0.35 });
    inView.forEach(function (video) { videoObserver.observe(video); });
  }

  /* Footer year --------------------------------------------------- */

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
