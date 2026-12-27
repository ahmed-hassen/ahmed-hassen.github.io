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

  /* Before/after slider: the video holds the camera view (top half) and
     the segmentation (bottom half). Each frame is drawn to the canvas with
     the camera on the left of the handle and the model output on the right.
     The range input does the dragging and keyboard control. ------------- */

  document.querySelectorAll('[data-compare]').forEach(function (box) {
    var video = box.querySelector('.compare-src');
    var canvas = box.querySelector('.compare-canvas');
    var range = box.querySelector('.compare-range');
    var ctx = canvas && canvas.getContext && canvas.getContext('2d');
    if (!video || !canvas || !range || !ctx) return;

    var draw = function () {
      if (video.readyState < 2) return;
      var w = canvas.width, h = canvas.height;
      var half = video.videoHeight / 2;
      var vw = video.videoWidth;
      var split = Math.round(w * range.value / 100);
      // Segmentation across the whole frame, then the camera view on the left
      ctx.drawImage(video, 0, half, vw, half, 0, 0, w, h);
      if (split > 0) {
        var sx = vw * split / w;
        ctx.drawImage(video, 0, 0, sx, half, 0, 0, split, h);
      }
    };

    var setPos = function () {
      box.style.setProperty('--pos', range.value + '%');
      draw();
    };

    range.addEventListener('input', function () {
      box.classList.add('was-used');
      setPos();
    });

    // Redraw on every new video frame (or animation frame as a fallback)
    var loop = function () {
      draw();
      if (video.requestVideoFrameCallback) video.requestVideoFrameCallback(loop);
      else requestAnimationFrame(loop);
    };

    var start = function () {
      box.classList.add('is-ready');
      setPos();
      loop();
    };
    if (video.readyState >= 2) start();
    else video.addEventListener('loadeddata', start, { once: true });
    video.addEventListener('seeked', draw);
  });

  /* Proof numbers count up once when they come into view. The final
     value stays in the page for screen readers; only the visible digits
     animate. Skipped for reduced motion. ------------------------------- */

  var counters = document.querySelectorAll('.stat-num[data-count]');
  var reduceMotionCount = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (counters.length && !reduceMotionCount && 'IntersectionObserver' in window) {
    var formatNumber = function (value, decimals) {
      return value.toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    };

    var runCounter = function (el) {
      var target = parseFloat(el.dataset.count);
      var decimals = parseInt(el.dataset.decimals || '0', 10);
      var suffix = el.dataset.suffix || '';
      var finalText = el.textContent;
      var start = null;
      var duration = 1400;

      // Screen readers get the final value; the animated digits are hidden.
      var visible = document.createElement('span');
      visible.setAttribute('aria-hidden', 'true');
      var spoken = document.createElement('span');
      spoken.className = 'sr-only';
      spoken.textContent = finalText;
      el.textContent = '';
      el.appendChild(visible);
      el.appendChild(spoken);

      var step = function (now) {
        if (start === null) start = now;
        var t = Math.min((now - start) / duration, 1);
        var eased = 1 - Math.pow(1 - t, 3);
        visible.textContent = t < 1 ? formatNumber(target * eased, decimals) + suffix : finalText;
        if (t < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
      // Safety net: if animation frames are paused, still land on the real value.
      setTimeout(function () { visible.textContent = finalText; }, duration + 200);
    };

    var counterObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        counterObserver.unobserve(entry.target);
        runCounter(entry.target);
      });
    }, { threshold: 0.6 });
    counters.forEach(function (el) { counterObserver.observe(el); });
  }

  /* Light/dark switch -------------------------------------------- */

  var root = document.documentElement;
  var themeToggle = document.querySelector('.theme-toggle');

  var applyTheme = function (theme) {
    root.setAttribute('data-theme', theme);
    if (themeToggle) {
      themeToggle.setAttribute('aria-label',
        theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
    }
  };
  applyTheme(root.getAttribute('data-theme') || 'light');

  if (themeToggle) {
    themeToggle.addEventListener('click', function () {
      var next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try { localStorage.setItem('theme', next); } catch (e) {}
    });
  }

  /* Copy email ---------------------------------------------------- */

  var legacyCopy = function (text) {
    var area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    var ok = false;
    try { ok = document.execCommand('copy'); } catch (e) {}
    document.body.removeChild(area);
    return ok ? Promise.resolve() : Promise.reject();
  };
  var copyText = function (text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () { return legacyCopy(text); });
    }
    return legacyCopy(text);
  };

  document.querySelectorAll('.copy-btn').forEach(function (btn) {
    var status = btn.querySelector('.copy-status');
    var timer;
    btn.addEventListener('click', function () {
      copyText(btn.getAttribute('data-copy')).then(function () {
        btn.classList.remove('is-failed');
        btn.classList.add('is-copied');
        if (status) status.textContent = 'Copied';
        clearTimeout(timer);
        timer = setTimeout(function () {
          btn.classList.remove('is-copied');
          if (status) status.textContent = '';
        }, 1800);
      }, function () {
        btn.classList.add('is-failed');
        if (status) status.textContent = 'Copy failed: select the address';
      });
    });
  });

  /* Footer year --------------------------------------------------- */

  var year = document.getElementById('year');
  if (year) year.textContent = new Date().getFullYear();
})();
