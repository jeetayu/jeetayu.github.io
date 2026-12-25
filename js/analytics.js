/* Google Tag Manager loader + consent banner. Container: GTM-WHKDFPDX (GA4 is configured inside the container).
   - Only runs on the live site (not localhost / file previews).
   - Consent Mode v2: analytics/ad storage are DENIED by default for EEA, UK and Switzerland until the visitor
     clicks Accept; elsewhere they default to granted. The choice is remembered in localStorage. */
(function () {
  var GTM_ID = 'GTM-WHKDFPDX';
  if (location.hostname !== 'jeetayu.github.io') return;

  window.dataLayer = window.dataLayer || [];
  function gtag() { dataLayer.push(arguments); }

  var EEA = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','IS','LI','NO','GB','CH'];
  var off = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied' };
  var on  = { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'granted' };  // no ads use, ever
  var saved = null;
  try { saved = localStorage.getItem('analytics-consent'); } catch (e) {}

  gtag('consent', 'default', { ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied', analytics_storage: 'denied', region: EEA, wait_for_update: 500 });
  gtag('consent', 'default', on);                       // everywhere else
  if (saved === 'granted') gtag('consent', 'update', on);
  else if (saved === 'denied') gtag('consent', 'update', off);

  // standard GTM loader
  dataLayer.push({ 'gtm.start': new Date().getTime(), event: 'gtm.js' });
  var s = document.createElement('script');
  s.async = true; s.src = 'https://www.googletagmanager.com/gtm.js?id=' + GTM_ID;
  document.head.appendChild(s);

  if (saved) return;
  function banner() {
    var b = document.createElement('div');
    b.setAttribute('role', 'region'); b.setAttribute('aria-label', 'Analytics consent');
    b.style.cssText = 'position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#1d2b30;color:#e8f0f2;padding:.7rem 1rem;font:14px/1.4 "Source Sans 3",sans-serif;display:flex;gap:.8rem;align-items:center;flex-wrap:wrap;justify-content:center';
    b.innerHTML = '<span>This site uses Google Analytics to count visits and where they come from. No ads.</span>' +
      '<button type="button" data-v="granted" style="padding:.35rem .9rem;border:0;border-radius:4px;background:#4f8f9b;color:#fff;font:inherit;cursor:pointer">Accept</button>' +
      '<button type="button" data-v="denied" style="padding:.35rem .9rem;border:1px solid #8c9ba4;border-radius:4px;background:transparent;color:#e8f0f2;font:inherit;cursor:pointer">Decline</button>';
    b.addEventListener('click', function (e) {
      var v = e.target && e.target.getAttribute && e.target.getAttribute('data-v'); if (!v) return;
      try { localStorage.setItem('analytics-consent', v); } catch (x) {}
      gtag('consent', 'update', v === 'granted' ? on : off);
      b.remove();
    });
    document.body.appendChild(b);
  }
  if (document.body) banner(); else document.addEventListener('DOMContentLoaded', banner);
})();
