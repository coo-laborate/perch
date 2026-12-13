// PERCH™ © 2026 Richard Wawrzonkowski. All rights reserved. Proprietary and confidential.
// Start-up watchdog. A classic script (not a module) in plain ES5 so that even a very old browser can run it. It is loaded before
// the app, shows "Loading" at once, and if the app has an error before it starts, or does not start within 12 seconds, replaces the
// page with a readable explanation and copyable details. The app sets window.__perchBooted = true when it has drawn its first screen.
// No student data exists before sign-in, so nothing here can show any.
(function () {
  var TIMEOUT_MS = 12000
  var script = document.currentScript
  var version = (script && script.getAttribute('data-version')) || 'unknown'
  var firstError = null
  var shown = false
  var timer = null

  function root() { return document.getElementById('root') }

  function trim(s, n) { s = String(s == null ? '' : s); return s.length > n ? s.slice(0, n) + '...' : s }

  function record(err) {
    if (firstError || window.__perchBooted) return
    firstError = err
    // A resource that failed to load (the app script) is final. A run-time error before start is final too.
    fail(err.message)
  }

  window.addEventListener('error', function (e) {
    var t = e && e.target
    if (t && t !== window && t.tagName) {
      // A failed resource. Only a failed script matters to start-up (images, fonts and the like do not stop the app).
      if (t.tagName === 'SCRIPT' && t.src) record({ message: 'A file the app needs did not load: ' + t.src.split('/').slice(-2).join('/'), file: t.src, line: 0, column: 0, stack: '' })
      return
    }
    var msg = (e && e.message) || 'Unknown error'
    if (/ResizeObserver/.test(msg)) return
    record({ message: msg, file: (e && e.filename) || '', line: (e && e.lineno) || 0, column: (e && e.colno) || 0, stack: trim(e && e.error && e.error.stack, 800) })
  }, true)

  window.addEventListener('unhandledrejection', function (e) {
    var r = e && e.reason
    record({ message: 'Unhandled promise error: ' + (r && r.message ? r.message : String(r)), file: '', line: 0, column: 0, stack: trim(r && r.stack, 800) })
  })

  function has(v) { return v ? 'yes' : 'no' }

  function details(reason) {
    var ua = navigator.userAgent || ''
    var ios = /(iPhone|iPad|iPod)/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)
    var m = /OS (\d+)[_.](\d+)(?:[_.](\d+))?/.exec(ua)
    var sv = /Version\/(\d+(?:\.\d+)*)/.exec(ua)
    var lines = []
    lines.push('PERCH version: ' + version)
    lines.push('Problem: ' + reason)
    if (firstError) {
      lines.push('Error: ' + firstError.message)
      if (firstError.file) lines.push('Where: ' + firstError.file + ':' + firstError.line + ':' + firstError.column)
      if (firstError.stack) lines.push('Stack: ' + firstError.stack)
    }
    lines.push('User agent: ' + ua)
    lines.push('iOS version: ' + (m ? m[1] + '.' + m[2] + (m[3] ? '.' + m[3] : '') : ios ? 'iOS (version not shown)' : 'not iOS'))
    lines.push('Safari version: ' + (sv ? sv[1] : 'not shown'))
    lines.push('Secure context: ' + has(window.isSecureContext))
    lines.push('ES modules (noModule): ' + has('noModule' in HTMLScriptElement.prototype))
    lines.push('serviceWorker: ' + has('serviceWorker' in navigator))
    lines.push('indexedDB: ' + has(typeof indexedDB !== 'undefined' && indexedDB))
    lines.push('crypto.subtle: ' + has(window.crypto && window.crypto.subtle))
    lines.push('BigInt: ' + has(typeof BigInt !== 'undefined'))
    lines.push('structuredClone: ' + has(typeof structuredClone === 'function'))
    lines.push('Promise.allSettled: ' + has(typeof Promise !== 'undefined' && Promise.allSettled))
    lines.push('Object.hasOwn: ' + has(Object.hasOwn))
    lines.push('Array.prototype.at: ' + has(Array.prototype.at))
    return lines.join('\n')
  }

  function el(tag, text, css) {
    var e = document.createElement(tag)
    if (text) e.textContent = text
    if (css) e.style.cssText = css
    return e
  }

  function button(label, primary, onclick) {
    var b = el('button', label, 'font:inherit;font-size:18px;min-height:48px;padding:10px 20px;margin:8px 10px 0 0;border-radius:10px;cursor:pointer;border:2px solid #3b2f9e;' +
      (primary ? 'background:#3b2f9e;color:#fff;' : 'background:#fff;color:#3b2f9e;'))
    b.type = 'button'
    b.onclick = onclick
    return b
  }

  function copy(text, box, btn) {
    function fallback() {
      box.focus(); box.select()
      try { document.execCommand('copy'); btn.textContent = 'Copied' } catch (x) { btn.textContent = 'Select the text and copy it' }
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () { btn.textContent = 'Copied' }, fallback)
    } else fallback()
  }

  function fail(reason) {
    if (shown) return
    shown = true
    if (timer) clearInterval(timer)
    var r = root()
    if (!r) { shown = false; document.addEventListener('DOMContentLoaded', function () { fail(reason) }); return } // loaded in <head>: wait for the page
    var text = details(reason)
    while (r.firstChild) r.removeChild(r.firstChild)
    var wrap = el('div', '', 'font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Roboto,Helvetica,Arial,sans-serif;max-width:640px;margin:0 auto;padding:24px 18px;color:#2a2350;background:#fbf6ea;min-height:100vh;box-sizing:border-box;line-height:1.5;font-size:18px;')
    wrap.setAttribute('data-testid', 'boot-failure')
    wrap.appendChild(el('h1', 'PERCH™ couldn’t start on this browser', 'font-size:26px;line-height:1.2;margin:0 0 12px;'))
    wrap.appendChild(el('p', reason, 'margin:0 0 12px;font-weight:bold;'))
    wrap.appendChild(el('p', 'On iPhone or iPad, open this link in Safari. Other iPhone browsers (such as DuckDuckGo, Chrome or Firefox) can block the offline features PERCH needs. iOS 15.4 or newer is required.', 'margin:0 0 12px;'))
    wrap.appendChild(el('p', 'On a computer or Android phone, use a current version of Chrome, Edge, Firefox or Safari. Private or incognito windows can block saving. No student information is shown here.', 'margin:0 0 12px;'))
    var d = document.createElement('details')
    d.open = true
    d.appendChild(el('summary', 'Details for support', 'cursor:pointer;font-weight:bold;min-height:32px;'))
    var box = el('textarea', '', 'width:100%;box-sizing:border-box;height:260px;font:13px/1.4 monospace;padding:8px;border:1px solid #6b5f3a;border-radius:8px;background:#fff;color:#000;')
    box.value = text
    box.readOnly = true
    box.setAttribute('data-testid', 'boot-details')
    box.setAttribute('aria-label', 'Details for support')
    d.appendChild(box)
    wrap.appendChild(d)
    var copyBtn = button('Copy details', false, function () { copy(text, box, copyBtn) })
    wrap.appendChild(copyBtn)
    wrap.appendChild(button('Try again', true, function () { location.reload() }))
    r.appendChild(wrap)
  }

  // Shown at once. index.html carries the same words, so something appears even before this script runs, and in a browser with
  // JavaScript turned off a <noscript> note says so.
  var r0 = root()
  if (r0 && !r0.firstChild) r0.appendChild(el('p', 'Loading PERCH™…', 'font-family:sans-serif;font-size:20px;padding:24px;color:#2a2350;'))

  // Things the app cannot run without are checked up front, before the app script is even fetched.
  var missing = null
  if (!('noModule' in HTMLScriptElement.prototype)) missing = 'This browser is too old to run the app (it does not support JavaScript modules).'
  else if (!(window.crypto && window.crypto.subtle)) missing = 'This browser does not provide the encryption PERCH needs (crypto.subtle). It needs https or localhost, and a current browser.'
  else {
    var idb = false
    try { idb = typeof indexedDB !== 'undefined' && !!indexedDB } catch (x) { idb = false }
    if (!idb) missing = 'This browser does not allow PERCH to store data on the device (IndexedDB is not available). Private browsing can cause this.'
  }
  if (missing) { fail(missing); return }

  var started = new Date().getTime()
  timer = setInterval(function () {
    if (window.__perchBooted) { clearInterval(timer); return }
    if (new Date().getTime() - started >= TIMEOUT_MS) fail('It did not finish loading in 12 seconds.')
  }, 250)
})()
