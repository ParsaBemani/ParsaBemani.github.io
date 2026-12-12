/* ==========================================================================
   SITE JAVASCRIPT
   A few small, independent features. Each one quietly does nothing if the
   elements it needs aren't on the current page, so this single file can be
   loaded everywhere.

   1. Mobile menu toggle
   2. Header height -> --header-h (parks the sticky section nav)
   3. Masters section-nav dropdowns (Courses, Rotations)
   4. Courses wheel menu (home page and Masters hub)
   5. Footer year
   6. Work slideshows (course pages)
   7. Document viewer expand/collapse (course pages)
   ========================================================================== */

document.addEventListener('DOMContentLoaded', function () {

  /* ------------------------------------------------------------------
     1. MOBILE MENU TOGGLE
     Shows/hides the nav below 900px wide (see the media query in style.css).
     ------------------------------------------------------------------ */

  var navToggle = document.querySelector('.nav-toggle');
  var siteNav = document.querySelector('.site-nav');

  if (navToggle && siteNav) {
    navToggle.addEventListener('click', function () {
      var isOpen = siteNav.classList.toggle('is-open');
      navToggle.setAttribute('aria-expanded', String(isOpen));
    });
  }


  /* ------------------------------------------------------------------
     2. HEADER HEIGHT -> --header-h
     The Masters section nav is sticky and has to park exactly under the
     sticky header. Rather than hard-coding that height in the CSS and
     hoping it never changes, measure the real header and publish it as a
     custom property. style.css falls back to 67px if this never runs.
     ------------------------------------------------------------------ */

  var siteHeader = document.querySelector('.site-header');

  if (siteHeader) {
    var syncHeaderHeight = function () {
      var h = Math.round(siteHeader.getBoundingClientRect().height);
      document.documentElement.style.setProperty('--header-h', h + 'px');
    };

    syncHeaderHeight();
    window.addEventListener('resize', syncHeaderHeight);
  }


  /* ------------------------------------------------------------------
     3. MASTERS SECTION-NAV COURSES DROPDOWN
     The Courses item in the Masters sub-navigation bar. Three separate
     menus can be on screen at once (main mobile nav, this, and the
     Courses wheel), so each uses its own selectors and its own state —
     nothing here touches the other two.
     ------------------------------------------------------------------ */

  // Every .subnav-toggle opens the menu named by its aria-controls
  // (Courses -> #subnav-courses, Rotations -> #subnav-rotations). Only one
  // can be open at a time.
  var subnavPairs = [];
  document.querySelectorAll('.subnav-toggle').forEach(function (toggle) {
    var menu = document.getElementById(toggle.getAttribute('aria-controls'));
    if (menu) { subnavPairs.push({ toggle: toggle, menu: menu }); }
  });

  if (subnavPairs.length) {

    // setSubnavMenu(false) closes every menu; setSubnavMenu(true, pair)
    // opens that one and closes the rest.
    var setSubnavMenu = function (open, pair) {
      subnavPairs.forEach(function (p) {
        var isOpen = open && p === pair;
        p.toggle.setAttribute('aria-expanded', String(isOpen));
        p.menu.hidden = !isOpen;
      });
    };

    subnavPairs.forEach(function (pair) {
      pair.toggle.addEventListener('click', function (event) {
        event.stopPropagation();  // don't trip the outside-click handler below
        // Shut the Courses wheel if it's open, so only one menu shows at a
        // time. setCourseWheel is declared further down; by the time a click
        // can happen it has been assigned.
        if (typeof setCourseWheel === 'function') { setCourseWheel(false); }
        setSubnavMenu(pair.toggle.getAttribute('aria-expanded') !== 'true', pair);
      });

      // Clicking a link inside shouldn't close the menu before the
      // browser has started navigating.
      pair.menu.addEventListener('click', function (event) {
        event.stopPropagation();
      });
    });

    document.addEventListener('click', function () {
      setSubnavMenu(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key !== 'Escape') { return; }
      var open = subnavPairs.filter(function (p) { return !p.menu.hidden; })[0];
      setSubnavMenu(false);
      if (open) { open.toggle.focus(); }
    });
  }


  /* ------------------------------------------------------------------
     4. COURSES WHEEL (home page and Masters hub)
     Clicking the Courses tile fans three slots out from its centre, evenly
     spaced 120° apart. The hub doubles as the close button. Also closes
     on a click elsewhere, on Escape, or on a real course link (after the
     browser has started navigating, so the collapse animation doesn't
     visibly race the page unload).
     ------------------------------------------------------------------ */

  var courseTrigger = document.querySelector('.course-trigger');
  var courseWheel = document.getElementById('courses-wheel');
  var wheelHub = courseWheel && courseWheel.querySelector('.wheel-hub');

  if (courseTrigger && courseWheel) {

    var setCourseWheel = function (open) {
      courseTrigger.setAttribute('aria-expanded', String(open));
      courseWheel.classList.toggle('is-open', open);
    };

    courseTrigger.addEventListener('click', function (event) {
      event.stopPropagation();  // don't trip the outside-click handler below
      // Shut the section-nav dropdown if it's open — same reason as above.
      if (typeof setSubnavMenu === 'function') { setSubnavMenu(false); }
      setCourseWheel(courseTrigger.getAttribute('aria-expanded') !== 'true');
    });

    // Clicking the hub closes the wheel without navigating anywhere.
    if (wheelHub) {
      wheelHub.addEventListener('click', function (event) {
        event.stopPropagation();
        setCourseWheel(false);
      });
    }

    // Clicking elsewhere inside the wheel (e.g. a course link) shouldn't
    // trip the outside-click handler before the browser can navigate.
    courseWheel.addEventListener('click', function (event) {
      event.stopPropagation();
    });

    document.addEventListener('click', function () {
      setCourseWheel(false);
    });

    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape') {
        setCourseWheel(false);
        courseTrigger.focus();
      }
    });
  }


  /* ------------------------------------------------------------------
     5. FOOTER YEAR
     Keeps the copyright year current without editing every page.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = String(new Date().getFullYear());
  });


  /* ------------------------------------------------------------------
     6. WORK SLIDESHOWS (course pages, Selected work)
     The track scrolls natively (swipe / trackpad); this adds the arrow
     buttons, the "2 / 5" counter, and left/right keys when it has focus.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-slideshow]').forEach(function (show) {
    var track = show.querySelector('.slideshow-track');
    var slides = track ? track.children : [];
    var count = show.querySelector('.slideshow-count');
    var prev = show.querySelector('.slideshow-btn[data-dir="-1"]');
    var next = show.querySelector('.slideshow-btn[data-dir="1"]');
    if (!track || !slides.length) { return; }

    var current = function () {
      return Math.round(track.scrollLeft / Math.max(track.clientWidth, 1));
    };
    var update = function (target) {
      var i = typeof target === 'number' ? target : current();
      if (count) { count.textContent = (i + 1) + ' / ' + slides.length; }
      if (prev) { prev.disabled = i <= 0; }
      if (next) { next.disabled = i >= slides.length - 1; }
    };
    var go = function (dir) {
      var i = Math.min(Math.max(current() + dir, 0), slides.length - 1);
      track.scrollTo({ left: i * track.clientWidth });
      update(i);
    };

    [prev, next].forEach(function (btn) {
      if (btn) {
        btn.addEventListener('click', function () { go(Number(btn.dataset.dir)); });
      }
    });
    track.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowLeft') { event.preventDefault(); go(-1); }
      if (event.key === 'ArrowRight') { event.preventDefault(); go(1); }
    });
    track.addEventListener('scroll', function () { update(); });
    window.addEventListener('resize', function () { update(); });
    update();
  });


  /* ------------------------------------------------------------------
     7. DOCUMENT VIEWER (course pages, Selected work)
     Expand lets the page column grow to its full height; Collapse puts
     the short scrolling window back and returns to the top.
     ------------------------------------------------------------------ */

  document.querySelectorAll('[data-doc-viewer]').forEach(function (viewer) {
    var toggle = viewer.querySelector('.doc-viewer-toggle');
    var pages = viewer.querySelector('.doc-viewer-pages');
    if (!toggle || !pages) { return; }

    toggle.addEventListener('click', function () {
      var open = viewer.classList.toggle('is-expanded');
      toggle.setAttribute('aria-expanded', String(open));
      toggle.textContent = open ? 'Collapse' : 'Expand';
      if (!open) {
        pages.scrollTop = 0;
        viewer.scrollIntoView({ block: 'nearest' });
      }
    });
  });

});
