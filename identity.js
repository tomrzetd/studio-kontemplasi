// Attribution occupies a dedicated grid row, outside the scrollable view.
(() => {
  const el = document.getElementById('studio-credit');
  const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const payload = bytes('M3vUAcDICXwcq3rJVAzq6tFqUVlfXFddxEjPzsg1S2jME0eoyCyxHMcdwa5o0mLO8G05knnGysyKNmCEscv2YPu4W7lRYjE=');
  async function render() {
    try {
      const key = await crypto.subtle.importKey('raw', bytes('fvDXpfmSEQAKjrGP96oSPcuBlzUQCNSIke3VT9locRU='), 'AES-GCM', false, ['decrypt']);
      const clear = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.slice(0, 12) }, key, payload.slice(12));
      el.textContent = new TextDecoder().decode(clear);
    } catch {
      // Plain HTTP on a school LAN may not expose SubtleCrypto.
      el.textContent = String.fromCharCode(...bytes('UQL0O+C6YAZ9xxurMHmYmLACPDgxbGIdoz29u+ZGJhjicSLEqUbQbul0pQ==').map((v,i) => v ^ payload[i]));
    }
  }
  render();
})();
