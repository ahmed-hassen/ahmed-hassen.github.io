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

  /* Videos marked data-play-in-view autoplay (muted, inline), which phones
     allow; this pauses them while they're off screen and resumes them when
     they come back. Visitors who ask for reduced motion get a paused video
     with controls instead. ---------------------------------------------- */

  var inView = document.querySelectorAll('video[data-play-in-view]');
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  var tryPlay = function (video) {
    video.muted = true;  // some mobile browsers check the property, not the attribute
    var playing = video.play();
    if (playing && playing.catch) playing.catch(function () { video.controls = true; });
  };

  if (reduceMotion) {
    inView.forEach(function (video) {
      video.autoplay = false;
      video.pause();
      video.controls = true;
    });
  } else if ('IntersectionObserver' in window) {
    var videoObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) tryPlay(entry.target);
        else entry.target.pause();
      });
    }, { threshold: 0.25 });
    inView.forEach(function (video) { videoObserver.observe(video); });
  } else {
    inView.forEach(tryPlay);
  }

  /* Light/dark switch -------------------------------------------- */

  var root = document.documentElement;
  var themeToggle = document.querySelector('.theme-toggle');
  var systemDark = window.matchMedia('(prefers-color-scheme: dark)');

  var applyTheme = function (theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute('aria-label',
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  };
  var savedTheme = function () {
    try { return localStorage.getItem('theme'); } catch (e) { return null; }
  };

  applyTheme(root.getAttribute('data-theme') || (systemDark.matches ? 'dark' : 'light'));

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  // Until the visitor picks a theme, follow their system setting live.
  var onSystemChange = function (e) {
    if (!savedTheme()) applyTheme(e.matches ? 'dark' : 'light');
  };
  if (systemDark.addEventListener) systemDark.addEventListener('change', onSystemChange);
  else if (systemDark.addListener) systemDark.addListener(onSystemChange);

  /* Footer year --------------------------------------------------- */

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
