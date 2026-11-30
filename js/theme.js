/* Light and dark mode, for both pages (index.html and app.html).

   This file is loaded in <head>, before the stylesheets, so it can set the theme before the page is drawn.
   Without that, a reader in light mode would see a dark page flash first.

   How the theme is chosen:
   1. If the reader has pressed the theme button before, their choice is kept in localStorage and used.
   2. Otherwise the page follows the computer's own setting (prefers-color-scheme), and keeps following it
      if that setting changes while the page is open.
   The chosen theme is written to <html data-theme="light|dark">. All the colours live in CSS custom
   properties in base.css (and landing.css), and the light values replace the dark ones under
   [data-theme="light"], so no other file needs to know which theme is on. */
(function (root) {
  'use strict';

  var KEY = 'narrow-theme';
  /* The colour of the browser's own toolbar on phones, matched to each theme's page colour (--void). */
  var BAR = { dark: '#000000', light: '#f6f6f4' };

  /* Decides the theme. `saved` is what localStorage holds (or null), `systemLight` is true when the
     computer asks for light mode. Kept free of the browser so tests/theme.test.js can check it in Node. */
  function pickTheme(saved, systemLight) {
    if (saved === 'light' || saved === 'dark') return saved;
    return systemLight ? 'light' : 'dark';
  }

  /* The theme the button switches to. */
  function otherTheme(theme) { return theme === 'light' ? 'dark' : 'light'; }

  if (typeof module !== 'undefined' && module.exports) { module.exports = { pickTheme: pickTheme, otherTheme: otherTheme }; return; }

  var doc = root.document;
  var html = doc.documentElement;
  var system = root.matchMedia ? root.matchMedia('(prefers-color-scheme: light)') : null;

  /* localStorage can be switched off or blocked (Safari on file://, private windows), so every read and
     write is allowed to fail. The theme then simply is not remembered. */
  function readSaved() { try { return root.localStorage.getItem(KEY); } catch (e) { return null; } }
  function save(theme) { try { root.localStorage.setItem(KEY, theme); } catch (e) { /* not remembered */ } }

  /* Puts a theme on the page: the data attribute the CSS reads, the browser toolbar colour, and the
     state of every theme button. */
  function apply(theme) {
    html.setAttribute('data-theme', theme);
    var bar = doc.querySelector('meta[name="theme-color"]');
    if (bar) bar.setAttribute('content', BAR[theme]);
    var buttons = doc.querySelectorAll('[data-theme-toggle]');
    for (var i = 0; i < buttons.length; i++) {
      // aria-pressed tells a screen reader whether light mode is on; the button's label says "Light mode".
      buttons[i].setAttribute('aria-pressed', String(theme === 'light'));
      buttons[i].title = theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode';
    }
  }

  apply(pickTheme(readSaved(), system && system.matches));

  // The buttons are further down the page, so their state is set again once they exist.
  doc.addEventListener('DOMContentLoaded', function () { apply(html.getAttribute('data-theme')); });

  // One listener for every theme button, now and later.
  doc.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-theme-toggle]');
    if (!button) return;
    var next = otherTheme(html.getAttribute('data-theme'));
    save(next);
    apply(next);
  });

  // Follow the computer's setting, but only until the reader has made their own choice.
  if (system && system.addEventListener) {
    system.addEventListener('change', function (event) {
      if (!readSaved()) apply(event.matches ? 'light' : 'dark');
    });
  }
})(typeof window !== 'undefined' ? window : this);
