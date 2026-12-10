// Runs before Ruffle: observe the actual response streams, including its WASM.
(() => {
  const nativeFetch = window.fetch.bind(window);
  const boot = document.querySelector('#boot-ui');
  const track = boot.querySelector('.boot-track');
  const fill = track.querySelector('i');
  const label = boot.querySelector('.boot-status');
  let progress = 0, active = true;
  function show(value, message) {
    if (!active) return;
    progress = Math.max(progress, Math.min(99, value));
    track.setAttribute('aria-valuenow', String(Math.floor(progress)));
    fill.style.width = `${progress}%`;
    label.textContent = message;
  }
  function phase(message) { show(progress, message + '…'); }
  async function trackedFetch(input, options) {
    const url = new URL(input instanceof Request ? input.url : input, location.href);
    const kind = /\.wasm$/.test(url.pathname) ? ['ENGINE', 10, 65]
      : /\.swf$/.test(url.pathname) ? ['GAME', 65, 90]
      : /\/ruffle\.js$/.test(url.pathname) ? ['PLAYER', 0, 10] : null;
    if (!active || !kind || url.origin !== location.origin) return nativeFetch(input, options);
    const [name, start, end] = kind;
    show(start, `CONNECTING · ${name}…`);
    const response = await nativeFetch(input, options);
    if (!response.ok) throw new Error(`${name} download failed (${response.status})`);
    if (!response.body) return response;
    // Content-Length describes compressed bytes when Content-Encoding is set.
    // In that case show received MB, never an incorrect download percentage.
    const total = response.headers.get('content-encoding') ? 0 : Number(response.headers.get('content-length'));
    let received = 0;
    const reader = response.body.getReader();
    const stream = new ReadableStream({
      async pull(controller) {
        try {
          const {done, value} = await reader.read();
          if (done) { show(end, `PREPARING ${name}…`); controller.close(); return; }
          received += value.byteLength;
          const detail = total > 0 ? `${Math.min(100, Math.floor(received / total * 100))}%`
            : `${(received / 1048576).toFixed(1)} MB`;
          show(total > 0 ? start + (end - start) * Math.min(1, received / total) : start,
            `DOWNLOADING ${name} · ${detail}`);
          controller.enqueue(value);
        } catch (error) { controller.error(error); window.soccerStartup.fail(error); }
      },
      cancel(reason) { return reader.cancel(reason); }
    });
    // Keep the native response (URL/headers included) for Ruffle's asset resolution.
    const measured = new Response(stream, {status:response.status, statusText:response.statusText, headers:response.headers});
    Object.defineProperty(measured, 'url', {value:response.url});
    return measured;
  }
  window.fetch = trackedFetch;
  window.soccerStartup = {
    phase,
    preparing(value) { show(90 + value * .09, 'PREPARING GAME…'); },
    finish() { track.setAttribute('aria-valuenow', '100'); fill.style.width='100%'; active = false; window.fetch = nativeFetch; },
    fail(error) { label.textContent = 'COULD NOT LOAD · ' + error.message; active = false; window.fetch = nativeFetch; }
  };
  phase('CONNECTING');
  // Use the downloaded script directly: no second request or cache dependency.
  const runtimeUrl = new URL('./game-files/vendor/ruffle-gpu/ruffle.js', location.href);
  window.RufflePlayer = {config:{publicPath:new URL('.', runtimeUrl).href}};
  window.soccerStartup.runtime = trackedFetch(runtimeUrl.href).then(r => r.blob()).then(blob => new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(new Blob([blob], {type:'text/javascript'}));
    const script = document.createElement('script');
    script.src = objectUrl;
    script.onload = () => { URL.revokeObjectURL(objectUrl); resolve(); };
    script.onerror = () => { URL.revokeObjectURL(objectUrl); reject(new Error('Player script could not start')); };
    document.head.append(script);
  }));
  // Attach immediately, even before DOMContentLoaded's startup handler awaits it.
  window.soccerStartup.runtime.catch(window.soccerStartup.fail);
})();
