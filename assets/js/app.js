/* ==========================================================================
   Типография «Возрождение» v3 — Анимации, табы «О компании»,
   аккордеон преимуществ, Bento-продукция (9 уникальных фото), галерея и отзывы.
   ========================================================================== */

(function () {
  const DATA = window.VP_DATA;
  const vpUrl = (p) => {
    const b = document.documentElement.dataset.base || './';
    if (!p || /^(https?:|mailto:|tel:|#|data:)/i.test(p)) return p;
    return b + String(p).replace(/^\/+/, '');
  };
  window.vpUrl = vpUrl;
  const ARROW_SVG = '<svg class="arrow-icon" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';
  const CHECK_SVG = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><path d="m5 12 5 5 9-9"/></svg>';

  /* Тосты */
  let toastContainer = null;
  function showToast(message) {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'toast-container';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `<span class="toast__dot" aria-hidden="true"></span><span>${message}</span>`;
    toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-visible'));
    setTimeout(() => {
      el.classList.remove('is-visible');
      setTimeout(() => el.remove(), 220);
    }, 1800);
  }

  function copyText(text, label) {
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(() => showToast(label || 'Скопировано в буфер')).catch(() => fallbackCopy(text, label));
    } else {
      fallbackCopy(text, label);
    }
  }

  function fallbackCopy(text, label) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast(label || 'Скопировано в буфер'); } catch { showToast('Не удалось скопировать'); }
    ta.remove();
  }

  window.vpCopyText = copyText;
  window.vpShowToast = showToast;

  /* ------------------------------------------------------------------------
     Анимации: индикатор прокрутки, Scroll-Reveal, живые счётчики
     ------------------------------------------------------------------------ */
  function initMotion() {
    const bar = document.querySelector('.scroll-progress');
    if (bar) {
      let ticking = false;
      const updateBar = () => {
        const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
        const ratio = Math.max(0, Math.min(1, window.scrollY / docH));
        bar.style.transform = `scaleX(${ratio.toFixed(4)})`;
        ticking = false;
      };
      window.addEventListener('scroll', () => {
        if (!ticking) {
          ticking = true;
          requestAnimationFrame(updateBar);
        }
      }, { passive: true });
      updateBar();
    }

    const targets = document.querySelectorAll('.reveal, .reveal-media');
    if (!('IntersectionObserver' in window)) {
      targets.forEach((el) => el.classList.add('is-visible'));
    } else {
      const io = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            obs.unobserve(entry.target);
          }
        });
      }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

      targets.forEach((el) => io.observe(el));

      // Безопасный fallback: если элемент уже в видимой области или выше
      setTimeout(() => {
        targets.forEach((el) => {
          const rect = el.getBoundingClientRect();
          if (rect.top < window.innerHeight * 1.15) el.classList.add('is-visible');
        });
      }, 250);
    }

    // Счётчики цифр
    const counters = document.querySelectorAll('[data-counter]');
    if (counters.length && 'IntersectionObserver' in window) {
      const cio = new IntersectionObserver((entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const end = Number(el.dataset.counter) || 0;
          const start = Number(el.dataset.counterStart) || 0;
          const suffix = el.dataset.counterSuffix || '';
          const duration = 700;
          const t0 = performance.now();
          const step = (now) => {
            const p = Math.min(1, (now - t0) / duration);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = Math.round(start + (end - start) * eased) + suffix;
            if (p < 1) requestAnimationFrame(step);
          };
          requestAnimationFrame(step);
          obs.unobserve(el);
        });
      }, { threshold: 0.35 });
      counters.forEach((c) => cio.observe(c));
    }
  }

  /* ------------------------------------------------------------------------
     Дропзона
     ------------------------------------------------------------------------ */
  const ALLOWED_EXT = ['pdf', 'ai', 'eps', 'tif', 'tiff', 'zip'];
  const MAX_MB = 200;

  function attachDropzone(zoneEl, statusEl, onFile) {
    if (!zoneEl || !statusEl) return;
    const input = zoneEl.querySelector('input[type="file"]');

    function handleFile(file) {
      if (!file) return;
      const parts = file.name.split('.');
      const ext = parts.length > 1 ? parts.pop().toLowerCase() : '';
      const sizeMb = file.size / (1024 * 1024);

      if (!ALLOWED_EXT.includes(ext)) {
        statusEl.className = 'dropzone-status dropzone-status--error is-visible';
        statusEl.textContent = `Формат .${ext || 'неизвестен'} не подходит для печати. Сохраните макет в PDF, AI, EPS, TIFF или ZIP.`;
        if (onFile) onFile(null);
        return;
      }
      if (sizeMb > MAX_MB) {
        statusEl.className = 'dropzone-status dropzone-status--error is-visible';
        statusEl.textContent = `Файл весит ${sizeMb.toFixed(1)} МБ (лимит ${MAX_MB} МБ). Укажите ссылку на облако в комментарии.`;
        if (onFile) onFile(null);
        return;
      }

      statusEl.className = 'dropzone-status dropzone-status--progress is-visible';
      statusEl.innerHTML = `<div style="display:flex;justify-content:space-between;gap:12px;"><span>Проверяем «${file.name}»...</span><span class="mono">${sizeMb < 1 ? (file.size / 1024).toFixed(0) + ' КБ' : sizeMb.toFixed(1) + ' МБ'}</span></div><div class="upload-bar"><div class="upload-bar__fill"></div></div>`;
      const fill = statusEl.querySelector('.upload-bar__fill');
      requestAnimationFrame(() => { fill.style.width = '100%'; });

      setTimeout(() => {
        statusEl.className = 'dropzone-status dropzone-status--ok is-visible';
        statusEl.innerHTML = `<strong>Файл прикреплён: ${file.name}</strong> · формат .${ext.toUpperCase()} поддерживается.`;
        if (onFile) onFile(file.name);
      }, 300);
    }

    ['dragenter', 'dragover'].forEach((evt) => zoneEl.addEventListener(evt, (e) => { e.preventDefault(); zoneEl.classList.add('is-dragover'); }));
    ['dragleave', 'drop'].forEach((evt) => zoneEl.addEventListener(evt, (e) => { e.preventDefault(); zoneEl.classList.remove('is-dragover'); }));
    zoneEl.addEventListener('drop', (e) => handleFile(e.dataTransfer?.files?.[0]));
    if (input) input.addEventListener('change', () => handleFile(input.files?.[0]));
  }

  window.vpAttachDropzone = attachDropzone;

  /* ------------------------------------------------------------------------
     Модальное окно
     ------------------------------------------------------------------------ */
  let modalOverlay = null;
  function ensureModal() {
    if (modalOverlay) return modalOverlay;
    modalOverlay = document.createElement('div');
    modalOverlay.className = 'modal-overlay';
    modalOverlay.setAttribute('role', 'dialog');
    modalOverlay.setAttribute('aria-modal', 'true');
    modalOverlay.innerHTML = `
      <div class="modal-dialog" tabindex="-1">
        <div class="modal-head">
          <div>
            <h3 data-modal="title">Окно</h3>
            <p class="section-meta" data-modal="subtitle" style="margin-top:4px;font-size:14px;"></p>
          </div>
          <button type="button" class="modal-close" data-modal="close" aria-label="Закрыть">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M18 6 6 18M6 6l12 12"/></svg>
          </button>
        </div>
        <div data-modal="body"></div>
      </div>
    `;
    document.body.appendChild(modalOverlay);
    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay || e.target.closest('[data-modal="close"]')) closeModal();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalOverlay.classList.contains('is-open')) closeModal();
    });
    return modalOverlay;
  }

  function closeModal() {
    if (!modalOverlay) return;
    modalOverlay.classList.remove('is-open');
    document.body.style.overflow = '';
  }

  function openModal({ title, subtitle, html, wide }) {
    const ov = ensureModal();
    const dlg = ov.querySelector('.modal-dialog');
    dlg.classList.toggle('modal-dialog--wide', Boolean(wide));
    ov.querySelector('[data-modal="title"]').textContent = title || '';
    const sub = ov.querySelector('[data-modal="subtitle"]');
    sub.textContent = subtitle || '';
    sub.hidden = !subtitle;
    ov.querySelector('[data-modal="body"]').innerHTML = html;
    ov.classList.add('is-open');
    document.body.style.overflow = 'hidden';
    dlg.focus();
    return ov;
  }

  function openRequestModal({ title, subtitle, presetText, attachedFile } = {}) {
    const ov = openModal({
      title: title || 'Загрузить макет на проверку',
      subtitle: subtitle || 'Ответим в рабочее время (приём заказов пн–вс).',
      html: `
        <form data-brief-form="modal" novalidate>
          <div class="form-grid">
            <div class="field">
              <label class="field__label" for="m-name">Имя или компания</label>
              <input class="field__input" id="m-name" name="name" type="text" placeholder="Например: Алексей, ООО «Свет»" required>
              <span class="field__error">Укажите имя или название компании</span>
            </div>
            <div class="field">
              <label class="field__label" for="m-contact">Телефон или e-mail</label>
              <input class="field__input" id="m-contact" name="contact" type="text" placeholder="+7 (___) ___-__-__ или почта" required>
              <span class="field__error">Укажите телефон или почту</span>
            </div>
            <div class="field field--full">
              <label class="field__label" for="m-task">Описание заказа / ТЗ</label>
              <textarea class="field__textarea" id="m-task" name="task" rows="5" placeholder="Изделие, формат, бумага, красочность, тираж">${presetText || ''}</textarea>
            </div>
            <div class="field field--full">
              <div class="dropzone" data-dropzone="modal">
                <svg class="dropzone__icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 16V4m0 0-4 4m4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/></svg>
                <span class="dropzone__title">${attachedFile ? `Прикреплён: ${attachedFile}` : 'Прикрепить макет (PDF, AI, EPS, TIFF, ZIP)'}</span>
                <span class="dropzone__hint">до 200 МБ</span>
                <input type="file" accept=".pdf,.ai,.eps,.tif,.tiff,.zip">
              </div>
              <div class="dropzone-status${attachedFile ? ' dropzone-status--ok is-visible' : ''}" data-role="m-dz-status">${attachedFile ? `Файл из калькулятора: ${attachedFile}` : ''}</div>
            </div>
          </div>
          <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;margin-top:20px;">
            <span class="mono-micro" style="color:var(--ink-muted);">Локальная демонстрация формы</span>
            <button type="submit" class="btn btn--primary btn--lg">Отправить на расчёт</button>
          </div>
        </form>
      `,
    });
    attachDropzone(ov.querySelector('[data-dropzone="modal"]'), ov.querySelector('[data-role="m-dz-status"]'));
    bindBriefForm(ov.querySelector('[data-brief-form="modal"]'));
  }

  window.vpOpenRequestModal = openRequestModal;

  function bindBriefForm(form) {
    if (!form || form.dataset.bound === '1') return;
    form.dataset.bound = '1';

    const validateField = (input) => {
      const err = input.parentElement.querySelector('.field__error');
      const ok = input.value.trim().length >= 2;
      input.classList.toggle('is-error', !ok);
      if (err) err.classList.toggle('is-visible', !ok);
      return ok;
    };

    form.querySelectorAll('[required]').forEach((input) => {
      input.addEventListener('blur', () => validateField(input));
      input.addEventListener('input', () => {
        if (input.classList.contains('is-error')) validateField(input);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let valid = true;
      form.querySelectorAll('[required]').forEach((input) => {
        if (!validateField(input)) valid = false;
      });
      if (!valid) return;

      const btn = form.querySelector('button[type="submit"]');
      btn.classList.add('is-loading');
      btn.innerHTML = '<span class="btn-spinner" aria-hidden="true"></span><span>Отправляем...</span>';
      const ticket = 'В-' + Math.floor(1000 + Math.random() * 9000);
      const nameVal = form.querySelector('[name="name"]')?.value.trim() || '';
      const contactVal = form.querySelector('[name="contact"]')?.value.trim() || '';

      setTimeout(() => {
        form.innerHTML = `<div class="form-success"><strong>Заявка ${ticket} принята (локальная демонстрация).</strong><br>Спасибо, ${nameVal}. Контакт: <span class="mono">${contactVal}</span>.<br>На рабочем сайте vozrodprint.ru заявка передаётся технологу (пн–вс).</div>`;
        showToast(`Сформирована заявка ${ticket}`);
      }, 360);
    });
  }

  /* ------------------------------------------------------------------------
     Шапка и мобильное меню
     ------------------------------------------------------------------------ */
  function initHeader() {
    const header = document.querySelector('.site-header');
    if (header) {
      const onScroll = () => header.classList.toggle('is-scrolled', window.scrollY > 20);
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    document.querySelectorAll('.nav-item--has-sub').forEach((item) => {
      const trigger = item.querySelector('.nav-link');
      let closeTimer = null;
      item.addEventListener('mouseenter', () => {
        clearTimeout(closeTimer);
        document.querySelectorAll('.nav-item.is-open').forEach((o) => { if (o !== item) o.classList.remove('is-open'); });
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
      });
      item.addEventListener('mouseleave', () => {
        closeTimer = setTimeout(() => {
          item.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
        }, 150);
      });
      trigger.addEventListener('click', (e) => {
        if (window.innerWidth >= 1200) return;
        e.preventDefault();
        const isOpen = item.classList.toggle('is-open');
        trigger.setAttribute('aria-expanded', String(isOpen));
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        document.querySelectorAll('.nav-item.is-open').forEach((item) => {
          item.classList.remove('is-open');
          item.querySelector('.nav-link')?.setAttribute('aria-expanded', 'false');
        });
      }
    });

    const drawer = document.querySelector('.mobile-drawer');
    const toggleBtn = document.querySelector('.menu-toggle');
    if (drawer && toggleBtn) {
      const setOpen = (open) => {
        drawer.classList.toggle('is-open', open);
        toggleBtn.setAttribute('aria-expanded', String(open));
        document.body.style.overflow = open ? 'hidden' : '';
      };
      toggleBtn.addEventListener('click', () => setOpen(true));
      drawer.querySelectorAll('[data-drawer-close]').forEach((el) => el.addEventListener('click', () => setOpen(false)));
      drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
    }
  }

  /* ------------------------------------------------------------------------
     Табы «О компании» (15 возможностей в 3 понятных вкладках)
     ------------------------------------------------------------------------ */
  function initAboutTabs() {
    const wrap = document.querySelector('[data-about-tabs]');
    if (!wrap || !DATA) return;
    const btns = wrap.querySelectorAll('[data-about-tab]');
    const listEl = wrap.querySelector('[data-about-list]');

    function render(tabId) {
      const tab = DATA.aboutTabs.find((t) => t.id === tabId) || DATA.aboutTabs[0];
      btns.forEach((b) => {
        const active = b.dataset.aboutTab === tab.id;
        b.classList.toggle('is-active', active);
        b.setAttribute('aria-selected', String(active));
      });
      listEl.innerHTML = tab.items
        .map((text, idx) => `<li><span class="tab-list__idx">0${idx + 1}</span><span>${text}</span></li>`)
        .join('');
    }

    btns.forEach((b) => b.addEventListener('click', () => render(b.dataset.aboutTab)));
    render(DATA.aboutTabs[0].id);
  }

  /* ------------------------------------------------------------------------
     Преимущества (тёмный графитовый аккордеон-реестр)
     ------------------------------------------------------------------------ */
  function initAdvantages() {
    const wrap = document.querySelector('[data-advantages-ledger]');
    if (!wrap || !DATA) return;
    wrap.innerHTML = DATA.advantages.map((a, idx) => `
      <div class="adv-row${idx < 2 ? ' is-open' : ''}" data-adv-row role="button" tabindex="0" aria-expanded="${idx < 2}">
        <div class="adv-row__head">
          <div class="adv-row__left">
            <span class="adv-row__num">${a.num}</span>
            <h3 class="adv-row__title">${a.title}</h3>
          </div>
          <span class="adv-row__plus" aria-hidden="true">+</span>
        </div>
        <div class="adv-row__body">
          <div class="adv-row__inner">
            <p class="adv-row__desc">${a.desc}</p>
          </div>
        </div>
      </div>
    `).join('');

    wrap.querySelectorAll('[data-adv-row]').forEach((row) => {
      const toggle = () => {
        const open = row.classList.toggle('is-open');
        row.setAttribute('aria-expanded', String(open));
      };
      row.addEventListener('click', toggle);
      row.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); }
      });
    });
  }

  /* ------------------------------------------------------------------------
     Bento-сетка «Продукция» (9 оригинальных блоков, 9 уникальных фото)
     ------------------------------------------------------------------------ */
  function countWord(n) {
    if (n === 1) return '1 позиция';
    if (n >= 2 && n <= 4) return `${n} позиции`;
    return `${n} позиций`;
  }

  function renderBentoCard(group, linkToPrice, isFiltered) {
    const layoutClass = isFiltered ? 'bento-card--vertical' : `bento-card--${group.layout || 'vertical'}`;
    const chips = group.items.map((item) => {
      if (linkToPrice) {
        const url = vpUrl(`/price/?product=${encodeURIComponent(group.calcProduct)}&item=${encodeURIComponent(item)}`);
        return `<a href="${url}" class="prod-subitem-chip">${item}</a>`;
      }
      return `<button type="button" class="prod-subitem-chip" data-calc-item="${item}" data-calc-product="${group.calcProduct}">${item}</button>`;
    }).join('');

    const footHref = linkToPrice ? vpUrl(`/price/?product=${encodeURIComponent(group.calcProduct)}`) : '#calculator';

    return `
      <article class="bento-card ${layoutClass}" id="${group.id}">
        <div class="bento-card__media">
          <img src="${vpUrl(group.image)}" alt="${group.alt}" loading="lazy">
        </div>
        <div class="bento-card__body">
          <div class="bento-card__head">
            <h3 class="bento-card__title">${group.title}</h3>
            <span class="bento-card__count">${countWord(group.items.length)}</span>
          </div>
          <p class="bento-card__desc">${group.desc}</p>
          <div class="prod-subitems" aria-label="Подразделы: ${group.title}">${chips}</div>
          <div class="bento-card__foot">
            <a href="${footHref}" class="catalog-card__link" ${linkToPrice ? '' : `data-calc-product="${group.calcProduct}" data-calc-item="${group.title}"`}>
              <span>Рассчитать раздел</span>${ARROW_SVG}
            </a>
          </div>
        </div>
      </article>
    `;
  }

  function bindSubitemCalcButtons(scope) {
    scope.querySelectorAll('[data-calc-product]').forEach((el) => {
      el.addEventListener('click', (e) => {
        const calcRoot = document.querySelector('[data-calculator]');
        if (!calcRoot || typeof calcRoot.vpApplyPreset !== 'function') return;
        e.preventDefault();
        const product = el.dataset.calcProduct;
        const item = el.dataset.calcItem || '';
        calcRoot.vpApplyPreset({ product, subitemLabel: item });
        calcRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
        showToast(`Выбрано в калькуляторе: ${item}`);
      });
    });
  }

  function initProductGroups() {
    document.querySelectorAll('[data-product-groups]').forEach((container) => {
      const linkToPrice = container.dataset.linkPrice === 'true';
      const filterWrap = document.querySelector('[data-product-filters]');
      const searchInput = document.querySelector('[data-product-search]');
      const counterEl = document.querySelector('[data-product-count]');

      let activeFilter = 'all';
      let query = '';

      function render() {
        const q = query.trim().toLowerCase();
        const isFiltered = activeFilter !== 'all' || q.length > 0;
        const filtered = DATA.originalProductGroups.filter((g) => {
          if (activeFilter !== 'all' && g.id !== activeFilter) return false;
          if (!q) return true;
          return g.title.toLowerCase().includes(q) || g.items.some((i) => i.toLowerCase().includes(q));
        });

        container.innerHTML = filtered.length
          ? filtered.map((g) => renderBentoCard(g, linkToPrice, isFiltered)).join('')
          : `<div class="info-card" style="grid-column:1/-1;"><h3>По запросу «${query}» ничего не найдено</h3><p class="info-card__desc">Попробуйте другое название изделия.</p></div>`;

        if (counterEl) {
          const totalItems = filtered.reduce((acc, g) => acc + g.items.length, 0);
          counterEl.textContent = `Блоков: ${filtered.length} · Позиций: ${totalItems}`;
        }

        if (!linkToPrice) bindSubitemCalcButtons(container);
      }

      if (filterWrap) {
        filterWrap.querySelectorAll('.filter-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            activeFilter = chip.dataset.filter;
            filterWrap.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
            render();
          });
        });
      }

      if (searchInput) {
        searchInput.addEventListener('input', () => { query = searchInput.value; render(); });
      }

      render();
    });
  }

  /* ------------------------------------------------------------------------
     Галерея печати и макро-деталей + лайтбокс (ближе к концу)
     ------------------------------------------------------------------------ */
  function initGallery() {
    const root = document.querySelector('[data-gallery]');
    if (!root || !DATA) return;
    const items = DATA.galleryItems;
    let activeIdx = 0;

    root.innerHTML = `
      <div class="gallery-layout">
        <div class="gallery-stage">
          <div class="gallery-stage__frame" data-gallery-open role="button" tabindex="0" aria-label="Открыть фотографию крупно">
            <img data-gallery-img src="${vpUrl(items[0].src)}" alt="${items[0].alt}">
          </div>
          <div class="gallery-stage__bar">
            <div>
              <div class="gallery-stage__title" data-gallery-title>${items[0].title}</div>
              <div class="gallery-stage__spec" data-gallery-spec>${items[0].spec}</div>
            </div>
            <button type="button" class="catalog-card__link" data-gallery-open>
              <span>Увеличить</span>${ARROW_SVG}
            </button>
          </div>
        </div>
        <div class="gallery-thumbs">
          ${items.map((it, idx) => `
            <button type="button" class="gallery-thumb${idx === 0 ? ' is-active' : ''}" data-gallery-idx="${idx}" aria-label="Показать: ${it.title}">
              <img src="${vpUrl(it.src)}" alt="${it.alt}" loading="lazy">
            </button>
          `).join('')}
        </div>
      </div>
    `;

    const imgEl = root.querySelector('[data-gallery-img]');
    const titleEl = root.querySelector('[data-gallery-title]');
    const specEl = root.querySelector('[data-gallery-spec]');
    const thumbs = root.querySelectorAll('[data-gallery-idx]');

    const setActive = (idx) => {
      activeIdx = idx;
      const it = items[idx];
      imgEl.src = vpUrl(it.src);
      imgEl.alt = it.alt;
      titleEl.textContent = it.title;
      specEl.textContent = it.spec;
      thumbs.forEach((t, i) => t.classList.toggle('is-active', i === idx));
    };

    thumbs.forEach((t) => t.addEventListener('click', () => setActive(Number(t.dataset.galleryIdx))));

    root.querySelectorAll('[data-gallery-open]').forEach((el) => {
      const open = () => {
        const it = items[activeIdx];
        openModal({
          title: it.title,
          subtitle: it.spec,
          wide: true,
          html: `<img src="${vpUrl(it.src)}" alt="${it.alt}" style="width:100%;border-radius:6px;border:1px solid var(--rule);">`,
        });
      };
      el.addEventListener('click', open);
      el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } });
    });
  }

  /* ------------------------------------------------------------------------
     Официальные бланк-плашки реальных отзывов
     ------------------------------------------------------------------------ */
  function renderReviewPlaque(rev) {
    const logoHtml = rev.logo
      ? `<div class="review-plaque__logo-box"><img src="${vpUrl(rev.logo)}" alt="Логотип ${rev.company}" loading="lazy"></div>`
      : `<div class="review-plaque__monogram" aria-hidden="true">КР</div>`;
    return `
      <article class="review-plaque">
        <div class="review-plaque__brand">
          ${logoHtml}
          <div class="review-plaque__top">
            <span class="review-plaque__kind">${rev.kind}</span>
            <h3 class="review-plaque__company">${rev.company}</h3>
          </div>
        </div>
        <blockquote class="review-plaque__quote">${rev.excerpt}</blockquote>
        <div class="review-plaque__foot">
          <div class="review-plaque__author">
            ${rev.author}<br>
            <span class="review-plaque__pos">${rev.position}</span>
          </div>
          <button type="button" class="catalog-card__link" data-open-letter="${rev.id}" style="align-self:flex-start;">
            <span>Читать письмо полностью</span>${ARROW_SVG}
          </button>
        </div>
      </article>
    `;
  }

  function initReviews() {
    document.querySelectorAll('[data-reviews-plaques]').forEach((container) => {
      const limit = Number(container.dataset.limit || 0);
      const filterWrap = document.querySelector('[data-reviews-filters]');

      function render(cat) {
        let list = cat === 'all' ? DATA.reviews : DATA.reviews.filter((r) => r.category === cat);
        if (limit > 0) list = list.slice(0, limit);
        container.innerHTML = list.map(renderReviewPlaque).join('');

        container.querySelectorAll('[data-open-letter]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const rev = DATA.reviews.find((x) => x.id === btn.dataset.openLetter);
            if (!rev) return;
            openModal({
              title: rev.company,
              subtitle: `${rev.kind} · ${rev.author}, ${rev.position}`,
              wide: true,
              html: `
                <div class="letter-full-text">
                  ${rev.fullLetter.map((p, i) => i === 0 ? `<p style="font-weight:600;color:var(--ink-burgundy);">${p}</p>` : `<p>${p}</p>`).join('')}
                  <p style="margin-top:12px;padding-top:12px;border-top:1px solid var(--rule);font-size:13px;color:var(--ink-muted);">
                    Подпись: <strong>${rev.author}</strong>, ${rev.position}. Источник: vozrodprint.ru/about/reviews/
                  </p>
                </div>
              `,
            });
          });
        });
      }

      if (filterWrap) {
        filterWrap.querySelectorAll('.filter-chip').forEach((chip) => {
          chip.addEventListener('click', () => {
            filterWrap.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
            render(chip.dataset.filter);
          });
        });
      }

      render('all');
    });
  }

  /* Страница цен */
  function initPricePage() {
    const switchers = document.querySelectorAll('[data-price-mode]');
    if (!switchers.length) return;
    const panels = document.querySelectorAll('[data-price-panel]');

    switchers.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.priceMode;
        switchers.forEach((b) => b.classList.toggle('is-active', b === btn));
        panels.forEach((p) => { p.hidden = p.dataset.pricePanel !== mode; });
      });
    });

    const tbody = document.querySelector('[data-benchmark-body]');
    if (tbody && DATA) {
      tbody.innerHTML = DATA.priceBenchmarks.map((row, idx) => `
        <tr>
          <td><strong>${row.category}</strong></td>
          <td>${row.spec}</td>
          <td class="num">${row.qty}</td>
          <td class="num">${row.range}</td>
          <td class="num"><button type="button" class="btn btn--secondary btn--sm" data-bench-idx="${idx}">В калькулятор</button></td>
        </tr>
      `).join('');

      tbody.querySelectorAll('[data-bench-idx]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const row = DATA.priceBenchmarks[Number(btn.dataset.benchIdx)];
          switchers.forEach((b) => b.classList.toggle('is-active', b.dataset.priceMode === 'calc'));
          panels.forEach((p) => { p.hidden = p.dataset.pricePanel !== 'calc'; });
          const calcRoot = document.querySelector('[data-calculator]');
          if (row && calcRoot && typeof calcRoot.vpApplyPreset === 'function') {
            calcRoot.vpApplyPreset({ ...row.preset, subitemLabel: row.category });
            calcRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }
        });
      });
    }
  }

  /* Блог */
  function initBlog() {
    const grid = document.querySelector('[data-blog-grid]');
    if (!grid || !DATA) return;
    const filters = document.querySelector('[data-blog-filters]');

    function render(cat) {
      const list = cat === 'all' ? DATA.articles : DATA.articles.filter((a) => a.category === cat);
      grid.innerHTML = list.map((a) => `
        <article class="article-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
            <span class="spec-tag">${a.category}</span>
            <span class="mono-micro" style="color:var(--ink-muted);">${a.readTime}</span>
          </div>
          <h3>${a.title}</h3>
          <p class="article-card__excerpt">${a.excerpt}</p>
          <div style="margin-top:auto;padding-top:12px;">
            <button type="button" class="catalog-card__link" data-open-article="${a.id}">
              <span>Читать материал</span>${ARROW_SVG}
            </button>
          </div>
        </article>
      `).join('');

      grid.querySelectorAll('[data-open-article]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const art = DATA.articles.find((x) => x.id === btn.dataset.openArticle);
          if (!art) return;
          openModal({
            title: art.title,
            subtitle: `${art.category} · время чтения ${art.readTime}`,
            wide: true,
            html: `<div class="article-body">${art.body.map((p) => p.startsWith('<h4') ? p : `<p>${p}</p>`).join('')}</div>`,
          });
        });
      });
    }

    if (filters) {
      filters.querySelectorAll('.filter-chip').forEach((chip) => {
        chip.addEventListener('click', () => {
          filters.querySelectorAll('.filter-chip').forEach((c) => c.classList.toggle('is-active', c === chip));
          render(chip.dataset.filter);
        });
      });
    }
    render('all');
  }

  /* Контакты */
  function initContactsMap() {
    const btns = document.querySelectorAll('[data-map-mode]');
    if (!btns.length) return;
    const walkLayer = document.querySelector('[data-layer="walk"]');
    const driveLayer = document.querySelector('[data-layer="drive"]');
    const caption = document.querySelector('[data-map-caption]');

    btns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.dataset.mapMode;
        btns.forEach((b) => b.classList.toggle('is-active', b === btn));
        if (walkLayer) walkLayer.style.display = mode === 'walk' ? 'block' : 'none';
        if (driveLayer) driveLayer.style.display = mode === 'drive' ? 'block' : 'none';
        if (caption) {
          caption.textContent = mode === 'walk'
            ? 'Пеший маршрут от метро «Нагатинская» вдоль Варшавского шоссе до дома 37А.'
            : 'Подъезд и зона погрузки со стороны Варшавского шоссе, 37А. Пропуск уточняйте по тел. +7 (495) 781-38-55.';
        }
      });
    });

    document.querySelector('[data-download-req]')?.addEventListener('click', () => {
      const text = [
        'Типография полного цикла «Возрождение» (vozrodprint.ru)',
        'Адрес: Москва, Варшавское шоссе, 37А',
        'Приём заказов: пн–вс',
        'Администрация и заказы: +7 (495) 781-38-55',
        'Бухгалтерия: +7 (495) 781-38-20',
        'Электронная почта: info@vozrodprint.ru',
      ].join('\n');
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'vozrodprint-contacts.txt';
      a.click();
      URL.revokeObjectURL(url);
      showToast('Карточка контактов скачана');
    });
  }

  function initGlobalBindings() {
    document.querySelectorAll('[data-copy]').forEach((btn) => {
      const orig = btn.innerHTML;
      btn.addEventListener('click', () => {
        copyText(btn.dataset.copy, `Скопировано: ${btn.dataset.copy}`);
        btn.classList.add('is-copied');
        btn.innerHTML = CHECK_SVG;
        setTimeout(() => { btn.classList.remove('is-copied'); btn.innerHTML = orig; }, 1600);
      });
    });

    document.querySelectorAll('[data-open-upload]').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        openRequestModal({ title: 'Загрузить макет на проверку' });
      });
    });

    document.querySelectorAll('[data-brief-form]').forEach(bindBriefForm);
  }

  /* ------------------------------------------------------------------------
     Карусель на первом экране (.hero-carousel) с текстом поверх фото
     ------------------------------------------------------------------------ */
  function initHeroCarousel() {
    const root = document.querySelector('[data-hero-carousel]');
    if (!root || !DATA || !DATA.heroSlides) return;
    const slides = DATA.heroSlides;
    let idx = 0;
    let timer = null;
    const INTERVAL_MS = 3500;

    root.innerHTML = `
      <div class="hero-carousel__frame" tabindex="0" aria-label="Карусель работ типографии">
        ${slides.map((s, i) => `
          <img class="hero-carousel__slide${i === 0 ? ' is-active' : ''}" src="${vpUrl(s.src)}" alt="${s.alt}" data-slide="${i}">
        `).join('')}
        <div class="hero-carousel__scrim" aria-hidden="true"></div>
        <div class="hero-carousel__overlay">
          <div class="hero-carousel__copy">
            <h1 class="hero-carousel__headline">Качество и сроки — гарантируем</h1>
            <p class="hero-carousel__lead">Офсетная и цифровая печать от препресса до переплёта, тиснения, вырубки и доставки по России. От массовых тиражей до штучных альбомов.</p>
          </div>

          <div class="hero-carousel__footer">
            <div class="hero-carousel__footer-row">
              <div class="hero-carousel__caption">
                <span class="hero-carousel__title" data-hc-title>${slides[0].title}</span>
                <span class="hero-carousel__spec" data-hc-spec>${slides[0].spec}</span>
              </div>
              <div class="hero-carousel__controls">
                <span class="hero-carousel__counter" data-hc-counter>01 / 0${slides.length}</span>
                <button type="button" class="hero-carousel__btn" data-hc-prev aria-label="Предыдущий кадр">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m15 18-6-6 6-6"/></svg>
                </button>
                <button type="button" class="hero-carousel__btn" data-hc-next aria-label="Следующий кадр">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="m9 18 6-6-6-6"/></svg>
                </button>
              </div>
            </div>
            <div class="hero-carousel__dots" role="tablist" aria-label="Слайды">
              ${slides.map((s, i) => `<button type="button" class="hero-carousel__dot${i === 0 ? ' is-active' : ''}" data-hc-dot="${i}" role="tab" aria-selected="${i === 0}" aria-label="Кадр ${i + 1}: ${s.title}"></button>`).join('')}
            </div>
          </div>
        </div>
      </div>
    `;

    const imgEls = root.querySelectorAll('.hero-carousel__slide');
    const dotEls = root.querySelectorAll('[data-hc-dot]');
    const counterEl = root.querySelector('[data-hc-counter]');
    const titleEl = root.querySelector('[data-hc-title]');
    const specEl = root.querySelector('[data-hc-spec]');
    const frameEl = root.querySelector('.hero-carousel__frame');
    const controlsEl = root.querySelector('.hero-carousel__controls');
    const dotsWrap = root.querySelector('.hero-carousel__dots');

    function show(nextIdx) {
      idx = (nextIdx + slides.length) % slides.length;
      imgEls.forEach((el, i) => el.classList.toggle('is-active', i === idx));
      dotEls.forEach((el, i) => {
        el.classList.remove('is-active');
        el.setAttribute('aria-selected', String(i === idx));
      });
      // Перезапускаем анимацию заполнения полосы активного слайда
      const activeDot = dotEls[idx];
      if (activeDot) {
        void activeDot.offsetWidth;
        activeDot.classList.add('is-active');
      }
      counterEl.textContent = `0${idx + 1} / 0${slides.length}`;
      titleEl.textContent = slides[idx].title;
      specEl.textContent = slides[idx].spec;
    }

    function startAuto() {
      stopAuto();
      timer = setInterval(() => show(idx + 1), INTERVAL_MS);
    }

    function stopAuto() {
      if (timer) { clearInterval(timer); timer = null; }
    }

    root.querySelector('[data-hc-prev]').addEventListener('click', () => { show(idx - 1); startAuto(); });
    root.querySelector('[data-hc-next]').addEventListener('click', () => { show(idx + 1); startAuto(); });
    dotEls.forEach((dot) => dot.addEventListener('click', () => { show(Number(dot.dataset.hcDot)); startAuto(); }));

    [controlsEl, dotsWrap].forEach((el) => {
      if (!el) return;
      el.addEventListener('mouseenter', stopAuto);
      el.addEventListener('mouseleave', startAuto);
    });
    frameEl.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') { show(idx - 1); startAuto(); }
      if (e.key === 'ArrowRight') { show(idx + 1); startAuto(); }
    });

    show(0);
    startAuto();
  }

  /* ------------------------------------------------------------------------
     Глобальный поиск по сайту (продукция, услуги, статьи)
     ------------------------------------------------------------------------ */
  function buildSearchIndex() {
    const index = [];
    if (!DATA) return index;

    DATA.originalProductGroups.forEach((g) => {
      index.push({
        title: g.title,
        meta: `Раздел · ${g.items.length} поз.`,
        href: vpUrl(`/products/#${g.id}`),
        calcProduct: g.calcProduct,
        calcItem: g.title,
        type: 'group',
      });
      g.items.forEach((item) => {
        index.push({
          title: item,
          meta: `Продукция · ${g.title}`,
          href: vpUrl(`/price/?product=${encodeURIComponent(g.calcProduct)}&item=${encodeURIComponent(item)}`),
          calcProduct: g.calcProduct,
          calcItem: item,
          type: 'item',
        });
      });
    });

    [
      { title: 'О компании', meta: 'Раздел · с 2006 года', href: vpUrl('/about/') },
      { title: 'Допечатная подготовка и цветопроба', meta: 'Услуга', href: vpUrl('/services/#prepress') },
      { title: 'Постпечатная отделка и тиснение', meta: 'Услуга', href: vpUrl('/services/#postpress') },
      { title: 'Доставка и адресная рассылка по РФ', meta: 'Услуга', href: vpUrl('/services/#delivery') },
      { title: 'Печать рекламы', meta: 'Услуга', href: vpUrl('/services/pechat-reklamy/') },
      { title: 'Цены и калькулятор тиража', meta: 'Раздел', href: vpUrl('/price/') },
      { title: 'Отзывы и благодарственные письма', meta: 'Раздел · 8 писем', href: vpUrl('/about/reviews/') },
      { title: 'Контакты и схема проезда', meta: 'Варшавское шоссе, 37А', href: vpUrl('/about/contacts/') },
      { title: 'Фотогалерея работ', meta: 'Раздел · О компании', href: vpUrl('/about/#gallery') },
    ].forEach((s) => index.push({ ...s, type: 'page' }));

    DATA.articles.forEach((a) => {
      index.push({ title: a.title, meta: `Блог · ${a.category}`, href: vpUrl('/blog/'), type: 'article' });
    });

    return index;
  }

  function initSiteSearch() {
    const triggers = document.querySelectorAll('[data-open-search]');
    if (!triggers.length) return;
    const index = buildSearchIndex();
    const quickTerms = ['Каталоги', 'Календар', 'Коробки', 'Листовки', 'Воблеры', 'Пакет', 'Цветопроба'];

    function openSearchModal() {
      const ov = openModal({
        title: 'Поиск по сайту',
        subtitle: 'Найдём нужный вид продукции, услугу или статью о полиграфии',
        html: `
          <div class="search-panel__input-wrap">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
            <input type="search" class="search-panel__input" data-search-input placeholder="Например: квартальные календари, футляр, 7БЦ..." aria-label="Поиск по сайту">
          </div>
          <div class="search-panel__quick">
            ${quickTerms.map((t) => `<button type="button" class="prod-subitem-chip" data-quick-term="${t}">${t}</button>`).join('')}
          </div>
          <div class="search-results" data-search-results></div>
        `,
      });

      const input = ov.querySelector('[data-search-input]');
      const resultsEl = ov.querySelector('[data-search-results]');

      function renderResults(q) {
        const term = q.trim().toLowerCase();
        const matches = term
          ? index.filter((item) => item.title.toLowerCase().includes(term) || item.meta.toLowerCase().includes(term)).slice(0, 14)
          : index.filter((item) => item.type === 'group' || item.type === 'page').slice(0, 10);

        if (!matches.length) {
          resultsEl.innerHTML = `<div class="search-empty">По запросу «${q}» ничего не нашлось. Попробуйте другое слово.</div>`;
          return;
        }

        resultsEl.innerHTML = matches.map((m, i) => `
          <a href="${m.href}" class="search-result-row" data-sr-idx="${i}">
            <span class="search-result-row__title">${m.title}</span>
            <span class="search-result-row__meta">${m.meta}</span>
          </a>
        `).join('');

        resultsEl.querySelectorAll('[data-sr-idx]').forEach((link) => {
          const item = matches[Number(link.dataset.srIdx)];
          link.addEventListener('click', (e) => {
            const calcRoot = document.querySelector('[data-calculator]');
            if ((item.type === 'item' || item.type === 'group') && calcRoot && typeof calcRoot.vpApplyPreset === 'function') {
              e.preventDefault();
              closeModal();
              calcRoot.vpApplyPreset({ product: item.calcProduct, subitemLabel: item.calcItem });
              calcRoot.scrollIntoView({ behavior: 'smooth', block: 'start' });
              showToast(`Выбрано в калькуляторе: ${item.calcItem}`);
            } else {
              closeModal();
            }
          });
        });
      }

      ov.querySelectorAll('[data-quick-term]').forEach((btn) => {
        btn.addEventListener('click', () => {
          input.value = btn.dataset.quickTerm;
          renderResults(input.value);
          input.focus();
        });
      });

      input.addEventListener('input', () => renderResults(input.value));
      renderResults('');
      setTimeout(() => input.focus(), 40);
    }

    triggers.forEach((btn) => btn.addEventListener('click', (e) => {
      e.preventDefault();
      openSearchModal();
    }));

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        openSearchModal();
      }
    });
  }

  document.addEventListener('DOMContentLoaded', () => {
    initHeader();
    initHeroCarousel();
    initSiteSearch();
    initAboutTabs();
    initAdvantages();
    initProductGroups();
    initGallery();
    initReviews();
    initPricePage();
    initBlog();
    initContactsMap();
    initGlobalBindings();
    initMotion();
  });
})();
