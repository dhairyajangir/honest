(function () {
  try {
    var protocol = location.protocol;
    var host = location.hostname;
    if (protocol === 'file:' || host === 'localhost' || host === '127.0.0.1') return;
    var payload = JSON.stringify({ path: location.pathname, referrer: document.referrer });
    var url = 'https://api.beinghonest.here/api/pageview';
    if (navigator.sendBeacon) {
      navigator.sendBeacon(url, payload);
    } else if (typeof fetch === 'function') {
      fetch(url, { method: 'POST', body: payload, keepalive: true });
    }
  } catch (e) {}
})();
