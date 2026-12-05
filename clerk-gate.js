// Beavs Apps sign-in (Clerk). One small file, the same in every app.
// Add this line near the top of <body> on each app page:  <script src="/clerk-gate.js"></script>
//
// - Online and not signed in: a sign-in screen covers the app (Google or email; the password box has the eye button).
// - No internet, or Clerk can't be reached: the app opens anyway, so it still works offline.
// - Signed in: nothing shows. window.BeavsAccount gives { email, signOut() } to the app if it wants them.
//
// This is the PUBLIC Clerk key (safe to show). When Clerk goes to Production, change it to the pk_live_ key.
(function(){
  var KEY = 'pk_test_dGFsZW50ZWQtd2VyZXdvbGYtNTg4Mi5jbGVyay5hY2NvdW50cy5kZXYk';
  if (navigator.onLine === false) return;
  var host; try { host = atob(KEY.replace(/^pk_(test|live)_/, '')).replace(/\$$/, ''); } catch (e) { return; }
  var here = location.pathname + location.search;
  var cover = document.createElement('div');
  cover.id = 'beavs-signin';
  cover.setAttribute('role', 'dialog'); cover.setAttribute('aria-label', 'Sign in');
  cover.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#0A1A3D;color:#fff;overflow:auto;display:none;' +
    'font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif';
  cover.innerHTML = '<div style="max-width:440px;margin:0 auto;padding:40px 16px;display:flex;flex-direction:column;gap:14px;align-items:center;text-align:center">' +
    '<div style="font-size:14px;font-weight:700;letter-spacing:.12em;color:#93C5FD">BEAVS APPS</div>' +
    '<div style="font-size:26px;font-weight:800;line-height:1.2">Sign in to continue</div>' +
    '<div style="font-size:15px;color:#CBD5E1;line-height:1.5">One free account works in all Beavs Apps. Your recordings, papers and files stay on your device.</div>' +
    '<div id="beavs-signin-box" style="margin-top:8px"></div></div>';
  function show(){ if (!cover.parentNode) document.body.appendChild(cover); cover.style.display = 'block'; }
  function hide(){ cover.style.display = 'none'; }
  function mount(C){
    var box = cover.querySelector('#beavs-signin-box'); box.innerHTML = '';
    var opts = { routing: 'hash', fallbackRedirectUrl: here, signInFallbackRedirectUrl: here, signUpFallbackRedirectUrl: here, withSignUp: true };
    C.mountSignIn(box, opts);
  }
  // Clerk "Core 3": first the sign-in screens (@clerk/ui@1), then Clerk itself (@clerk/clerk-js@6)
  function add(src, key, then){
    var sc = document.createElement('script');
    sc.src = src; sc.async = true; sc.crossOrigin = 'anonymous';
    if (key) sc.setAttribute('data-clerk-publishable-key', key);
    sc.onload = then; document.head.appendChild(sc);
  }
  add('https://' + host + '/npm/@clerk/ui@1/dist/ui.browser.js', null, function(){
  add('https://' + host + '/npm/@clerk/clerk-js@6/dist/clerk.browser.js', KEY, function(){
    var C = window.Clerk; if (!C) return;
    C.load({ ui: { ClerkUI: window.__internal_ClerkUICtor }, signInFallbackRedirectUrl: here, signUpFallbackRedirectUrl: here }).then(function(){
      window.BeavsAccount = {
        get email(){ var u = C.user; return (u && u.primaryEmailAddress && u.primaryEmailAddress.emailAddress) || ''; },
        signOut: function(){ return C.signOut().then(function(){ location.reload(); }); }
      };
      var ready = function(){ if (C.user) hide(); else { show(); mount(C); } };
      if (document.body) ready(); else document.addEventListener('DOMContentLoaded', ready);
      C.addListener(function(e){ if (e.user) hide(); else if (document.body) { show(); mount(C); } });
    }).catch(function(){ /* can't reach Clerk: let the app work */ });
  });
  });
})();
