/* Tutorial notice + guided walkthrough for the hand-built tutorial pages.
   ponytail: the Performance Analyst tutorial carries its own inline copy of this engine
   (scripts/build-pa-tutorial.py); fold the two together if a third change has to be made twice.

   FxTutorial({
     intro: 'One sentence shown on the choice popup, saying what the walkthrough covers.',
     steps: [{ target: 'css selector' (omit for a centred closing card), title, body: ['paragraph', ...],
               enter() / leave()  run when the step opens / is left, so no step depends on the reader having clicked,
               advanceOn: 'css selector'  clicking it on the page moves on, like Next,
               plain: true  ring only, for targets that already dim the page }],
     onAlone()  called when the reader picks "Explore on my own",
     onStop()   called whenever the walkthrough ends
   })
   Any element with class "fx-walk-start" restarts the walkthrough. */
function FxTutorial(opt) {
  var STEPS = opt.steps;
  var d = document.createElement('dialog');
  d.className = 'fx-notice'; d.id = 'fx-notice';
  d.innerHTML =
    '<section><h2>This is a tutorial</h2>' +
    '<p>For this walkthrough, every Influencer and every post on this page has been replaced with imaginary placeholders.</p>' +
    '<p>The names, photos, posts and figures are illustrative examples only. They do not represent real people or real performance.</p>' +
    '<button type="button" data-next autofocus>Got it</button><div class="fx-pick-list" hidden><p class="fx-pick-q">Which product would you like to explore?</p><button type="button" class="fx-pick" data-href="PA-tutorial-v1.html"><strong>Performance Analyst</strong>See what&rsquo;s working across your Influencer program, and why.</button><button type="button" class="fx-pick" data-href="Brief_Curator-tutorial-v1.html"><strong>Brief Curator</strong>Build, send and follow up on a brief for an Influencer.</button><button type="button" class="fx-pick" data-href="Influencer_Recruiter-tutorial-v1.html"><strong>Influencer Recruiter</strong>Discover new Influencers who fit your audience and goals.</button></div></section>' +
    '<section hidden><h2>How would you like to learn?</h2><p data-intro></p>' +
    '<p>Or close this and explore the page at your own pace.</p>' +
    '<button type="button" data-guided>Start the guided walkthrough</button>' +
    '<button type="button" data-own class="is-secondary">Explore on my own</button></section>';
  d.querySelector('[data-intro]').textContent = opt.intro;
  document.body.appendChild(d);
  var parts = d.querySelectorAll('section');
  function choose() { parts[0].hidden = true; parts[1].hidden = false; d.querySelector('[data-guided]').focus(); }
  function alone() { d.close(); if (opt.onAlone) opt.onAlone(); }

  var at = -1, spot, card, side, last, still, since, frame, scrolled, nudged;
  function seen(sel) { return Array.prototype.filter.call(document.querySelectorAll(sel), function (e) { return e.getClientRects().length; })[0]; }
  function target() { var s = STEPS[at]; return s.target && seen(s.target); }
  // Which side of the target the card sits on. Chosen once per step, when the page has stopped
  // scrolling, so the card never hops between sides while the target moves through the window.
  function pick(r, w, h) {
    var pad = 8, gap = 16, vw = innerWidth, vh = innerHeight;
    if (r.right + pad + gap + w <= vw - 16) return 'right';
    if (r.left - pad - gap - w >= 16) return 'left';
    if (r.bottom + pad + gap + h <= vh - 16) return 'below';
    if (r.top - pad - gap - h >= 16) return 'above';
    return 'corner';
  }
  function put(r) {
    var pad = 8, gap = 16, vw = innerWidth, vh = innerHeight, w = card.offsetWidth, h = card.offsetHeight;
    var cy = function (y) { return Math.max(16, Math.min(y, vh - h - 16)); }, cx = function (x) { return Math.max(16, Math.min(x, vw - w - 16)); };
    var x = side === 'right' ? r.right + pad + gap : side === 'left' ? r.left - pad - gap - w : side === 'corner' ? vw - w - 16 : cx(r.left - pad);
    var y = side === 'below' ? r.bottom + pad + gap : side === 'above' ? r.top - pad - gap - h : side === 'corner' ? vh - h - 16 : cy(r.top - pad);
    card.style.left = x + 'px'; card.style.top = y + 'px';
  }
  // Every frame: the spotlight sits exactly on the target (it rides the page's scroll instead of
  // chasing it). The card appears once the target has stopped moving.
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (at < 0) return;
    if (!STEPS[at].target) {      // a closing card with nothing to point at: centred
      spot.style.cssText = 'top:50%;left:50%;width:0;height:0';
      card.style.left = (innerWidth - card.offsetWidth) / 2 + 'px'; card.style.top = Math.max(16, (innerHeight - card.offsetHeight) / 2) + 'px';
      if (!side) { side = 'center'; reveal(); }
      return;
    }
    var el = target();
    if (!el) return;
    if (!scrolled) {      // once the target exists (a step may have just made the page render it)
      scrolled = true; since = now;
      el.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: el.getBoundingClientRect().height > innerHeight * 0.7 ? 'start' : 'center' });
    }
    var r = el.getBoundingClientRect(), pad = 8, key = [r.top, r.left, r.width, r.height, innerWidth, innerHeight].join();
    if (key !== last) {
      last = key; still = 0;
      spot.style.cssText = 'top:' + (r.top - pad) + 'px;left:' + (r.left - pad) + 'px;width:' + (r.width + 2 * pad) + 'px;height:' + (r.height + 2 * pad) + 'px';
      if (side) put(r);
    } else still += 1;
    if (!side && (still >= 6 || now - since > 1200)) {
      var where = pick(r, card.offsetWidth, card.offsetHeight);
      // No room beside a full-width target: bring it to the top of the window once, so the card fits underneath.
      if (where === 'corner' && !nudged && r.height + card.offsetHeight + 64 <= innerHeight && Math.abs(r.top - 24) > 4) {
        nudged = true; still = 0; since = now;
        scrollBy({ top: r.top - 24, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
        return;
      }
      side = where; put(r); reveal();
    }
  }
  function reveal() { card.classList.remove('is-hidden'); card.querySelector('[data-walk="next"]').focus({ preventScroll: true }); }
  function show(i) {
    at = i; side = null; last = null; still = 0; since = performance.now(); scrolled = false; nudged = false;
    card.classList.add('is-hidden');
    var s = STEPS[i];
    card.innerHTML = '<small>Step ' + (i + 1) + ' of ' + STEPS.length + '</small><h3></h3><div></div><footer>' +
      '<button type="button" data-walk="exit">Exit walkthrough</button><button type="button" data-walk="back">Back</button>' +
      '<button type="button" data-walk="next">' + (i === STEPS.length - 1 ? 'Finish' : 'Next') + '</button></footer>';
    card.querySelector('h3').textContent = s.title;
    s.body.forEach(function (t) { var p = document.createElement('p'); p.textContent = t; card.querySelector('div').appendChild(p); });
    card.querySelector('[data-walk="back"]').disabled = i === 0;
    spot.classList.toggle('is-plain', !!s.plain); spot.classList.toggle('is-none', !s.target);
    if (s.enter) s.enter();
  }
  function clicked(e) {
    var s = at >= 0 && STEPS[at];
    if (s && s.advanceOn && e.target.closest && e.target.closest(s.advanceOn)) setTimeout(function () { step(1); }, 0);
  }
  function leave() { var s = at >= 0 && STEPS[at]; if (s && s.leave) s.leave(); }
  function stop() {
    if (at < 0) return;
    leave(); at = -1;
    document.documentElement.classList.remove('fx-walking');
    cancelAnimationFrame(frame);
    spot.remove(); card.remove();
    document.removeEventListener('keydown', keys); document.removeEventListener('click', clicked, true);
    if (opt.onStop) opt.onStop();
  }
  function step(n) { var i = at + n; if (i >= STEPS.length) stop(); else if (i >= 0) { leave(); show(i); } }
  function keys(e) { if (e.key === 'Escape') stop(); else if (e.key === 'ArrowRight') step(1); else if (e.key === 'ArrowLeft') step(-1); }
  function start() {
    if (at >= 0) return;
    document.documentElement.classList.add('fx-walking');
    spot = document.createElement('div'); spot.className = 'fx-walk-spot';
    card = document.createElement('div'); card.className = 'fx-walk-card'; card.setAttribute('role', 'dialog'); card.setAttribute('aria-label', 'Guided walkthrough');
    card.addEventListener('click', function (e) {
      var b = e.target.closest('[data-walk]');
      if (b) { var a = b.getAttribute('data-walk'); if (a === 'exit') stop(); else step(a === 'next' ? 1 : -1); }
    });
    document.body.appendChild(spot); document.body.appendChild(card);
    document.addEventListener('keydown', keys); document.addEventListener('click', clicked, true);
    show(0);
    frame = requestAnimationFrame(tick);
  }
  d.querySelector('[data-next]').addEventListener('click', choose);
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-href]');
    if (!b) return;
    var href = b.getAttribute('data-href');
    if (location.pathname.split('/').pop() === href) return choose();
    try { sessionStorage.setItem('fx-picked', '1'); } catch (x) {}
    if (!(window.flowNavigate && window.flowNavigate(href))) location.href = href;
  });
  d.querySelector('[data-own]').addEventListener('click', alone);
  d.querySelector('[data-guided]').addEventListener('click', function () { d.close(); start(); });
  // Esc never skips the notice: on the first step it moves on, on the second it means "on my own".
  d.addEventListener('cancel', function (e) { e.preventDefault(); if (parts[1].hidden) choose(); else alone(); });
  document.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.fx-walk-start')) start(); });
  var picked, picking;
  try { picked = sessionStorage.getItem('fx-picked'); picking = sessionStorage.getItem('fx-choose'); sessionStorage.removeItem('fx-picked'); sessionStorage.removeItem('fx-choose'); } catch (x) {}
  if (picking) { d.querySelector('[data-next]').hidden = true; d.querySelector('.fx-pick-list').hidden = false; }
  d.showModal();
  // No card starts out looking selected: some browsers focus the first button whatever autofocus says.
  if (picked) choose(); else if (picking && document.activeElement) document.activeElement.blur();
  return (window.fxWalkthrough = { start: start, stop: stop });
}
