
    const eyebrowEl = document.getElementById('status-eyebrow');
    const titleEl = document.getElementById('status-title');
    const subtitleEl = document.getElementById('status-subtitle');
    const keyEl = document.getElementById('license-key');
    const metaEl = document.getElementById('license-meta');
    const actionLink = document.getElementById('action-link');

    function showFailed(message) {
      document.title = 'HONEST — Payment Failed';
      eyebrowEl.textContent = 'PAYMENT FAILED';
      eyebrowEl.classList.add('failed');
      titleEl.textContent = 'Payment failed.';
      subtitleEl.textContent = 'Your payment was declined, canceled, or did not complete. No active license was issued.';
      keyEl.className = 'license-box failed';
      keyEl.removeAttribute('title');
      keyEl.textContent = message || 'Payment failed. Please try again.';
      metaEl.textContent = 'Need help? Email hello@beinghonest.here';
      actionLink.textContent = 'Try again';
      actionLink.href = '/#download';
    }

    function showSuccess(data) {
      document.title = 'HONEST — Your License Key';
      eyebrowEl.textContent = 'SUBSCRIPTION ACTIVE';
      eyebrowEl.classList.remove('failed');
      titleEl.textContent = "You're in.";
      subtitleEl.textContent = 'Paste this license key inside HONEST to unlock your monthly quota.';
      keyEl.className = 'license-box copyable';
      keyEl.title = 'Click to copy';
      keyEl.textContent = data.licenseKey;
      metaEl.textContent = `Plan: ${(data.plan || '').toUpperCase()} · ${data.remaining} / ${data.limit} requests remaining`;
      actionLink.textContent = 'Back to beinghonest.here';
      actionLink.href = '/';
      keyEl.addEventListener('click', () => {
        navigator.clipboard.writeText(data.licenseKey);
        metaEl.textContent = `Copied! Paste into HONEST (${data.remaining}/${data.limit} requests)`;
      });
    }

    const params = new URLSearchParams(window.location.search);
    const urlStatus = (params.get('status') || '').trim().toLowerCase();
    const subId = params.get('subscription_id') || params.get('payment_id') || params.get('session_id');

    if (['failed', 'cancelled', 'canceled', 'expired', 'declined', 'on_hold'].includes(urlStatus)) {
      showFailed('Payment was not completed. Please try again.');
    } else if (!subId) {
      showFailed('No subscription or payment ID found.');
    } else {
      const qParam = params.get('subscription_id') ? 'subscription_id' : params.get('payment_id') ? 'payment_id' : 'session_id';
      const delays = [0, 1000, 1500, 2000, 2500, 3000, 3500];
      const loadLicense = async () => {
        let lastError = 'Payment could not be confirmed. Please try again.';
        for (let attempt = 0; attempt < delays.length; attempt++) {
          if (delays[attempt]) {
            keyEl.textContent = 'Activating your license...';
            await new Promise(resolve => setTimeout(resolve, delays[attempt]));
          }
          try {
            const res = await fetch(`https://api.beinghonest.here/api/checkout/session?${qParam}=${encodeURIComponent(subId)}`);
            const data = await res.json().catch(() => ({}));
            if (res.ok && data.licenseKey && data.status === 'active') {
              showSuccess(data);
              return;
            }
            lastError = data.error || lastError;
            if (res.status && res.status !== 404) break;
          } catch {
            lastError = 'Could not reach billing API. Please try again.';
          }
        }
        showFailed(lastError);
      };
      loadLicense();
    }
  