/* script.js — atualizado com:
   - menu mobile
   - theme switch (auto detect + toggle + localStorage)
   - smooth scroll
   - modal for images and YouTube (autoplay)
   - photo carousel (autoplay + controls + dots)
   - form demo (copy to clipboard)
*/

/* ---------- THEME HANDLING (auto + toggle) ---------- */
(function(){
  const htmlEl = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');

  function getPreferredTheme(){
    const stored = localStorage.getItem('gb_theme');
    if(stored) return stored;
    // respect system preference
    const prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    return prefersDark ? 'dark' : 'light';
  }

  function applyTheme(name){
    if(name === 'dark') {
      htmlEl.setAttribute('data-theme', 'dark');
      if(themeToggle) themeToggle.setAttribute('aria-pressed','true');
    } else {
      htmlEl.removeAttribute('data-theme');
      if(themeToggle) themeToggle.setAttribute('aria-pressed','false');
    }
  }

  // init
  const initial = getPreferredTheme();
  applyTheme(initial);

  // toggle handler
  if(themeToggle){
    themeToggle.addEventListener('click', () => {
      const current = htmlEl.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      localStorage.setItem('gb_theme', next);
    });
  }
})();

/* ---------- MENU MOBILE ---------- */
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');
if (menuToggle && mobileMenu) {
  menuToggle.addEventListener('click', () => {
    const open = !mobileMenu.hasAttribute('hidden');
    if (open) {
      mobileMenu.setAttribute('hidden', '');
      menuToggle.setAttribute('aria-expanded', 'false');
    } else {
      mobileMenu.removeAttribute('hidden');
      menuToggle.setAttribute('aria-expanded', 'true');
    }
  });
}

/* ---------- YEAR FOOTER ---------- */
const yearEl = document.getElementById('year');
if (yearEl) yearEl.textContent = new Date().getFullYear();

/* ---------- SMOOTH SCROLL ---------- */
document.querySelectorAll('a[href^="#"]').forEach(link => {
  link.addEventListener('click', (ev) => {
    const href = link.getAttribute('href');
    if (href.length > 1) {
      ev.preventDefault();
      const target = document.querySelector(href);
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (mobileMenu && !mobileMenu.hasAttribute('hidden')) {
        mobileMenu.setAttribute('hidden', '');
        menuToggle.setAttribute('aria-expanded', 'false');
      }
    }
  });
});

/* ---------- MODAL / LIGHTBOX ---------- */
const modal = document.getElementById('mediaModal');
const mediaWrapper = document.getElementById('mediaWrapper');
const modalClose = document.getElementById('modalClose');

function showModal(){ if(!modal) return; modal.removeAttribute('aria-hidden'); modal.style.display='flex'; }
function closeModal(){
  if(!modal || !mediaWrapper) return;
  // stop iframe video
  const iframe = mediaWrapper.querySelector('iframe');
  if(iframe) try{ iframe.src = ''; }catch(e){}
  mediaWrapper.innerHTML = '';
  modal.setAttribute('aria-hidden','true');
  modal.style.display='none';
}

/* open image */
function openImage(src, alt=''){
  if(!mediaWrapper) return;
  mediaWrapper.innerHTML = '';
  const img = document.createElement('img');
  img.src = src; img.alt = alt;
  mediaWrapper.appendChild(img);
  showModal();
}

/* open YouTube by ID (autoplay) */
function openYouTubeById(id, isVertical = true){
  if(!mediaWrapper) return;
  mediaWrapper.innerHTML = '';
  const wrapper = document.createElement('div');
  wrapper.style.position='relative';
  wrapper.style.paddingTop = isVertical ? '177%' : '56.25%';
  wrapper.style.height='0';
  const iframe = document.createElement('iframe');
  iframe.src = `https://www.youtube.com/embed/${id}?rel=0&autoplay=1&playsinline=1`;
  iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
  iframe.allowFullscreen = true;
  iframe.style.position='absolute';
  iframe.style.top='0'; iframe.style.left='0'; iframe.style.width='100%'; iframe.style.height='100%';
  wrapper.appendChild(iframe);
  mediaWrapper.appendChild(wrapper);
  showModal();
}

/* bind image buttons */
document.querySelectorAll('[data-media-type="img"]').forEach(btn => {
  btn.addEventListener('click', () => {
    const src = btn.getAttribute('data-src');
    if(src) openImage(src);
  });
});

/* bind video thumbnail cards (data-yt-id) */
document.querySelectorAll('.video-card[data-yt-id]').forEach(card => {
  card.addEventListener('click', () => {
    const id = card.getAttribute('data-yt-id');
    const isVertical = card.getAttribute('data-vertical') === 'true';
    if(id) openYouTubeById(id, isVertical);
  });
});

/* modal close handlers */
if(modal) {
  modal.addEventListener('click', (ev) => {
    if(ev.target && (ev.target.matches('[data-close]') || ev.target.classList.contains('media-modal-backdrop'))) closeModal();
  });
}
if(modalClose) modalClose.addEventListener('click', closeModal);
document.addEventListener('keydown', (e) => { if(e.key === 'Escape') closeModal(); });

/* ---------- Pause local videos when another plays ---------- */
document.addEventListener('play', function(e){
  const videos = document.querySelectorAll('video');
  videos.forEach(v => { if(v !== e.target) v.pause(); });
}, true);

/* ---------- FORM DEMO (copy to clipboard) ---------- */
function handleContact(e){
  e.preventDefault();
  const name = document.getElementById('name') ? document.getElementById('name').value.trim() : '';
  const phone = document.getElementById('phone') ? document.getElementById('phone').value.trim() : '';
  const message = document.getElementById('message') ? document.getElementById('message').value.trim() : '';
  const text = `Nome: ${name}\nTelefone: ${phone}\n\nMensagem:\n${message}`;
  if(navigator.clipboard && navigator.clipboard.writeText){
    navigator.clipboard.writeText(text).then(()=> alert('Mensagem copiada para a área de transferência. Cole em um e-mail ou WhatsApp para agendar.'));
  } else {
    alert('Não foi possível copiar automaticamente. Copie manualmente:\n\n' + text);
  }
  const form = e.target; if(form && form.reset) form.reset();
}

/* ---------- CARROSSEL (autoplay + controls + dots) ---------- */
(function(){
  const track = document.querySelector('.carousel-track');
  const slides = Array.from(track ? track.children : []);
  const prevBtn = document.querySelector('.carousel-btn.prev');
  const nextBtn = document.querySelector('.carousel-btn.next');
  const dotsNav = document.getElementById('carouselDots');
  let currentIndex = 0;
  let autoplayTimer = null;
  const interval = Number(getComputedStyle(document.documentElement).getPropertyValue('--carousel-autoplay-interval')) || 3500;

  if(!track || slides.length === 0) return;

  // create dots
  slides.forEach((_, i) => {
    const dot = document.createElement('button');
    dot.className = 'carousel-dot';
    dot.setAttribute('aria-label', `Ir para slide ${i+1}`);
    dot.addEventListener('click', () => { goToSlide(i); resetAutoplay(); });
    dotsNav.appendChild(dot);
  });
  const dots = Array.from(dotsNav.children);

  function update(){
    const slideWidth = track.clientWidth;
    track.style.transform = `translateX(-${currentIndex * slideWidth}px)`;
    dots.forEach(d => d.classList.remove('active'));
    if(dots[currentIndex]) dots[currentIndex].classList.add('active');
  }

  // responsive: recompute on resize
  window.addEventListener('resize', () => { update(); });

  function goToSlide(index){
    currentIndex = Math.max(0, Math.min(index, slides.length - 1));
    update();
  }
  function next(){ goToSlide((currentIndex + 1) % slides.length); }
  function prev(){ goToSlide((currentIndex - 1 + slides.length) % slides.length); }

  // attach buttons
  if(nextBtn) nextBtn.addEventListener('click', () => { next(); resetAutoplay(); });
  if(prevBtn) prevBtn.addEventListener('click', () => { prev(); resetAutoplay(); });

  // autoplay
  function startAutoplay(){
    stopAutoplay();
    autoplayTimer = setInterval(() => { next(); }, interval);
  }
  function stopAutoplay(){ if(autoplayTimer) { clearInterval(autoplayTimer); autoplayTimer = null; } }
  function resetAutoplay(){ stopAutoplay(); startAutoplay(); }

  // initialize
  update();
  startAutoplay();

  // pause on hover
  const carouselEl = document.getElementById('photoCarousel');
  if(carouselEl){
    carouselEl.addEventListener('mouseenter', stopAutoplay);
    carouselEl.addEventListener('mouseleave', startAutoplay);
  }
})();

/* ---------- console ---------- */
console.log('Garcia Beautiful — script carregado (com carrossel, modal, tema e WhatsApp).');

