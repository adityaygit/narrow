/* Case intro screen. Registers on window.NarrowApp (see js/app/core.js). */
(function () {
  'use strict';
  var A = window.NarrowApp;
  var esc = A.esc, save = A.save, render = A.render, backLink = A.backLink;

  /* "Where things are": a line drawing of the desktop workspace (viewBox 640x380 = bar 28, editor 1.15fr | side 1fr,
     console band 24% of the body). No text inside the SVG; the ordered list carries the meaning and hovering an item
     lifts its zone (css/intro.css). Markers are HTML so they keep their size when the drawing scales. */
  var MAP_ITEMS = [
    ['The brief', 'What the function should do, and what went wrong.', 8, 36],
    ['The code', "The function you're debugging. You can't edit it until the fix step.", 8, 96],
    ['Your work', 'Predict and run tests, then explain the bug and fix it.', 346, 32],
    ['Console', 'Every run, printed the way Python would show it.', 4, 300]
  ];
  var chev = function (x, y) { return 'M' + x + ' ' + (y - 3) + 'l3 3-3 3M' + (x + 5) + ' ' + (y - 3) + 'l3 3-3 3M' + (x + 10) + ' ' + (y - 3) + 'l3 3-3 3'; };
  var card = function (y) {
    return '<rect class="m-card" x="354" y="' + y + '" width="274" height="100" rx="6"/>' +
      '<rect class="m-box" x="364" y="' + (y + 10) + '" width="10" height="10" rx="2.5"/>' +
      '<path class="m-ink" d="M382 ' + (y + 15) + 'h48M584 ' + (y + 15) + 'h34"/>' +
      '<path class="m-rule" d="M364 ' + (y + 34) + 'h254M364 ' + (y + 52) + 'h254"/>' +
      '<path class="m-ink" d="M364 ' + (y + 43) + 'h26M430 ' + (y + 43) + 'h16M364 ' + (y + 61) + 'h30M430 ' + (y + 61) + 'h16M364 ' + (y + 77) + 'h150"/>' +
      '<rect class="m-box" x="364" y="' + (y + 84) + '" width="34" height="10" rx="5"/>';
  };
  var MAP = '' +
    '<section class="intro-map" aria-labelledby="intro-map-h">' +
      '<h2 class="b-label" id="intro-map-h">Where things are</h2>' +
      '<div class="intro-map-body">' +
        '<div class="intro-map-art">' +
          '<svg viewBox="0 0 640 380" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
            '<path class="m-side" d="M342 28H640V372a8 8 0 0 1-8 8H342Z"/>' +
            /* bar: back, title, kind pill, six steps, restart */
            '<path class="m-ink" d="M16 14h8M16 14l3-3M16 14l3 3"/><path class="m-strong" d="M32 14h44"/>' +
            '<rect class="m-box" x="84" y="9" width="22" height="10" rx="5"/>' +
            [404, 434, 464, 494, 524, 554].map(function (x) { return '<rect class="m-box" x="' + x + '" y="9" width="10" height="10" rx="2.5"/><path class="m-ink" d="M' + (x + 14) + ' 14h8"/>'; }).join('') +
            '<rect class="m-box" x="598" y="8" width="30" height="12" rx="6"/>' +
            '<path class="m-rule" d="M0 28H640M342 28V380M0 296H342"/>' +
            /* 1 brief: requirement + bug report */
            '<rect class="m-panel" x="12" y="40" width="155" height="48" rx="4"/><rect class="m-panel" x="175" y="40" width="155" height="48" rx="4"/>' +
            '<path class="m-faint" d="M20 51h22M183 51h22"/><path class="m-ink" d="M20 63h132M20 73h96M183 63h124M183 73h70"/>' +
            /* 2 code: file tab, read-only, two lines, suspect gutter tick, inspect tag */
            '<rect class="m-panel m-file" x="12" y="100" width="318" height="72" rx="4"/>' +
            '<path class="m-rule" d="M12 118H330M64 100V118"/><path class="m-ink" d="M20 109h34"/><path class="m-faint" d="M298 109h24"/>' +
            '<path class="m-faint" d="M22 134h2M22 152h2"/><path class="m-ink" d="M34 134h14M54 134h64M46 152h14M66 152h44"/>' +
            '<path class="m-tick" d="M15 147v10"/>' +
            '<circle class="m-faint" cx="290" cy="152" r="3"/><path class="m-faint" d="M292.5 154.5l2 2M298 152h12"/><rect class="m-box" x="316" y="147" width="8" height="10" rx="2"/>' +
            /* 4 console: title, note, >>> calls with output */
            '<path class="m-strong" d="M12 308h26"/><path class="m-faint" d="M230 308h100"/><path class="m-rule" d="M0 316H342"/>' +
            '<path class="m-ink" d="' + chev(12, 330) + 'M32 330h46M12 342h18' + chev(12, 368) + 'M32 368h46"/><path class="m-faint" d="M12 354h150"/>' +
            /* 3 work: tabs, two test cards, shortcut bar */
            '<path class="m-strong" d="M366 39h18"/><path class="m-sel" d="M362 50h26"/><path class="m-ink" d="M402 39h20M446 39h16"/>' +
            '<rect class="m-box" x="426" y="34" width="10" height="10" rx="5"/><rect class="m-box" x="466" y="34" width="10" height="10" rx="5"/>' +
            '<path class="m-rule" d="M342 50H640M342 356H640"/>' +
            card(62) + card(172) +
            '<rect class="m-box" x="354" y="362" width="8" height="10" rx="2"/><rect class="m-box" x="392" y="362" width="8" height="10" rx="2"/><rect class="m-box" x="430" y="362" width="8" height="10" rx="2"/>' +
            '<path class="m-faint" d="M366 367h16M404 367h14M442 367h18"/><rect class="m-box" x="594" y="361" width="34" height="12" rx="6"/>' +
            '<rect class="m-frame" x=".5" y=".5" width="639" height="379" rx="8"/>' +
            /* zone outlines, 4 units outside the region like the tour ring; shown on hover */
            '<rect class="m-zone" data-z="1" x="8" y="36" width="326" height="56" rx="7"/>' +
            '<rect class="m-zone" data-z="2" x="8" y="96" width="326" height="80" rx="7"/>' +
            '<rect class="m-zone" data-z="3" x="346" y="32" width="290" height="344" rx="6"/>' +
            '<rect class="m-zone" data-z="4" x="4" y="300" width="334" height="76" rx="5"/>' +
          '</svg>' +
          MAP_ITEMS.map(function (m, i) {
            return '<span class="b-step-num intro-map-pin" data-z="' + (i + 1) + '" style="left:' + (m[2] / 6.4) + '%;top:' + (m[3] / 3.8) + '%" aria-hidden="true">' + (i + 1) + '</span>';
          }).join('') +
        '</div>' +
        '<ol class="intro-map-list" role="list">' +
          MAP_ITEMS.map(function (m, i) {
            return '<li data-z="' + (i + 1) + '"><span class="b-step-num" aria-hidden="true">' + (i + 1) + '</span><div><h3>' + esc(m[0]) + '</h3><p>' + esc(m[1]) + '</p></div></li>';
          }).join('') +
        '</ol>' +
      '</div>' +
    '</section>';

  // The case intro: the requirement and the bug report, the workspace map for the guided case, and the two
  // ways in: Start case (the six-step method) or Practice in real Python (js/app/views-python.js).
  function viewIntro(c) {
    return '' +
      '<div class="container intro">' +
        backLink() +
        '<p class="section-tag">Case ' + c.number + ' · ' + (c.kind === 'guided' ? 'Guided' : 'Independent') + '</p>' +
        '<h1 class="section-title" tabindex="-1">' + esc(c.title) + '</h1>' +
        '<p class="section-desc">' + esc(c.blurb) + '</p>' +
        '<div class="card intro-card">' +
          '<div class="b-panel"><h2 class="b-label">Requirement</h2><p class="intro-req">' + A.prose(c.requirement) + '</p></div>' +
          '<div class="b-panel"><h2 class="b-label">Bug report</h2><p class="intro-report">' + A.prose(c.report) + '</p></div>' +
        '</div>' +
        (c.kind === 'guided' ? MAP : '') +
        '<div class="intro-actions"><button type="button" class="btn btn-primary btn-lg" data-action="begin" data-key="begin">Start case</button>' +
          '<a class="btn btn-ghost btn-lg" href="#/python/' + c.id + '">Practice in real Python</a></div>' +
      '</div>';
  }

  // Start case: moves the run from its intro to the workspace.
  A.actions['begin'] = function (c, run) {
    run.phase = 'investigate'; save(); A.lastRoute = null; render();
    A.announce('Case started. Step 2 of 6: predict.');
  };

  A.v.viewIntro = viewIntro;
})();
