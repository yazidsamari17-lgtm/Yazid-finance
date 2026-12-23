(() => {
  'use strict';

  const grid = document.getElementById('galerieGrille');
  const empty = document.getElementById('galerieVide');
  const filters = document.getElementById('galerieFiltres');
  const status = document.getElementById('galerieStatut');
  const box = document.getElementById('lightbox');
  if (!grid) return;

  const BASE = 'Assets/Galerie/';
  const NOM_VALIDE = /^[a-z0-9][a-z0-9_-]*\.(?:webp|jpe?g)$/i;
  const CATEGORIES = ['Portraits professionnels', 'Style et élégance', 'Événements et cérémonies'];
  const emptyTitle = document.getElementById('galerieVideTitre');
  const emptyText = document.getElementById('galerieVideTexte');
  const lbClose = document.getElementById('lbClose');
  const lbPrev = document.getElementById('lbPrev');
  const lbNext = document.getElementById('lbNext');
  let photos = [];
  let index = 0;
  let activeFilter = 'Toutes';
  let lastTrigger = null;
  let failedCount = 0;

  const lbImg = document.getElementById('lbImg');
  const lbCap = document.getElementById('lbCap');

  const url = (p) => BASE + encodeURIComponent(p.fichier);
  const alt = (p) => p.alt;
  const loadedPhotos = () => photos.filter((photo) => photo.loaded);

  function show(i) {
    const disponibles = loadedPhotos();
    if (!disponibles.length || !lbImg) return;
    index = (i + disponibles.length) % disponibles.length;
    const p = disponibles[index];
    lbImg.src = url(p);
    lbImg.alt = alt(p);
    lbCap.textContent = [p.titre, p.legende].filter(Boolean).join(' — ');
  }

  function open(photo, trigger) {
    const disponibles = loadedPhotos();
    const position = disponibles.indexOf(photo);
    if (position < 0) return;
    lastTrigger = trigger;
    show(position);
    if (box && typeof box.showModal === 'function' && !box.open) box.showModal();
  }

  function updateEmptyState() {
    const matches = photos.filter((photo) => activeFilter === 'Toutes' || photo.categorie === activeFilter);
    const visible = matches.some((photo) => photo.loaded);
    const pending = matches.some((photo) => !photo.loaded && !photo.failed);
    if (empty) empty.hidden = visible;
    if (grid) {
      grid.hidden = !visible && !pending;
      grid.classList.toggle('is-loading', !visible && pending);
    }
    if (emptyTitle && !visible) {
      emptyTitle.textContent = pending
        ? 'Chargement des photographies…'
        : 'Aucune photographie disponible pour le moment.';
    }
    if (emptyText && !visible) {
      emptyText.textContent = pending
        ? 'Les photographies de cette catégorie sont en cours de chargement.'
        : 'Les images seront affichées ici dès qu’elles auront été ajoutées dans Assets/Galerie/.';
    }
    if (status) {
      status.hidden = failedCount === 0 || loadedPhotos().length === 0;
      status.textContent = failedCount
        ? 'Certaines photographies prévues ne sont pas encore disponibles.'
        : '';
    }
  }

  function applyFilter(category) {
    activeFilter = category;
    photos.forEach((photo) => {
      photo.figure.hidden = category !== 'Toutes' && photo.categorie !== category;
    });
    filters?.querySelectorAll('button').forEach((button) => {
      const selected = button.dataset.category === category;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    updateEmptyState();
  }

  function renderFilters() {
    if (!filters) return;
    const categories = ['Toutes', ...CATEGORIES.filter((category) => photos.some((photo) => photo.loaded && photo.categorie === category))];
    if (activeFilter !== 'Toutes' && !categories.includes(activeFilter)) activeFilter = 'Toutes';
    filters.replaceChildren();
    categories.forEach((category) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'gallery-filter-button';
      button.dataset.category = category;
      button.textContent = category;
      button.setAttribute('aria-pressed', String(category === activeFilter));
      button.addEventListener('click', () => applyFilter(category));
      filters.appendChild(button);
    });
    filters.hidden = categories.length < 2;
  }

  function render() {
    photos.filter((photo) => !photo.failed).forEach((photo) => {
      const fig = document.createElement('figure');
      fig.className = 'gallery-item';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.setAttribute('aria-label', 'Agrandir : ' + alt(photo));
      btn.disabled = true;
      const img = document.createElement('img');
      img.alt = alt(photo);
      img.loading = 'lazy';
      img.decoding = 'async';
      img.addEventListener('load', () => {
        photo.loaded = true;
        fig.classList.add('is-loaded');
        btn.disabled = false;
        renderFilters();
        applyFilter(activeFilter);
      }, { once: true });
      img.addEventListener('error', () => {
        photo.failed = true;
        failedCount += 1;
        fig.remove();
        renderFilters();
        applyFilter(activeFilter);
      }, { once: true });
      btn.appendChild(img);
      btn.addEventListener('click', () => open(photo, btn));
      fig.appendChild(btn);
      const cap = document.createElement('figcaption');
      const title = document.createElement('b');
      title.textContent = photo.titre;
      const caption = document.createElement('span');
      caption.textContent = photo.legende;
      const meta = document.createElement('small');
      meta.textContent = photo.categorie.toUpperCase();
      cap.append(title, caption, meta);
      fig.appendChild(cap);
      photo.figure = fig;
      grid.appendChild(fig);
      img.src = url(photo);
    });
    grid.hidden = false;
    grid.classList.add('is-loading');
    updateEmptyState();
  }

  if (box) {
    lbClose?.addEventListener('click', () => box.close());
    lbPrev?.addEventListener('click', () => show(index - 1));
    lbNext?.addEventListener('click', () => show(index + 1));
    box.addEventListener('click', (e) => { if (e.target === box) box.close(); });
    box.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowLeft') show(index - 1);
      if (e.key === 'ArrowRight') show(index + 1);
    });
    box.addEventListener('close', () => {
      if (lastTrigger?.isConnected) lastTrigger.focus();
    });
    let touchStart = null;
    box.addEventListener('touchstart', (event) => {
      const touch = event.changedTouches[0];
      touchStart = touch ? { x: touch.clientX, y: touch.clientY } : null;
    }, { passive: true });
    box.addEventListener('touchend', (event) => {
      const touch = event.changedTouches[0];
      if (!touchStart || !touch) return;
      const distanceX = touch.clientX - touchStart.x;
      const distanceY = touch.clientY - touchStart.y;
      touchStart = null;
      if (Math.abs(distanceX) > 45 && Math.abs(distanceX) > Math.abs(distanceY)) {
        show(index + (distanceX < 0 ? 1 : -1));
      }
    }, { passive: true });
  }

  fetch(BASE + 'galerie.json', { cache: 'no-cache' })
    .then((r) => { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
    .then((data) => {
      const liste = data && Array.isArray(data.photos) ? data.photos : [];
      photos = liste.filter((photo) =>
        photo
        && typeof photo.fichier === 'string'
        && NOM_VALIDE.test(photo.fichier)
        && typeof photo.titre === 'string'
        && typeof photo.legende === 'string'
        && CATEGORIES.includes(photo.categorie)
        && typeof photo.alt === 'string'
        && photo.alt.trim().length > 0
      );
      if (photos.length) {
        render();
      } else {
        if (emptyTitle) emptyTitle.textContent = 'La galerie sera bientôt enrichie.';
        if (emptyText) emptyText.textContent = 'Aucune photographie n’est encore renseignée dans le catalogue.';
      }
    })
    .catch(() => {
      if (emptyTitle) emptyTitle.textContent = 'La galerie est momentanément indisponible.';
      if (emptyText) emptyText.textContent = 'Le catalogue des photographies n’a pas pu être chargé.';
    });
})();
