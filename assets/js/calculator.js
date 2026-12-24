/* ==========================================================================
   Типография «Возрождение» v2 — Калькулятор «Анатомия тиража»
   Поддержка всех 9 разделов продукции и бордово-золотая тема превью-листа.
   ========================================================================== */

(function () {
  const DATA = window.VP_DATA;
  if (!DATA) return;

  const QTY_STOPS = [50, 100, 200, 300, 500, 750, 1000, 1500, 2000, 3000, 5000, 10000, 20000, 50000];

  function formatRub(val) {
    return new Intl.NumberFormat('ru-RU').format(Math.round(val / 100) * 100) + ' ₽';
  }

  function formatNum(val) {
    return new Intl.NumberFormat('ru-RU').format(val);
  }

  function qtyToSlider(qty) {
    const clamped = Math.max(50, Math.min(50000, qty));
    const minL = Math.log(50);
    const maxL = Math.log(50000);
    return Math.round(((Math.log(clamped) - minL) / (maxL - minL)) * 1000);
  }

  function sliderToQty(pos) {
    const minL = Math.log(50);
    const maxL = Math.log(50000);
    const raw = Math.exp(minL + (pos / 1000) * (maxL - minL));
    let nearest = raw;
    for (const s of QTY_STOPS) {
      if (Math.abs(raw - s) / s < 0.08) {
        nearest = s;
        break;
      }
    }
    if (nearest < 200) return Math.round(nearest / 10) * 10;
    if (nearest < 1000) return Math.round(nearest / 50) * 50;
    if (nearest < 5000) return Math.round(nearest / 100) * 100;
    return Math.round(nearest / 500) * 500;
  }

  function computeEstimate(state, overrideQty) {
    const cfg = DATA.calcConfig;
    const prod = cfg.products.find((p) => p.id === state.product) || cfg.products[0];
    const fmt = cfg.formats.find((f) => f.id === state.format) || cfg.formats[3];
    const paper = cfg.papers.find((p) => p.id === state.paper) || cfg.papers[0];
    const color = cfg.colors.find((c) => c.id === state.color) || cfg.colors[2];
    const binding = cfg.bindings.find((b) => b.id === state.binding) || cfg.bindings[4];

    const qty = Math.max(1, Number(overrideQty ?? state.qty) || 1000);
    const pages = prod.hasPages ? Number(state.pages) || 32 : (prod.id === 'packaging' || prod.id === 'bag' ? 1 : 2);
    const sheetsPerCopy = prod.hasPages
      ? Math.max(1, pages / 4)
      : (prod.id === 'packaging' || prod.id === 'bag' ? 2.2 : (prod.id === 'souvenir' ? 1.8 : 1));

    let areaFactor = fmt.factor;
    if (fmt.id === 'custom') {
      const w = Math.max(50, Math.min(700, Number(state.customW) || 180));
      const h = Math.max(50, Math.min(1000, Number(state.customH) || 240));
      areaFactor = (w * h) / (210 * 297);
    }

    const effectiveOffsetThreshold = prod.hasPages ? 300 : 500;
    const method = qty >= effectiveOffsetThreshold || color.pantone ? 'offset' : 'digital';

    const paperCost = qty * sheetsPerCopy * areaFactor * 7.8 * paper.sheetCost;
    const prepBase = method === 'offset'
      ? (5400 + (prod.hasPages ? Math.ceil(pages / 8) * 1850 : 1200) + (color.pantone ? 3800 : 0))
      : (750 + (prod.hasPages ? 600 : 0));

    const pressRatePerSheet = method === 'offset'
      ? 3.1 * color.costFactor * Math.max(0.55, Math.sqrt(areaFactor))
      : 16.5 * color.costFactor * Math.max(0.65, areaFactor * 0.9);
    const pressCost = qty * sheetsPerCopy * pressRatePerSheet * (method === 'offset' && qty > 3000 ? 0.86 : 1);

    let finishSetup = 0;
    let finishRun = 0;
    state.finishes.forEach((fid) => {
      const f = cfg.finishes.find((x) => x.id === fid);
      if (f) {
        finishSetup += f.setup;
        finishRun += f.perUnit * qty * Math.max(0.7, Math.sqrt(areaFactor));
      }
    });

    if (prod.hasPages && binding.id !== 'none') {
      finishSetup += binding.setup;
      finishRun += binding.perUnit * qty * (binding.id === 'hardcover' ? 1 : 0.85);
    }

    const finishTotal = finishSetup + finishRun;
    const urgentMul = state.urgent ? 1.25 : 1.0;

    const rawTotal = (paperCost + prepBase + pressCost + finishTotal) * urgentMul;
    const low = rawTotal * 0.9;
    const high = rawTotal * 1.15;

    const sum = Math.max(1, paperCost + prepBase + pressCost + finishTotal);
    const shares = {
      paper: Math.round((paperCost / sum) * 100),
      prep: Math.round((prepBase / sum) * 100),
      press: Math.round((pressCost / sum) * 100),
      finish: 0,
    };
    shares.finish = Math.max(0, 100 - shares.paper - shares.prep - shares.press);

    const wMm = fmt.id === 'custom' ? Math.max(50, Math.min(700, Number(state.customW) || 180)) : fmt.w;
    const hMm = fmt.id === 'custom' ? Math.max(50, Math.min(1000, Number(state.customH) || 240)) : fmt.h;

    return {
      qty,
      method,
      methodLabel: method === 'offset' ? 'Офсетная печать' : 'Цифровая печать',
      methodHint: method === 'offset'
        ? `На ${formatNum(qty)} экз. офсет выгоднее цифры за счёт снижения доли приладки на штуку.`
        : `На ${formatNum(qty)} экз. цифра выгоднее и быстрее: не требуется вывод офсетных форм.`,
      low,
      high,
      perUnitLow: low / qty,
      perUnitHigh: high / qty,
      shares,
      prod,
      fmtLabel: fmt.id === 'custom' ? `${wMm}×${hMm} мм` : `${fmt.label} (${wMm}×${hMm} мм)`,
      wMm,
      hMm,
      paper,
      color,
      binding,
      pages,
      urgent: state.urgent,
    };
  }

  function renderSheetSvg(est) {
    const maxW = 140;
    const maxH = 84;
    const ratio = est.wMm / est.hMm;
    let dw = maxW;
    let dh = dw / ratio;
    if (dh > maxH) {
      dh = maxH;
      dw = dh * ratio;
    }
    const cx = 120;
    const cy = 56;
    const x = cx - dw / 2;
    const y = cy - dh / 2;
    const bleed = 4;
    const cDots = est.color.dots;
    const pantone = Boolean(est.color.pantone);

    return `
      <svg viewBox="0 0 240 114" aria-hidden="true">
        <rect x="${(x - bleed).toFixed(1)}" y="${(y - bleed).toFixed(1)}"
              width="${(dw + bleed * 2).toFixed(1)}" height="${(dh + bleed * 2).toFixed(1)}"
              fill="none" stroke="#C89F46" stroke-width="1" stroke-dasharray="3 2"/>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}"
              width="${dw.toFixed(1)}" height="${dh.toFixed(1)}"
              fill="#FFFFFF" stroke="#1E1F22" stroke-width="1.5"/>
        <line x1="${(x - 10).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x - 5).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${x.toFixed(1)}" y1="${(y - 10).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y - 5).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${(x + dw + 5).toFixed(1)}" y1="${y.toFixed(1)}" x2="${(x + dw + 10).toFixed(1)}" y2="${y.toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${(x + dw).toFixed(1)}" y1="${(y - 10).toFixed(1)}" x2="${(x + dw).toFixed(1)}" y2="${(y - 5).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${(x - 10).toFixed(1)}" y1="${(y + dh).toFixed(1)}" x2="${(x - 5).toFixed(1)}" y2="${(y + dh).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${x.toFixed(1)}" y1="${(y + dh + 5).toFixed(1)}" x2="${x.toFixed(1)}" y2="${(y + dh + 10).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${(x + dw + 5).toFixed(1)}" y1="${(y + dh).toFixed(1)}" x2="${(x + dw + 10).toFixed(1)}" y2="${(y + dh).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <line x1="${(x + dw).toFixed(1)}" y1="${(y + dh + 5).toFixed(1)}" x2="${(x + dw).toFixed(1)}" y2="${(y + dh + 10).toFixed(1)}" stroke="#1E1F22" stroke-width="1"/>
        <text x="${cx}" y="${cy - 3}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="600" fill="#701C35">${est.wMm}×${est.hMm}</text>
        <text x="${cx}" y="${cy + 10}" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="8.5" fill="#7A746D">${est.color.id}${pantone ? ' +P' : ''}</text>
        <circle cx="${(x + 9).toFixed(1)}" cy="${(y + dh - 8).toFixed(1)}" r="2.5" fill="${cDots[0] ? '#008AC9' : '#DFD9CE'}"/>
        <circle cx="${(x + 17).toFixed(1)}" cy="${(y + dh - 8).toFixed(1)}" r="2.5" fill="${cDots[1] ? '#C81E6E' : '#DFD9CE'}"/>
        <circle cx="${(x + 25).toFixed(1)}" cy="${(y + dh - 8).toFixed(1)}" r="2.5" fill="${cDots[2] ? '#C79300' : '#DFD9CE'}"/>
        <circle cx="${(x + 33).toFixed(1)}" cy="${(y + dh - 8).toFixed(1)}" r="2.5" fill="${cDots[3] ? '#1E1F22' : '#DFD9CE'}"/>
      </svg>`;
  }

  function initCalculator(root) {
    const cfg = DATA.calcConfig;
    const isExtended = root.dataset.calcMode === 'extended';

    const state = {
      product: root.dataset.defaultProduct || 'catalog',
      format: 'A4',
      customW: 180,
      customH: 240,
      pages: 32,
      paper: 'coated-matte',
      color: '4+4',
      finishes: ['lamination'],
      binding: 'stitch',
      qty: 1000,
      urgent: false,
      attachedFile: null,
      subitemLabel: '',
      previewMode: '3d',
    };

    const params = new URLSearchParams(window.location.search);
    if (params.get('product') && cfg.products.some((p) => p.id === params.get('product'))) {
      const p = cfg.products.find((x) => x.id === params.get('product'));
      state.product = p.id;
      state.format = p.defaultFormat;
      state.pages = p.defaultPages;
      state.qty = p.defaultQty;
      state.binding = p.defaultBinding;
    }
    if (params.get('item')) {
      state.subitemLabel = params.get('item');
    }

    root.innerHTML = `
      <div class="calc-layout">
        <div class="calc-form-panel">
          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">1. Изделие</span>
              <span class="calc-step__hint" data-role="subitem-badge">${state.subitemLabel ? `Выбрано: ${state.subitemLabel}` : 'Выбор подставляет типовые параметры'}</span>
            </div>
            <div class="calc-options" data-group="product">
              ${cfg.products.map((p) => `
                <button type="button" class="calc-option${p.id === state.product ? ' is-active' : ''}" data-value="${p.id}">
                  ${p.label}
                </button>
              `).join('')}
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">2. Формат и объём</span>
              <span class="calc-step__hint">Схема показывает обрез и вылеты 3 мм</span>
            </div>
            <div class="calc-options" data-group="format">
              ${cfg.formats.map((f) => `
                <button type="button" class="calc-option${f.id === state.format ? ' is-active' : ''}" data-value="${f.id}">
                  ${f.label}${f.id !== 'custom' ? ` <span class="calc-option__sub">${f.w}×${f.h}</span>` : ''}
                </button>
              `).join('')}
            </div>
            <div class="calc-inline-row" data-role="format-extras">
              <div class="custom-size-inputs" data-role="custom-size" hidden>
                <label class="mono-micro" for="calc-cw">Ш × В (мм)</label>
                <input id="calc-cw" type="number" min="50" max="700" value="${state.customW}" aria-label="Ширина в мм">
                <span>×</span>
                <input id="calc-ch" type="number" min="50" max="1000" value="${state.customH}" aria-label="Высота в мм">
              </div>
              <div data-role="pages-wrap" style="display:flex;align-items:center;gap:10px;">
                <label class="mono-micro" for="calc-pages">Полосность:</label>
                <select id="calc-pages" class="field__select" style="width:auto;min-height:38px;padding-block:6px;">
                  ${cfg.pageCounts.map((cnt) => `<option value="${cnt}"${cnt === state.pages ? ' selected' : ''}>${cnt} полос</option>`).join('')}
                </select>
              </div>
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">3. Бумага и плотность</span>
              <span class="calc-step__hint" data-role="paper-tip"></span>
            </div>
            <div class="paper-grid" data-group="paper">
              ${cfg.papers.map((p) => `
                <button type="button" class="paper-swatch-btn${p.id === state.paper ? ' is-active' : ''}" data-value="${p.id}" title="${p.tip}">
                  <span class="swatch-sample ${p.swatchClass}" aria-hidden="true"></span>
                  <span class="paper-swatch__meta">
                    <span class="paper-swatch__name">${p.label}</span>
                    <span class="paper-swatch__spec">${p.spec}</span>
                  </span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">4. Красочность</span>
              <span class="calc-step__hint">CMYK, ч/б или Pantone</span>
            </div>
            <div class="calc-options" data-group="color">
              ${cfg.colors.map((c) => `
                <button type="button" class="calc-option${c.id === state.color ? ' is-active' : ''}" data-value="${c.id}">
                  <span class="cmyk-dots" aria-hidden="true">
                    <span class="cmyk-dot is-c${c.dots[0] ? '' : ' is-off'}"></span>
                    <span class="cmyk-dot is-m${c.dots[1] ? '' : ' is-off'}"></span>
                    <span class="cmyk-dot is-y${c.dots[2] ? '' : ' is-off'}"></span>
                    <span class="cmyk-dot is-k"></span>
                  </span>
                  <span>${c.label}</span>
                </button>
              `).join('')}
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">5. Отделка и скрепление</span>
              <span class="calc-step__hint">Можно выбрать несколько операций</span>
            </div>
            <div class="finish-grid">
              ${cfg.finishes.map((f) => {
                const checked = state.finishes.includes(f.id);
                return `
                  <label class="check-tile${checked ? ' is-checked' : ''}">
                    <input type="checkbox" data-finish="${f.id}"${checked ? ' checked' : ''}>
                    <span>${f.label}</span>
                  </label>
                `;
              }).join('')}
            </div>
            <div class="calc-inline-row" data-role="binding-wrap">
              <label class="mono-micro" for="calc-binding">Скрепление:</label>
              <select id="calc-binding" class="field__select" style="width:auto;min-height:40px;padding-block:6px;">
                ${cfg.bindings.map((b) => `<option value="${b.id}"${b.id === state.binding ? ' selected' : ''}>${b.label}</option>`).join('')}
              </select>
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">6. Тираж и срок</span>
              <span class="calc-step__hint">От 50 до 50 000 экз.</span>
            </div>
            <div class="qty-control">
              <div class="qty-input-wrap">
                <input type="number" data-role="qty-input" min="10" max="100000" value="${state.qty}" aria-label="Тираж в экземплярах">
                <span>экз.</span>
              </div>
              <input type="range" class="qty-range" data-role="qty-range" min="0" max="1000" value="${qtyToSlider(state.qty)}" aria-label="Ползунок тиража">
            </div>
            <div class="qty-ticks" aria-hidden="true">
              <span>50</span><span>200</span><span>500</span><span>1 000</span><span>5 000</span><span>50 000</span>
            </div>
            <div class="calc-tip" data-role="method-tip"></div>
            <div class="calc-inline-row">
              <div class="segmented" role="group" aria-label="Срок изготовления">
                <button type="button" class="segmented__btn is-active" data-urgent="false">Стандартный срок</button>
                <button type="button" class="segmented__btn" data-urgent="true">Срочный запуск (+25%)</button>
              </div>
            </div>
          </div>

          <div class="calc-step">
            <div class="calc-step__head">
              <span class="calc-step__title">7. Прикрепить макет (по желанию)</span>
              <span class="calc-step__hint">PDF, AI, EPS, TIFF, ZIP до 200 МБ</span>
            </div>
            <div class="dropzone" data-dropzone="calc">
              <svg class="dropzone__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
                <path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>
              </svg>
              <span class="dropzone__title">Перетащите файл сюда или выберите с устройства</span>
              <span class="dropzone__hint">Проверим формат, вылеты 3 мм и шрифты в кривых</span>
              <input type="file" accept=".pdf,.ai,.eps,.tif,.tiff,.zip" aria-label="Прикрепить макет">
            </div>
            <div class="dropzone-status" data-role="dz-status" aria-live="polite"></div>
          </div>
        </div>

        <aside class="calc-summary" aria-label="Сводка расчёта">
          <div class="calc-summary__head">
            <span class="mono-micro">Сводка заказа</span>
            <span class="mono-micro" data-role="sum-method" style="color:var(--accent-champagne);">Офсет</span>
          </div>

          <div class="sheet-preview">
            <div class="sheet-preview__bar">
              <span class="mono-micro" style="color:var(--ink-on-dark-muted);">Предпросмотр изделия</span>
              <div class="preview-mode-switch" role="group" aria-label="Режим предпросмотра">
                <button type="button" class="preview-mode-btn is-active" data-preview-mode="3d">3D макет</button>
                <button type="button" class="preview-mode-btn" data-preview-mode="2d">2D чертёж</button>
              </div>
            </div>
            <div data-role="preview-3d" style="width:100%;"></div>
            <div data-role="svg-preview" style="width:100%;" hidden></div>
            <div class="sheet-preview__meta">
              <span data-role="sum-fmt">A4 (210×297 мм)</span>
              <span>вылеты 3 мм</span>
            </div>
          </div>

          <div class="summary-specs" data-role="sum-specs"></div>

          <div>
            <div class="mono-micro" style="margin-bottom:8px;color:var(--gold-champagne);">Из чего складывается стоимость</div>
            <div class="breakdown-bar" role="img" aria-label="Доли стоимости по статьям расходов">
              <div class="breakdown-seg breakdown-seg--paper" data-bar="paper" style="width:38%"></div>
              <div class="breakdown-seg breakdown-seg--prep" data-bar="prep" style="width:18%"></div>
              <div class="breakdown-seg breakdown-seg--press" data-bar="press" style="width:29%"></div>
              <div class="breakdown-seg breakdown-seg--finish" data-bar="finish" style="width:15%"></div>
            </div>
            <div class="breakdown-legend" data-role="bar-legend"></div>
          </div>

          <div class="summary-price-box">
            <div class="mono-micro" style="color:rgba(241,230,178,0.85);margin-bottom:4px;">Ориентировочный бюджет</div>
            <div class="summary-price-main" data-role="sum-price">—</div>
            <div class="summary-price-sub" data-role="sum-unit">—</div>
          </div>

          <p class="summary-note">
            Расчёт ориентировочный. Точную стоимость фиксирует менеджер после проверки макета и наличия бумаги.
          </p>

          <div class="summary-actions">
            <button type="button" class="btn btn--primary btn--lg btn--full" data-role="open-calc-order">
              Запросить точный расчёт
            </button>
            <button type="button" class="btn btn--secondary btn--md btn--full" data-role="copy-spec">
              Скопировать спецификацию
            </button>
          </div>
        </aside>
      </div>

      ${isExtended ? `<div class="section--ruled" style="margin-top:40px;padding-top:32px;" data-role="compare-wrap"></div>` : ''}
    `;

    const subitemBadge = root.querySelector('[data-role="subitem-badge"]');
    const paperTip = root.querySelector('[data-role="paper-tip"]');
    const customSizeEl = root.querySelector('[data-role="custom-size"]');
    const pagesWrap = root.querySelector('[data-role="pages-wrap"]');
    const bindingWrap = root.querySelector('[data-role="binding-wrap"]');
    const qtyInput = root.querySelector('[data-role="qty-input"]');
    const qtyRange = root.querySelector('[data-role="qty-range"]');
    const methodTip = root.querySelector('[data-role="method-tip"]');
    const sumMethod = root.querySelector('[data-role="sum-method"]');
    const preview3d = root.querySelector('[data-role="preview-3d"]');
    const svgPreview = root.querySelector('[data-role="svg-preview"]');
    const sumFmt = root.querySelector('[data-role="sum-fmt"]');
    const sumSpecs = root.querySelector('[data-role="sum-specs"]');
    const barLegend = root.querySelector('[data-role="bar-legend"]');
    const sumPrice = root.querySelector('[data-role="sum-price"]');
    const sumUnit = root.querySelector('[data-role="sum-unit"]');
    const compareWrap = root.querySelector('[data-role="compare-wrap"]');

    let mobileBar = document.querySelector('.mobile-calc-bar');
    if (!mobileBar) {
      mobileBar = document.createElement('div');
      mobileBar.className = 'mobile-calc-bar';
      mobileBar.innerHTML = `
        <div class="mobile-calc-bar__info">
          <span class="mobile-calc-bar__price" data-mob="price">—</span>
          <span class="mobile-calc-bar__meta" data-mob="meta">1 000 экз. · Офсет</span>
        </div>
        <button type="button" class="btn btn--gold btn--md" data-mob="cta">Точный расчёт</button>
      `;
      document.body.appendChild(mobileBar);
      mobileBar.querySelector('[data-mob="cta"]').addEventListener('click', () => {
        openOrderModal(computeEstimate(state));
      });
    }

    function buildSpecText(est) {
      const finLabels = state.finishes
        .map((id) => cfg.finishes.find((f) => f.id === id)?.label)
        .filter(Boolean)
        .join(', ');
      return [
        `Изделие: ${state.subitemLabel || est.prod.label}`,
        `Формат: ${est.fmtLabel}`,
        est.prod.hasPages ? `Полосность: ${est.pages} полос` : null,
        `Бумага: ${est.paper.label} (${est.paper.spec})`,
        `Красочность: ${est.color.label}`,
        est.prod.hasPages ? `Скрепление: ${est.binding.label}` : null,
        finLabels ? `Отделка: ${finLabels}` : 'Отделка: без дополнительной отделки',
        `Тираж: ${formatNum(est.qty)} экз.`,
        `Технология: ${est.methodLabel}`,
        `Срок: ${est.urgent ? 'срочный' : 'стандартный'}`,
        `Ориентир по бюджету: ${formatRub(est.low)} – ${formatRub(est.high)}`,
        state.attachedFile ? `Макет: ${state.attachedFile}` : null,
      ].filter(Boolean).join('\n');
    }

    function openOrderModal(est) {
      if (typeof window.vpOpenRequestModal === 'function') {
        window.vpOpenRequestModal({
          title: 'Запрос точного расчёта',
          subtitle: 'Спецификация из калькулятора уже подставлена в поле задачи.',
          presetText: buildSpecText(est),
          attachedFile: state.attachedFile,
        });
      }
    }

    function update() {
      const est = computeEstimate(state);
      customSizeEl.hidden = state.format !== 'custom';
      pagesWrap.hidden = !est.prod.hasPages;
      bindingWrap.hidden = !est.prod.hasPages;

      if (subitemBadge) {
        subitemBadge.textContent = state.subitemLabel ? `Позиция: ${state.subitemLabel}` : 'Выбор подставляет типовые параметры';
      }
      paperTip.textContent = est.paper.tip;
      methodTip.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" style="flex-shrink:0;margin-top:2px;"><circle cx="12" cy="12" r="9"/><path d="M12 8v4m0 4h.01"/></svg><span>${est.methodHint}</span>`;

      sumMethod.textContent = est.methodLabel;
      if (state.previewMode === '3d' && typeof window.vpRenderCalc3D === 'function' && preview3d) {
        preview3d.hidden = false;
        svgPreview.hidden = true;
        window.vpRenderCalc3D(preview3d, est, state.finishes);
      } else {
        if (preview3d) preview3d.hidden = true;
        svgPreview.hidden = false;
        svgPreview.innerHTML = renderSheetSvg(est);
      }
      sumFmt.textContent = est.fmtLabel;

      const finSummary = state.finishes.length
        ? state.finishes.map((id) => cfg.finishes.find((f) => f.id === id)?.label.split(' / ')[0]).join(', ')
        : 'Без отделки';

      sumSpecs.innerHTML = `
        <div class="summary-spec-row"><span>Изделие</span><span>${state.subitemLabel || est.prod.label}${est.prod.hasPages ? `, ${est.pages} стр.` : ''}</span></div>
        <div class="summary-spec-row"><span>Бумага</span><span>${est.paper.label.split(' ')[0]} ${est.paper.spec}</span></div>
        <div class="summary-spec-row"><span>Красочность</span><span>${est.color.label}</span></div>
        <div class="summary-spec-row"><span>Отделка</span><span>${finSummary}</span></div>
        <div class="summary-spec-row"><span>Тираж</span><span>${formatNum(est.qty)} экз.</span></div>
      `;

      root.querySelector('[data-bar="paper"]').style.width = `${est.shares.paper}%`;
      root.querySelector('[data-bar="prep"]').style.width = `${est.shares.prep}%`;
      root.querySelector('[data-bar="press"]').style.width = `${est.shares.press}%`;
      root.querySelector('[data-bar="finish"]').style.width = `${est.shares.finish}%`;

      barLegend.innerHTML = `
        <div class="breakdown-legend__item"><span class="breakdown-legend__name"><i class="breakdown-swatch breakdown-seg--paper"></i>Бумага</span><span>~${est.shares.paper}%</span></div>
        <div class="breakdown-legend__item"><span class="breakdown-legend__name"><i class="breakdown-swatch breakdown-seg--prep"></i>Приладка</span><span>~${est.shares.prep}%</span></div>
        <div class="breakdown-legend__item"><span class="breakdown-legend__name"><i class="breakdown-swatch breakdown-seg--press"></i>Печать</span><span>~${est.shares.press}%</span></div>
        <div class="breakdown-legend__item"><span class="breakdown-legend__name"><i class="breakdown-swatch breakdown-seg--finish"></i>Отделка</span><span>~${est.shares.finish}%</span></div>
      `;

      const rangeText = `${formatRub(est.low)} – ${formatRub(est.high)}`;
      sumPrice.textContent = rangeText;
      sumUnit.textContent = `~${Math.round(est.perUnitLow)} – ${Math.round(est.perUnitHigh)} ₽ за 1 экз.`;

      const mobPrice = mobileBar.querySelector('[data-mob="price"]');
      const mobMeta = mobileBar.querySelector('[data-mob="meta"]');
      if (mobPrice) mobPrice.textContent = rangeText;
      if (mobMeta) mobMeta.textContent = `${formatNum(est.qty)} экз. · ${est.method === 'offset' ? 'Офсет' : 'Цифра'}`;

      if (compareWrap) {
        const qList = [
          Math.max(50, Math.round(est.qty / 2 / 50) * 50),
          est.qty,
          Math.min(50000, est.qty * 3),
        ].filter((v, idx, arr) => arr.indexOf(v) === idx);
        while (qList.length < 3) qList.push(qList[qList.length - 1] * 2);

        const rows = qList.map((q) => {
          const e = computeEstimate(state, q);
          const active = q === est.qty;
          return `
            <tr${active ? ' style="background:var(--gold-champagne-soft);font-weight:600;"' : ''}>
              <td class="num"><strong>${formatNum(q)} экз.</strong>${active ? ' · текущий' : ''}</td>
              <td>${e.methodLabel}</td>
              <td class="num">${formatRub(e.low)} – ${formatRub(e.high)}</td>
              <td class="num">${Math.round(e.perUnitLow)} – ${Math.round(e.perUnitHigh)} ₽</td>
              <td class="num">~${e.shares.prep}%</td>
            </tr>`;
        }).join('');

        compareWrap.innerHTML = `
          <div style="display:flex;align-items:baseline;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px;">
            <h3>Сравнение стоимости по тиражам</h3>
            <span class="mono-micro" style="color:var(--burgundy-muted);">Текущие параметры · ориентир</span>
          </div>
          <div class="data-table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Тираж</th>
                  <th>Технология</th>
                  <th>Бюджет партии</th>
                  <th>Цена за 1 экз.</th>
                  <th>Доля приладки</th>
                </tr>
              </thead>
              <tbody>${rows}</tbody>
            </table>
          </div>
        `;
      }
    }

    root.querySelectorAll('[data-group="product"] button').forEach((btn) => {
      btn.addEventListener('click', () => {
        const val = btn.dataset.value;
        const p = cfg.products.find((x) => x.id === val);
        state.product = val;
        state.subitemLabel = '';
        if (p) {
          state.format = p.defaultFormat;
          state.pages = p.defaultPages;
          state.qty = p.defaultQty;
          state.binding = p.defaultBinding;
          qtyInput.value = state.qty;
          qtyRange.value = qtyToSlider(state.qty);
          root.querySelector('#calc-pages').value = String(state.pages);
          root.querySelector('#calc-binding').value = state.binding;
          root.querySelectorAll('[data-group="format"] button').forEach((b) => b.classList.toggle('is-active', b.dataset.value === state.format));
        }
        root.querySelectorAll('[data-group="product"] button').forEach((b) => b.classList.toggle('is-active', b === btn));
        update();
      });
    });

    ['format', 'paper', 'color'].forEach((grp) => {
      root.querySelectorAll(`[data-group="${grp}"] button`).forEach((btn) => {
        btn.addEventListener('click', () => {
          state[grp] = btn.dataset.value;
          root.querySelectorAll(`[data-group="${grp}"] button`).forEach((b) => b.classList.toggle('is-active', b === btn));
          update();
        });
      });
    });

    root.querySelector('#calc-cw').addEventListener('input', (e) => { state.customW = Number(e.target.value) || 180; update(); });
    root.querySelector('#calc-ch').addEventListener('input', (e) => { state.customH = Number(e.target.value) || 240; update(); });
    root.querySelector('#calc-pages').addEventListener('change', (e) => { state.pages = Number(e.target.value); update(); });
    root.querySelector('#calc-binding').addEventListener('change', (e) => { state.binding = e.target.value; update(); });

    root.querySelectorAll('[data-finish]').forEach((input) => {
      input.addEventListener('change', () => {
        const id = input.dataset.finish;
        if (input.checked) {
          if (!state.finishes.includes(id)) state.finishes.push(id);
        } else {
          state.finishes = state.finishes.filter((x) => x !== id);
        }
        input.closest('.check-tile').classList.toggle('is-checked', input.checked);
        update();
      });
    });

    qtyInput.addEventListener('input', () => {
      const val = Math.max(10, Math.min(100000, Number(qtyInput.value) || 50));
      state.qty = val;
      qtyRange.value = qtyToSlider(val);
      update();
    });

    qtyRange.addEventListener('input', () => {
      const val = sliderToQty(Number(qtyRange.value));
      state.qty = val;
      qtyInput.value = val;
      update();
    });

    root.querySelectorAll('[data-urgent]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.urgent = btn.dataset.urgent === 'true';
        root.querySelectorAll('[data-urgent]').forEach((b) => b.classList.toggle('is-active', b === btn));
        update();
      });
    });

    root.querySelectorAll('[data-preview-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        state.previewMode = btn.dataset.previewMode;
        root.querySelectorAll('[data-preview-mode]').forEach((b) => b.classList.toggle('is-active', b === btn));
        update();
      });
    });

    root.querySelector('[data-role="open-calc-order"]').addEventListener('click', () => openOrderModal(computeEstimate(state)));
    root.querySelector('[data-role="copy-spec"]').addEventListener('click', () => {
      if (typeof window.vpCopyText === 'function') window.vpCopyText(buildSpecText(computeEstimate(state)), 'Спецификация скопирована');
    });

    if (typeof window.vpAttachDropzone === 'function') {
      window.vpAttachDropzone(
        root.querySelector('[data-dropzone="calc"]'),
        root.querySelector('[data-role="dz-status"]'),
        (fileName) => { state.attachedFile = fileName; }
      );
    }

    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver((entries) => {
        entries.forEach((entry) => mobileBar.classList.toggle('is-visible', entry.isIntersecting));
      }, { threshold: 0.08 });
      observer.observe(root);
    }

    root.vpApplyPreset = function (preset) {
      if (preset.product) {
        state.product = preset.product;
        const p = cfg.products.find((x) => x.id === preset.product);
        if (p) {
          state.format = preset.format || p.defaultFormat;
          state.pages = p.defaultPages;
          state.qty = preset.qty || p.defaultQty;
          state.binding = preset.binding || p.defaultBinding;
          qtyInput.value = state.qty;
          qtyRange.value = qtyToSlider(state.qty);
          root.querySelector('#calc-pages').value = String(state.pages);
          root.querySelector('#calc-binding').value = state.binding;
        }
      }
      if (preset.subitemLabel !== undefined) state.subitemLabel = preset.subitemLabel;
      if (preset.paper) state.paper = preset.paper;
      if (preset.color) state.color = preset.color;
      if (preset.qty) {
        state.qty = preset.qty;
        qtyInput.value = preset.qty;
        qtyRange.value = qtyToSlider(preset.qty);
      }
      if (Array.isArray(preset.finishes)) {
        state.finishes = [...preset.finishes];
        root.querySelectorAll('[data-finish]').forEach((input) => {
          const on = state.finishes.includes(input.dataset.finish);
          input.checked = on;
          input.closest('.check-tile').classList.toggle('is-checked', on);
        });
      }
      ['product', 'format', 'paper', 'color'].forEach((grp) => {
        root.querySelectorAll(`[data-group="${grp}"] button`).forEach((b) => {
          b.classList.toggle('is-active', b.dataset.value === state[grp]);
        });
      });
      update();
    };

    update();
  }

  document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('[data-calculator]').forEach(initCalculator);
  });
})();
