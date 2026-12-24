/* ==========================================================================
   Типография «Возрождение» — Движок интерактивных 3D-макетов
   Вращение 360° мышью/пальцем, автоповорот, материалы, фольга и связь с калькулятором.
   ========================================================================== */

(function () {
  const MODELS = [
    {
      id: 'book',
      title: 'Каталог / Книга 7БЦ',
      sub: 'Твёрдый переплёт · A4',
      calcProduct: 'catalog',
      spec: 'Формат 210×297 мм · 7БЦ · тиснение или ламинация',
      defaultRx: -14,
      defaultRy: -28,
    },
    {
      id: 'box',
      title: 'Коробка «крышка-дно»',
      sub: 'Кашированный картон',
      calcProduct: 'packaging',
      spec: 'Переплётный картон 2 мм · лайнер 150 г/м² · вырубка',
      defaultRx: -24,
      defaultRy: -32,
    },
    {
      id: 'bag',
      title: 'Бумажный пакет',
      sub: 'Люверсы и шнур',
      calcProduct: 'bag',
      spec: 'Мелованная 200 г/м² · матовая ламинация · усиленное дно',
      defaultRx: -10,
      defaultRy: -26,
    },
    {
      id: 'calendar',
      title: 'Календарь-домик',
      sub: 'Пружина Wire-O',
      calcProduct: 'calendar',
      spec: 'Картон 300 г/м² · 12 листов 170 г/м² · металлическая пружина',
      defaultRx: -14,
      defaultRy: -22,
    },
    {
      id: 'cards',
      title: 'Визитки слим-кашировка',
      sub: '600 г/м² · цветной торец',
      calcProduct: 'card',
      spec: '90×50 мм · склейка 2 слоёв · окрашенный бордовый торец',
      defaultRx: -22,
      defaultRy: -24,
    },
  ];

  const MATERIALS = [
    { id: 'ivory', label: 'Мелованная', chip: '#FAF8F4' },
    { id: 'charcoal', label: 'Графит', chip: '#1E1F22' },
    { id: 'kraft', label: 'Крафт', chip: '#C9AB84' },
    { id: 'champagne', label: 'Шампань', chip: '#EFE3C8' },
  ];

  const FINISHES = [
    { id: 'foil', label: 'Золотая фольга', calcFinish: 'foil' },
    { id: 'softtouch', label: 'Soft-Touch', calcFinish: 'lamination' },
    { id: 'uv', label: 'Выборочный УФ-лак', calcFinish: 'uv' },
    { id: 'none', label: 'Без отделки', calcFinish: null },
  ];

  function esc(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* Автоподбор кегля, чтобы название компании всегда помещалось в 1 строку без переноса */
  function fitTitles(rootEl) {
    if (!rootEl) return;
    rootEl.querySelectorAll('.m3d-cover-title').forEach((el) => {
      const parent = el.parentElement;
      if (!parent) return;
      const baseSize = parseFloat(el.dataset.baseSize || getComputedStyle(el).fontSize || '11.5');
      el.dataset.baseSize = String(baseSize);
      el.style.fontSize = `${baseSize}px`;
      const avail = Math.max(40, el.clientWidth || parent.clientWidth - 4);
      let size = baseSize;
      while (el.scrollWidth > avail + 0.5 && size > 6.5) {
        size = +(size - 0.5).toFixed(1);
        el.style.fontSize = `${size}px`;
      }
    });
  }

  function buildModelMarkup(modelId, titleText, extra = {}) {
    const safeTitle = esc((titleText || 'ВОЗРОЖДЕНИЕ').trim() || 'ВОЗРОЖДЕНИЕ');
    const safeSub = esc(extra.subtitle || 'Типография полного цикла · Москва');
    const spinePx = extra.spinePx ? ` style="--bd:${extra.spinePx}px;"` : '';

    if (modelId === 'box') {
      return `
        <div class="m3d-box">
          <div class="m3d-face m3d-box__face m3d-box__top">
            <div class="m3d-box__top-inner m3d-foil-frame">
              <span class="m3d-cover-top" style="width:100%;justify-content:center;">С 2006 ГОДА</span>
              <span class="m3d-cover-title m3d-foil-text" style="font-size:12px;">${safeTitle}</span>
              <span class="m3d-cover-sub">${safeSub}</span>
            </div>
            <div class="m3d-sheen"></div>
          </div>
          <div class="m3d-face m3d-box__bottom"></div>
          <div class="m3d-face m3d-box__face m3d-box__front">
            <div class="m3d-box__lid-seam"></div>
            <div class="m3d-sheen"></div>
          </div>
          <div class="m3d-face m3d-box__face m3d-box__back"><div class="m3d-box__lid-seam"></div></div>
          <div class="m3d-face m3d-box__face m3d-box__left"><div class="m3d-box__lid-seam"></div></div>
          <div class="m3d-face m3d-box__face m3d-box__right"><div class="m3d-box__lid-seam"></div></div>
        </div>`;
    }

    if (modelId === 'bag') {
      return `
        <div class="m3d-bag">
          <div class="m3d-bag__handle m3d-bag__handle--front"></div>
          <div class="m3d-bag__handle m3d-bag__handle--back"></div>
          <div class="m3d-face m3d-bag__front">
            <div class="m3d-bag__grommets"><span class="m3d-bag__grommet"></span><span class="m3d-bag__grommet"></span></div>
            <span class="m3d-cover-top" style="margin-top:8px;">МОСКВА · 37А</span>
            <div class="m3d-cover-frame m3d-foil-frame" style="width:100%;">
              <span class="m3d-cover-title m3d-foil-text" style="font-size:10.5px;">${safeTitle}</span>
              <span class="m3d-cover-sub">${safeSub}</span>
            </div>
            <span class="m3d-cover-foot" style="width:100%;justify-content:center;">vozrodprint.ru</span>
            <div class="m3d-sheen"></div>
          </div>
          <div class="m3d-face m3d-bag__back">
            <div class="m3d-bag__grommets"><span class="m3d-bag__grommet"></span><span class="m3d-bag__grommet"></span></div>
            <span class="m3d-cover-title m3d-foil-text" style="font-size:10.5px;margin:auto;">${safeTitle}</span>
            <span class="m3d-cover-foot" style="width:100%;justify-content:center;">+7 (495) 781-38-55</span>
          </div>
          <div class="m3d-face m3d-bag__left"></div>
          <div class="m3d-face m3d-bag__right"></div>
          <div class="m3d-face m3d-bag__bottom"></div>
          <div class="m3d-face m3d-bag__top-inside"></div>
        </div>`;
    }

    if (modelId === 'calendar') {
      const days = ['ПН', 'ВТ', 'СР', 'ЧТ', 'ПТ', 'СБ', 'ВС'];
      const nums = Array.from({ length: 28 }, (_, i) => i + 1);
      const rings = Array.from({ length: 8 }, () => '<span class="m3d-calendar__ring"></span>').join('');
      return `
        <div class="m3d-calendar">
          <div class="m3d-calendar__rings">${rings}</div>
          <div class="m3d-face m3d-calendar__front">
            <div style="display:flex;justify-content:space-between;align-items:baseline;gap:6px;">
              <span class="m3d-cover-title m3d-foil-text" style="font-size:9.5px;flex:1;min-width:0;">${safeTitle}</span>
              <span class="m3d-cover-top" style="flex-shrink:0;">ДЕК</span>
            </div>
            <div class="m3d-cal-grid">
              ${days.map((d, idx) => `<span class="${idx >= 5 ? 'is-wknd' : ''}">${d}</span>`).join('')}
              ${nums.map((n, idx) => `<span class="${idx % 7 >= 5 ? 'is-wknd' : ''}">${n}</span>`).join('')}
            </div>
            <div class="m3d-cover-foot" style="padding-top:5px;">
              <span>vozrodprint.ru</span>
              <span>2026</span>
            </div>
            <div class="m3d-sheen"></div>
          </div>
          <div class="m3d-face m3d-calendar__back">
            <span class="m3d-cover-top">КАЛЕНДАРЬ-ДОМИК</span>
            <span class="m3d-cover-title m3d-foil-text" style="font-size:11.5px;">${safeTitle}</span>
            <span class="m3d-cover-foot"><span>Типография «Возрождение»</span><span>Москва</span></span>
          </div>
          <div class="m3d-face m3d-calendar__base"></div>
        </div>`;
    }

    if (modelId === 'cards') {
      const renderCard = (cls, isTop) => `
        <div class="m3d-card-layer ${cls}">
          <div class="m3d-face m3d-card__front">
            <div class="m3d-cover-top">
              <span>СЛИМ-КАШИРОВКА · 600 Г/М²</span>
              <span>CMYK</span>
            </div>
            <div>
              <div class="m3d-cover-title m3d-foil-text" style="font-size:12px;">${safeTitle}</div>
              <div class="m3d-cover-sub" style="margin-top:3px;">${safeSub}</div>
            </div>
            <div class="m3d-cover-foot" style="padding-top:6px;">
              <span>+7 (495) 781-38-55</span>
              <span>vozrodprint.ru</span>
            </div>
            ${isTop ? '<div class="m3d-sheen"></div>' : ''}
          </div>
          <div class="m3d-face m3d-card__back">
            <div class="m3d-cover-title m3d-foil-text" style="font-size:11.5px;">${safeTitle}</div>
            <div class="m3d-cover-sub" style="margin-top:4px;">Варшавское шоссе, 37А</div>
          </div>
          <div class="m3d-face m3d-card__edge m3d-card__edge--top"></div>
          <div class="m3d-face m3d-card__edge m3d-card__edge--bottom"></div>
          <div class="m3d-face m3d-card__edge m3d-card__edge--left"></div>
          <div class="m3d-face m3d-card__edge m3d-card__edge--right"></div>
        </div>`;
      return `
        <div class="m3d-cards">
          ${renderCard('m3d-card-layer--3', false)}
          ${renderCard('m3d-card-layer--2', false)}
          ${renderCard('m3d-card-layer--1', true)}
        </div>`;
    }

    /* По умолчанию: книга / каталог 7БЦ */
    return `
      <div class="m3d-book"${spinePx}>
        <div class="m3d-face m3d-book__front">
          <div class="m3d-cover-top">
            <span>ИЗДАНИЕ · 7БЦ</span>
            <span>2026</span>
          </div>
          <div class="m3d-cover-frame m3d-foil-frame">
            <div class="m3d-cover-title m3d-foil-text">${safeTitle}</div>
            <div class="m3d-cover-sub">${safeSub}</div>
          </div>
          <div class="m3d-cover-foot">
            <span>vozrodprint.ru</span>
            <span>МОСКВА</span>
          </div>
          <div class="m3d-sheen"></div>
        </div>
        <div class="m3d-face m3d-book__back">
          <div class="m3d-cover-top">
            <span>ТИПОГРАФИЯ «ВОЗРОЖДЕНИЕ»</span>
            <span>С 2006</span>
          </div>
          <div class="m3d-cover-sub">Офсетная и цифровая печать, все виды тиснения, вырубка, слим-кашировка и твёрдый переплёт в одном цехе.</div>
          <div style="display:flex;align-items:flex-end;justify-content:space-between;gap:12px;">
            <span class="m3d-cover-top">ISBN 978-5-00</span>
            <div class="m3d-barcode" aria-hidden="true"></div>
          </div>
        </div>
        <div class="m3d-face m3d-book__spine">
          <span class="m3d-book__spine-text m3d-foil-text">${safeTitle}</span>
        </div>
        <div class="m3d-face m3d-face--paper-edge m3d-book__pages-right"></div>
        <div class="m3d-face m3d-face--paper-edge-h m3d-book__pages-top"></div>
        <div class="m3d-face m3d-face--paper-edge-h m3d-book__pages-bottom"></div>
      </div>`;
  }

  /* Привязка интерактивного вращения 360° с плавным автоповоротом */
  function attachOrbit(viewportEl, sceneEl, opts = {}) {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const state = {
      rx: opts.rx ?? -15,
      ry: opts.ry ?? -28,
      targetRx: opts.rx ?? -15,
      targetRy: opts.ry ?? -28,
      scale: opts.scale ?? 1,
      autoSpin: !reduced && (opts.autoSpin !== false),
      dragging: false,
      lastX: 0,
      lastY: 0,
      rafId: null,
    };

    function applyTransform() {
      sceneEl.style.setProperty('--rx', `${state.rx.toFixed(2)}deg`);
      sceneEl.style.setProperty('--ry', `${state.ry.toFixed(2)}deg`);
      sceneEl.style.setProperty('--scale', String(state.scale));
      const sx = 50 + Math.sin((state.ry * Math.PI) / 180) * 38;
      const sy = 50 + Math.sin((state.rx * Math.PI) / 180) * 32;
      sceneEl.style.setProperty('--sheen-x', `${sx.toFixed(1)}%`);
      sceneEl.style.setProperty('--sheen-y', `${sy.toFixed(1)}%`);
    }

    function tick() {
      if (state.autoSpin && !state.dragging) {
        state.targetRy += opts.spinSpeed || 0.28;
      }
      state.rx += (state.targetRx - state.rx) * 0.14;
      state.ry += (state.targetRy - state.ry) * 0.14;
      applyTransform();
      state.rafId = requestAnimationFrame(tick);
    }

    viewportEl.addEventListener('pointerdown', (e) => {
      state.dragging = true;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      viewportEl.classList.add('is-dragging');
      if (viewportEl.setPointerCapture) {
        try { viewportEl.setPointerCapture(e.pointerId); } catch {}
      }
    });

    viewportEl.addEventListener('pointermove', (e) => {
      if (!state.dragging) return;
      const dx = e.clientX - state.lastX;
      const dy = e.clientY - state.lastY;
      state.lastX = e.clientX;
      state.lastY = e.clientY;
      state.targetRy += dx * 0.55;
      state.targetRx = Math.max(-68, Math.min(68, state.targetRx - dy * 0.45));
    });

    const stopDrag = () => {
      state.dragging = false;
      viewportEl.classList.remove('is-dragging');
    };
    viewportEl.addEventListener('pointerup', stopDrag);
    viewportEl.addEventListener('pointercancel', stopDrag);

    applyTransform();
    state.rafId = requestAnimationFrame(tick);

    return {
      setAngles(rx, ry) {
        state.targetRx = rx;
        state.targetRy = ry;
      },
      setAutoSpin(val) {
        state.autoSpin = Boolean(val);
      },
      getAutoSpin() {
        return state.autoSpin;
      },
      destroy() {
        if (state.rafId) cancelAnimationFrame(state.rafId);
      },
    };
  }

  /* --------------------------------------------------------------------------
     ГЛАВНАЯ СЕКЦИЯ «3D-ВИТРИНА МАКЕТОВ» ([data-studio-3d])
     -------------------------------------------------------------------------- */
  function initStudio3D() {
    const root = document.querySelector('[data-studio-3d]');
    if (!root) return;

    const state = {
      model: 'book',
      material: 'ivory',
      finish: 'foil',
      title: 'ВОЗРОЖДЕНИЕ',
    };

    root.innerHTML = `
      <div class="studio-3d">
        <div class="studio-3d__stage-card">
          <div class="studio-3d__topbar">
            <span class="studio-3d__badge"><span class="studio-3d__badge-dot" aria-hidden="true"></span>Интерактивный 3D-макет · 360°</span>
            <div class="studio-3d__toolbar">
              <button type="button" class="studio-3d__tool-btn is-active" data-3d-spin aria-pressed="true">Автовращение</button>
              <button type="button" class="studio-3d__tool-btn" data-3d-reset>Сброс ракурса</button>
            </div>
          </div>

          <div class="studio-3d__viewport" data-3d-viewport aria-label="Интерактивная 3D-сцена: потяните мышью или пальцем для вращения">
            <div class="m3d-scene" data-3d-scene data-material="${state.material}" data-finish="${state.finish}"></div>
            <div class="studio-3d__floor-shadow" aria-hidden="true"></div>
          </div>

          <div class="studio-3d__hint">
            <span>Потяните макет мышью или пальцем, чтобы осмотреть корешок, торцы и блик фольги</span>
            <strong data-3d-spec></strong>
          </div>
        </div>

        <div class="studio-3d__controls">
          <div class="studio-3d__group">
            <span class="studio-3d__label"><span>1. Выберите 3D-изделие</span><span>5 моделей</span></span>
            <div class="studio-3d__models" data-3d-models>
              ${MODELS.map((m) => `
                <button type="button" class="studio-3d__model-btn${m.id === state.model ? ' is-active' : ''}" data-model="${m.id}">
                  <span class="studio-3d__model-title">${m.title}</span>
                  <span class="studio-3d__model-sub">${m.sub}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="studio-3d__group">
            <span class="studio-3d__label"><span>2. Материал обложки</span></span>
            <div class="studio-3d__swatches" data-3d-materials>
              ${MATERIALS.map((mat) => `
                <button type="button" class="studio-3d__swatch${mat.id === state.material ? ' is-active' : ''}" data-material="${mat.id}">
                  <span class="studio-3d__swatch-chip" style="background:${mat.chip};"></span>
                  <span>${mat.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="studio-3d__group">
            <span class="studio-3d__label"><span>3. Постпечатная отделка</span></span>
            <div class="studio-3d__finishes" data-3d-finishes>
              ${FINISHES.map((f) => `
                <button type="button" class="studio-3d__finish-btn${f.id === state.finish ? ' is-active' : ''}" data-finish="${f.id}">${f.label}</button>
              `).join('')}
            </div>
          </div>

          <div class="studio-3d__group">
            <label class="studio-3d__label" for="studio-3d-title-input"><span>4. Надпись на макете</span><span>примерка логотипа</span></label>
            <input id="studio-3d-title-input" class="studio-3d__input" type="text" maxlength="28" value="${state.title}" placeholder="Введите название компании">
          </div>

          <div class="studio-3d__cta-row">
            <button type="button" class="btn btn--primary btn--lg btn--full" data-3d-to-calc>Рассчитать этот макет в калькуляторе</button>
            <span class="studio-3d__spec-line" data-3d-cta-note>Перенесём тип изделия и отделку в «Анатомию тиража».</span>
          </div>
        </div>
      </div>
    `;

    const viewport = root.querySelector('[data-3d-viewport]');
    const scene = root.querySelector('[data-3d-scene]');
    const specEl = root.querySelector('[data-3d-spec]');
    const spinBtn = root.querySelector('[data-3d-spin]');
    const resetBtn = root.querySelector('[data-3d-reset]');
    const titleInput = root.querySelector('#studio-3d-title-input');
    const toCalcBtn = root.querySelector('[data-3d-to-calc]');

    const orbit = attachOrbit(viewport, scene, { rx: -14, ry: -28, scale: 1, spinSpeed: 0.28 });

    function renderModel(resetAngles) {
      const m = MODELS.find((x) => x.id === state.model) || MODELS[0];
      scene.dataset.material = state.material;
      scene.dataset.finish = state.finish;
      scene.innerHTML = buildModelMarkup(state.model, state.title);
      requestAnimationFrame(() => fitTitles(scene));
      if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => fitTitles(scene));
      }
      if (specEl) specEl.textContent = m.spec;
      if (resetAngles) orbit.setAngles(m.defaultRx, m.defaultRy);
    }

    root.querySelectorAll('[data-3d-models] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.model = btn.dataset.model;
        root.querySelectorAll('[data-3d-models] button').forEach((b) => b.classList.toggle('is-active', b === btn));
        renderModel(true);
      });
    });

    root.querySelectorAll('[data-3d-materials] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.material = btn.dataset.material;
        root.querySelectorAll('[data-3d-materials] button').forEach((b) => b.classList.toggle('is-active', b === btn));
        scene.dataset.material = state.material;
      });
    });

    root.querySelectorAll('[data-3d-finishes] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.finish = btn.dataset.finish;
        root.querySelectorAll('[data-3d-finishes] button').forEach((b) => b.classList.toggle('is-active', b === btn));
        scene.dataset.finish = state.finish;
      });
    });

    titleInput.addEventListener('input', () => {
      state.title = titleInput.value;
      renderModel(false);
    });

    spinBtn.addEventListener('click', () => {
      const next = !orbit.getAutoSpin();
      orbit.setAutoSpin(next);
      spinBtn.classList.toggle('is-active', next);
      spinBtn.setAttribute('aria-pressed', String(next));
    });

    resetBtn.addEventListener('click', () => {
      const m = MODELS.find((x) => x.id === state.model) || MODELS[0];
      orbit.setAngles(m.defaultRx, m.defaultRy);
    });

    toCalcBtn.addEventListener('click', () => {
      const m = MODELS.find((x) => x.id === state.model) || MODELS[0];
      const f = FINISHES.find((x) => x.id === state.finish);
      const calcSection = document.getElementById('calculator');
      if (calcSection) {
        const prodBtn = calcSection.querySelector(`[data-group="product"] button[data-value="${m.calcProduct}"]`);
        if (prodBtn) prodBtn.click();
        if (f && f.calcFinish) {
          const finInput = calcSection.querySelector(`input[data-finish="${f.calcFinish}"]`);
          if (finInput && !finInput.checked) {
            finInput.checked = true;
            finInput.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
        calcSection.scrollIntoView({ behavior: 'smooth', block: 'start' });
        if (typeof window.vpShowToast === 'function') {
          window.vpShowToast(`Параметры «${m.title}» переданы в калькулятор`);
        }
      }
    });

    renderModel(true);
  }

  /* --------------------------------------------------------------------------
     МИНИ 3D-ПРЕВЬЮ ДЛЯ КАЛЬКУЛЯТОРА (window.vpRenderCalc3D)
     -------------------------------------------------------------------------- */
  const calcOrbitMap = new WeakMap();

  function mapCalcProductToModel(productId) {
    if (productId === 'packaging') return 'box';
    if (productId === 'bag') return 'bag';
    if (productId === 'calendar') return 'calendar';
    if (productId === 'card' || productId === 'leaflet' || productId === 'posm') return 'cards';
    return 'book';
  }

  function mapCalcPaperToMaterial(paperId) {
    if (paperId === 'cardboard') return 'kraft';
    if (paperId === 'designer') return 'champagne';
    if (paperId === 'offset') return 'ivory';
    return 'ivory';
  }

  window.vpRenderCalc3D = function (container, est, finishes) {
    if (!container || !est) return;
    const modelId = mapCalcProductToModel(est.prod?.id);
    const material = mapCalcPaperToMaterial(est.paper?.id);
    const finish = finishes?.includes('foil')
      ? 'foil'
      : finishes?.includes('uv')
        ? 'uv'
        : finishes?.includes('lamination')
          ? 'softtouch'
          : 'none';

    const spinePx = Math.max(14, Math.min(40, Math.round((est.pages || 32) * 0.45 + 10)));
    const scale = modelId === 'book' ? 0.48 : modelId === 'bag' ? 0.5 : modelId === 'box' ? 0.56 : 0.62;

    let stage = container.querySelector('.calc-3d-stage');
    let scene = container.querySelector('.m3d-scene');

    if (!stage || !scene) {
      container.innerHTML = `
        <div class="calc-3d-stage" aria-label="Интерактивный 3D-макет изделия из калькулятора">
          <div class="m3d-scene"></div>
          <span class="calc-3d-stage__hint">360° · потяните</span>
        </div>`;
      stage = container.querySelector('.calc-3d-stage');
      scene = container.querySelector('.m3d-scene');
      const orbit = attachOrbit(stage, scene, { rx: -18, ry: -30, scale, spinSpeed: 0.35 });
      calcOrbitMap.set(container, orbit);
    }

    scene.style.setProperty('--scale', String(scale));
    scene.dataset.material = material;
    scene.dataset.finish = finish;
    scene.innerHTML = buildModelMarkup(modelId, est.prod?.label || 'МАКЕТ', {
      subtitle: `${est.wMm}×${est.hMm} мм · ${est.color?.id || '4+4'}`,
      spinePx,
    });
    requestAnimationFrame(() => fitTitles(scene));
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => fitTitles(scene));
    }
  };

  /* --------------------------------------------------------------------------
     ДЕЛИКАТНЫЙ 3D-НАКЛОН КАРТОЧЕК ПРОДУКЦИИ (Bento)
     -------------------------------------------------------------------------- */
  function initCard3DTilt() {
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const finePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (reduced || !finePointer) return;

    document.addEventListener('pointermove', (e) => {
      const card = e.target.closest('.bento-card');
      if (!card) return;
      card.classList.add('is-tilt-ready');
      const rect = card.getBoundingClientRect();
      const px = (e.clientX - rect.left) / rect.width - 0.5;
      const py = (e.clientY - rect.top) / rect.height - 0.5;
      const rx = (-py * 5.5).toFixed(2);
      const ry = (px * 6.5).toFixed(2);
      card.style.transform = `perspective(950px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-3px)`;
    });

    document.addEventListener('pointerout', (e) => {
      const card = e.target.closest('.bento-card');
      if (!card) return;
      if (!card.contains(e.relatedTarget)) {
        card.style.transform = '';
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initStudio3D();
    initCard3DTilt();
  });
})();
