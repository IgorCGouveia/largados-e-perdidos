/* Roteador por hash, renderização, eventos delegados, toasts e modal. */
(function (LP) {
  const I = LP.icon, E = LP.esc;
  const $app = document.getElementById('app');
  const $toasts = document.getElementById('toasts');
  const $modal = document.getElementById('modal');

  /* [perfil da área, padrão do caminho, view] */
  const ROUTES = [
    ['u', /^login$/, 'login'],
    ['u', /^catalogo$/, 'catalogo'],
    ['u', /^item\/([\w-]+)$/, 'item'],
    ['u', /^cadastrar$/, 'cadastrar'],
    ['u', /^cadastrado\/([\w-]+)$/, 'cadastrado'],
    ['u', /^abandonados$/, 'abandonados'],
    ['u', /^perfil$/, 'perfil'],
    ['g', /^secretaria\/solicitacoes$/, 'g_solicitacoes'],
    ['g', /^secretaria\/devolucao(?:\/([\w-]+))?$/, 'g_devolucao'],
    ['g', /^secretaria\/destinacao(?:\/([\w-]+))?$/, 'g_destinacao'],
    ['g', /^secretaria\/itens$/, 'g_itens'],
    ['g', /^secretaria\/item\/([\w-]+)$/, 'g_item'],
    ['g', /^secretaria\/editar\/([\w-]+)$/, 'g_editar'],
    ['g', /^secretaria\/config$/, 'g_config']
  ];

  let current = { mode: 'u', view: '', params: {}, path: '' };

  function parse() {
    const h = location.hash.replace(/^#\/?/, '');
    for (const r of ROUTES) {
      const m = h.match(r[1]);
      if (m) return { mode: r[0], view: r[2], params: { id: m[1] }, path: h };
    }
    return null;
  }

  function inicio() {
    const s = LP.store.state.sessao;
    return s && s.perfil === 'gestor' ? '#/secretaria/solicitacoes' : '#/catalogo';
  }

  LP.go = function (hash) {
    if (location.hash === hash) LP.render();
    else location.hash = hash;
  };

  /* ---------- render ---------- */
  LP.render = function (opts) {
    opts = opts || {};
    const r = parse();
    if (!r) { location.replace(inicio()); return; }

    const s = LP.store.state.sessao;
    if (r.mode === 'g' && !s) {
      LP.afterLogin = location.hash;
      location.replace('#/login');
      return;
    }
    if (r.view === 'login' && s) { location.replace(inicio()); return; }

    const changed = r.path !== current.path;
    current = r;
    const focusSel = opts.keepFocus;
    let caret = null;
    if (focusSel) {
      const el = document.querySelector(focusSel);
      if (el && typeof el.selectionStart === 'number') caret = el.selectionStart;
    }
    const scroller = $app.querySelector('.m-body, .g-content');
    const prevScroll = scroller ? scroller.scrollTop : 0;

    $app.innerHTML = LP.views[r.view](r.params);
    document.body.dataset.mode = r.mode;

    const nextScroller = $app.querySelector('.m-body, .g-content');
    if (nextScroller) nextScroller.scrollTop = changed ? 0 : prevScroll;
    if (focusSel) {
      const el = document.querySelector(focusSel);
      if (el) { el.focus(); if (caret != null) el.setSelectionRange(caret, caret); }
    } else if (changed) {
      $app.focus({ preventScroll: true });
    }
  };

  LP.refreshRegion = function (name, fn) {
    const el = $app.querySelector('[data-region="' + name + '"]');
    if (el) el.innerHTML = fn();
  };

  /* ---------- feedback ---------- */
  LP.toast = function (msg, kind) {
    const t = document.createElement('div');
    t.className = 'toast toast-' + (kind || 'ok');
    t.innerHTML = I(kind === 'error' ? 'alert' : kind === 'info' ? 'info' : 'check', 18) + '<span>' + E(msg) + '</span>';
    while ($toasts.children.length >= 2) $toasts.firstElementChild.remove();
    $toasts.appendChild(t);
    requestAnimationFrame(function () { t.classList.add('in'); });
    setTimeout(function () { t.classList.remove('in'); setTimeout(function () { t.remove(); }, 300); }, 3000);
  };

  LP.confirm = function (o) {
    $modal.innerHTML = '<div class="modal-backdrop" data-action="modal-close"></div>' +
      '<div class="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<h2 id="modal-title">' + o.title + '</h2><div class="modal-body">' + o.body + '</div>' +
      '<div class="modal-actions"><button type="button" class="btn btn-ghost" data-action="modal-close">Voltar</button>' +
      '<button type="button" class="btn ' + (o.danger ? 'btn-danger' : 'btn-primary') + '" data-action="modal-ok">' + o.ok + '</button></div></div>';
    $modal.classList.add('open');
    LP._modalOk = o.onOk;
    const first = $modal.querySelector('select, input, [data-action="modal-ok"]');
    if (first) first.focus();
  };
  function closeModal() { $modal.classList.remove('open'); $modal.innerHTML = ''; LP._modalOk = null; LP._photoZoom = null; }
  LP.actions['modal-close'] = closeModal;
  LP.actions['modal-ok'] = function () {
    const box = $modal.querySelector('.modal');
    const fn = LP._modalOk;
    closeModal();
    if (fn) fn(box);
  };

  LP.openPhoto = function (src, title) {
    if (!src) return;
    $modal.innerHTML = '<div class="modal-backdrop modal-backdrop-photo" data-action="modal-close"></div>' +
      '<div class="photo-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">' +
      '<div class="photo-modal-head"><h2 id="modal-title">' + E(title || 'Foto do item') + '</h2>' +
      '<button type="button" class="icon-btn" data-action="modal-close" aria-label="Fechar">' + I('x', 20) + '</button></div>' +
      '<div class="photo-modal-stage">' +
      '<img src="' + E(src) + '" alt="Foto ampliada: ' + E(title || 'item') + '" draggable="false">' +
      '</div>' +
      '<div class="photo-modal-bar">' +
      '<div class="zoom-controls" role="group" aria-label="Controles de zoom">' +
      '<button type="button" class="icon-btn" data-action="zoom-out" aria-label="Diminuir zoom">' + I('minus', 18) + '</button>' +
      '<button type="button" class="zoom-level" data-action="zoom-reset" aria-label="Redefinir zoom">100%</button>' +
      '<button type="button" class="icon-btn" data-action="zoom-in" aria-label="Aumentar zoom">' + I('plus', 18) + '</button>' +
      '</div>' +
      '<span class="photo-modal-hint" data-zoom-hint>Toque duas vezes ou use + / − para ampliar</span>' +
      '</div></div>';
    $modal.classList.add('open');

    const stage = $modal.querySelector('.photo-modal-stage');
    const img = stage.querySelector('img');
    const btnOut = $modal.querySelector('[data-action="zoom-out"]');
    const btnIn = $modal.querySelector('[data-action="zoom-in"]');
    const btnReset = $modal.querySelector('[data-action="zoom-reset"]');
    const hintEl = $modal.querySelector('[data-zoom-hint]');
    const closeBtn = $modal.querySelector('.photo-modal [data-action="modal-close"]');
    if (closeBtn) closeBtn.focus();

    let scale = 1, tx = 0, ty = 0;
    const MIN = 1, MAX = 4, STEP = 0.5;
    const pointers = new Map();
    let pinch = null, drag = null, tap = null, lastTap = null;

    function clampPan() {
      const maxX = Math.max(0, (img.offsetWidth * scale - stage.clientWidth) / 2);
      const maxY = Math.max(0, (img.offsetHeight * scale - stage.clientHeight) / 2);
      tx = Math.max(-maxX, Math.min(maxX, tx));
      ty = Math.max(-maxY, Math.min(maxY, ty));
    }

    function apply() {
      clampPan();
      img.style.transform = 'translate3d(' + tx.toFixed(1) + 'px, ' + ty.toFixed(1) + 'px, 0) scale(' + scale.toFixed(3) + ')';
      stage.classList.toggle('is-zoomed', scale > 1.01);
      btnOut.disabled = scale <= MIN + 0.01;
      btnIn.disabled = scale >= MAX - 0.01;
      btnReset.textContent = Math.round(scale * 100) + '%';
      hintEl.textContent = scale > 1.01 ? 'Arraste para mover a imagem' : 'Toque duas vezes ou use + / − para ampliar';
    }

    function setZoom(next) {
      scale = Math.max(MIN, Math.min(MAX, next));
      if (scale <= MIN + 0.01) {
        scale = MIN;
        tx = 0;
        ty = 0;
      }
      apply();
    }

    LP._photoZoom = {
      zoomIn: function () { setZoom(Math.round((scale + STEP) * 100) / 100); },
      zoomOut: function () { setZoom(Math.round((scale - STEP) * 100) / 100); },
      reset: function () { setZoom(MIN); }
    };

    stage.addEventListener('wheel', function (ev) {
      ev.preventDefault();
      const delta = ev.deltaY < 0 ? 0.25 : -0.25;
      setZoom(Math.round((scale + delta) * 100) / 100);
    }, { passive: false });

    stage.addEventListener('pointerdown', function (ev) {
      try { stage.setPointerCapture(ev.pointerId); } catch (e) { /* segue sem captura */ }
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.size === 2) {
        const pts = Array.from(pointers.values());
        pinch = {
          dist: Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y),
          mx: (pts[0].x + pts[1].x) / 2,
          my: (pts[0].y + pts[1].y) / 2,
          startScale: scale,
          startTx: tx,
          startTy: ty
        };
        stage.classList.add('is-pinching');
        stage.classList.remove('is-dragging');
        drag = null;
        tap = null;
      } else if (pointers.size === 1) {
        tap = { x: ev.clientX, y: ev.clientY, t: Date.now(), moved: false };
        if (scale > 1.01) {
          drag = { x: ev.clientX, y: ev.clientY, tx: tx, ty: ty };
          stage.classList.add('is-dragging');
        }
      }
    });

    stage.addEventListener('pointermove', function (ev) {
      if (!pointers.has(ev.pointerId)) return;
      pointers.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      if (pointers.size === 2 && pinch) {
        const pts = Array.from(pointers.values());
        const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
        const mx = (pts[0].x + pts[1].x) / 2;
        const my = (pts[0].y + pts[1].y) / 2;
        scale = Math.max(MIN, Math.min(MAX, pinch.startScale * (dist / Math.max(10, pinch.dist))));
        tx = pinch.startTx + (mx - pinch.mx);
        ty = pinch.startTy + (my - pinch.my);
        apply();
      } else if (pointers.size === 1) {
        if (tap && Math.hypot(ev.clientX - tap.x, ev.clientY - tap.y) > 8) tap.moved = true;
        if (drag && scale > 1.01) {
          tx = drag.tx + (ev.clientX - drag.x);
          ty = drag.ty + (ev.clientY - drag.y);
          apply();
        }
      }
    });

    function onPointerEnd(ev) {
      pointers.delete(ev.pointerId);
      if (pointers.size < 2) {
        pinch = null;
        stage.classList.remove('is-pinching');
      }
      if (pointers.size === 1) {
        const rem = Array.from(pointers.values())[0];
        drag = scale > 1.01 ? { x: rem.x, y: rem.y, tx: tx, ty: ty } : null;
      } else if (pointers.size === 0) {
        stage.classList.remove('is-dragging');
        drag = null;
        if (ev.type === 'pointerup' && tap && !tap.moved) {
          const now = Date.now();
          if (lastTap && now - lastTap.t < 300 && Math.hypot(ev.clientX - lastTap.x, ev.clientY - lastTap.y) < 28) {
            setZoom(scale > 1.05 ? MIN : 2.25);
            lastTap = null;
          } else {
            lastTap = { x: ev.clientX, y: ev.clientY, t: now };
          }
        }
        tap = null;
      }
    }

    stage.addEventListener('pointerup', onPointerEnd);
    stage.addEventListener('pointercancel', onPointerEnd);
    img.addEventListener('load', apply);
    apply();
  };

  LP.actions['abrir-foto'] = function (el) { LP.openPhoto(el.dataset.src, el.dataset.title); };
  LP.actions['zoom-in'] = function () { if (LP._photoZoom) LP._photoZoom.zoomIn(); };
  LP.actions['zoom-out'] = function () { if (LP._photoZoom) LP._photoZoom.zoomOut(); };
  LP.actions['zoom-reset'] = function () { if (LP._photoZoom) LP._photoZoom.reset(); };

  /* ---------- eventos delegados ---------- */
  document.addEventListener('click', function (ev) {
    const el = ev.target.closest('[data-action]');
    if (!el) return;
    const fn = LP.actions[el.dataset.action];
    if (fn) fn(el, ev);
  });

  document.addEventListener('submit', function (ev) {
    const form = ev.target.closest('[data-form]');
    if (!form) return;
    ev.preventDefault();
    const fn = LP.forms[form.dataset.form];
    if (fn) fn(form);
  });

  function handleInput(ev) {
    const el = ev.target.closest('[data-input]');
    if (!el) return;
    const textual = el.tagName === 'INPUT' && /^(text|search|number|email)$/.test(el.type);
    if ((ev.type === 'input') !== textual) return;
    const fn = LP.inputs[el.dataset.input];
    if (fn) fn(el, ev);
  }
  document.addEventListener('input', handleInput);
  document.addEventListener('change', handleInput);

  document.addEventListener('keydown', function (ev) {
    if (!$modal.classList.contains('open')) return;
    if (ev.key === 'Escape') { closeModal(); return; }
    if (!LP._photoZoom) return;
    if (ev.key === '+' || ev.key === '=') { ev.preventDefault(); LP._photoZoom.zoomIn(); }
    else if (ev.key === '-') { ev.preventDefault(); LP._photoZoom.zoomOut(); }
    else if (ev.key === '0') { ev.preventDefault(); LP._photoZoom.reset(); }
  });

  window.addEventListener('hashchange', function () {
    if ($modal.classList.contains('open')) closeModal();
    LP.render();
  });

  /* RNF06: além de rodar ao abrir, a verificação de prazos roda de hora em hora enquanto o app está aberto. */
  setInterval(function () { if (LP.store.verificarPrazos()) LP.render(); }, 3600000);

  LP.store.load();
  LP.render();
})(window.LP);
