/* Narrow account sync: optional email sign-in (Supabase magic link) that keeps progress
   in step across devices. The app works fully without it; local storage stays the source
   the app reads from, and this file mirrors it to one row per user. */
(function () {
  'use strict';

  var cfg = window.NARROW_CONFIG;
  var P = window.NarrowProgress;
  var btn = document.getElementById('account-btn');
  var dlg = document.getElementById('account');
  if (!cfg || !cfg.supabaseUrl || !window.supabase || !btn || !dlg) return;

  var sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, { auth: { flowType: 'pkce' } });
  var user = null;
  var pulled = false;
  var pending = null;
  var timer = null;
  var form = dlg.querySelector('form');
  var email = document.getElementById('account-email');
  var msg = document.getElementById('account-msg');
  var signedOut = document.getElementById('account-out');
  var signedIn = document.getElementById('account-in');

  function localStore() { try { return P.createStore(window.localStorage); } catch (e) { return P.createStore(null); } }

  function flush() {
    var s = pending; pending = null;
    if (!s || !user) return;
    sb.from('progress').upsert({ user_id: user.id, data: s, updated_at: new Date().toISOString() })
      .then(function (r) { if (r.error) console.warn('Narrow sync failed:', r.error.message); });
  }

  // Called by app.js after every local save. Debounced so rapid actions make one request.
  function push(state) {
    if (!user || !pulled) return;
    pending = JSON.parse(JSON.stringify(state));
    clearTimeout(timer);
    timer = setTimeout(flush, 800);
  }

  // Once per page load after sign-in: merge cloud and local, then make both equal.
  function pull() {
    return sb.from('progress').select('data').eq('user_id', user.id).maybeSingle().then(function (r) {
      if (r.error) { console.warn('Narrow sync failed:', r.error.message); return; }
      var store = localStore();
      var local = store.load();
      var merged = P.mergeStates(local, r.data ? r.data.data : null);
      pulled = true;
      pending = merged; flush();
      if (JSON.stringify(merged) !== JSON.stringify(local)) {
        store.save(merged);
        location.reload(); // app.js holds state in memory; reload is the simplest way to pick up the merge
      }
    });
  }

  function render() {
    btn.hidden = false;
    btn.textContent = user ? 'Synced' : 'Sign in';
    btn.setAttribute('aria-label', user ? 'Account: signed in as ' + user.email : 'Sign in to sync progress');
    signedOut.hidden = !!user;
    signedIn.hidden = !user;
    if (user) document.getElementById('account-who').textContent = user.email;
  }

  sb.auth.onAuthStateChange(function (event, session) {
    user = session ? session.user : null;
    if (user && !pulled) setTimeout(pull, 0); // never call Supabase inside this callback directly
    if (!user) pulled = false;
    render();
  });

  // Drop ?code= from the address bar once Supabase has exchanged it.
  if (/[?&]code=/.test(location.search)) {
    sb.auth.getSession().then(function () { history.replaceState(null, '', location.pathname + location.hash); });
  }

  btn.addEventListener('click', function () { msg.textContent = ''; dlg.showModal(); (user ? dlg.querySelector('#account-signout') : email).focus(); });
  dlg.querySelector('#account-close').addEventListener('click', function () { dlg.close(); });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var address = email.value.trim();
    if (!email.checkValidity() || !address) { msg.textContent = 'Enter a valid email address.'; return; }
    msg.textContent = 'Sending…';
    sb.auth.signInWithOtp({ email: address, options: { emailRedirectTo: location.origin + '/app.html' } }).then(function (r) {
      msg.textContent = r.error
        ? 'Couldn’t send the link: ' + r.error.message
        : 'Check ' + address + ' for a sign-in link. Open it in this browser.';
    }, function () { msg.textContent = 'Couldn’t reach the sign-in service. Are you offline?'; });
  });

  dlg.querySelector('#account-signout').addEventListener('click', function () {
    flush();
    sb.auth.signOut().then(function () { dlg.close(); });
  });

  window.NarrowSync = { push: push };
  render();
})();
