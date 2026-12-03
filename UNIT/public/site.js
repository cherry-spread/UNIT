const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

function setBackgroundInert(inert) {
  document.querySelectorAll('main, footer').forEach(element => { element.inert = inert; });
}

function closeMenu() {
  setBackgroundInert(false);
  navigation.inert = matchMedia('(max-width: 767px)').matches;
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', '메뉴 열기');
}

menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
  setBackgroundInert(!expanded);
  navigation.inert = expanded;
  menuButton.setAttribute('aria-label', expanded ? '메뉴 열기' : '메뉴 닫기');
});

matchMedia('(max-width: 767px)').addEventListener('change', closeMenu);

navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
});

// A closed off-canvas menu must stay out of the keyboard tab order.
closeMenu();
document.addEventListener('keydown', event => {
  if (event.key !== 'Tab' || menuButton.getAttribute('aria-expanded') !== 'true') return;
  const links = [menuButton, ...navigation.querySelectorAll('a')];
  const first = links[0], last = links.at(-1);
  if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
  else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
});
const header = document.querySelector('.header');
let scrollScheduled = false;
addEventListener('scroll', () => {
  if (scrollScheduled) return;
  scrollScheduled = true;
  requestAnimationFrame(() => {
    header.classList.toggle('is-compact', scrollY > 140);
    scrollScheduled = false;
  });
}, { passive:true });
navigation.querySelectorAll(':scope > a:not([class])').forEach(link => {
  const label = document.createElement('span');
  label.className = 'nav-label';
  label.textContent = link.textContent;
  const copy = document.createElement('span');
  copy.setAttribute('aria-hidden', 'true');
  copy.textContent = link.textContent;
  copy.style.cssText = 'position:absolute;left:calc(100% + 15px);top:0;white-space:nowrap';
  label.style.position = 'relative';
  label.append(copy);
  link.replaceChildren(label);
});

document.querySelectorAll('dialog').forEach(dialog => {
  let opener;
  document.querySelectorAll('[data-dialog="' + dialog.id + '"]').forEach(trigger => {
    trigger.addEventListener('click', event => {
      event.preventDefault();
      closeMenu();
      opener = trigger;
      if (trigger.dataset.inquiryProject) dialog.querySelector('[name=project]').value = trigger.dataset.inquiryProject;
      dialog.showModal();
    });
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => opener?.focus({ preventScroll: true }));
});

const form = document.querySelector('#inquiry-form');
const status = document.querySelector('#inquiry-status');
const submit = form.querySelector('button[type="submit"]');
let submissionId;

form.addEventListener('input', () => {
  submissionId = undefined;
  status.textContent = '';
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  if (submit.disabled) return;
  const { project, email, brief, website } = Object.fromEntries(new FormData(form));
  if (!brief.trim()) {
    status.textContent = '만들고 싶은 것을 입력해 주세요.';
    form.elements.brief.focus();
    return;
  }

  submit.disabled = true;
  status.textContent = '문의 내용을 접수하는 중입니다.';
  submissionId ??= crypto.randomUUID();
  try {
    const response = await fetch('/api/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: submissionId, project, email, brief, website }),
    });
    const result = await response.json();
    if (!response.ok || !result.received) {
      status.textContent = result.error || '접수에 실패했습니다. 다시 시도해 주세요.';
      return;
    }
    form.reset();
    submissionId = undefined;
    status.textContent = '문의가 접수되었습니다.';
  } catch {
    status.textContent = '접수 상태를 확인할 수 없습니다. 다시 시도해 주세요.';
  } finally {
    submit.disabled = false;
  }
});


const slides = [...document.querySelectorAll('.slide')];
if (slides.length) {
  const desktop = matchMedia('(min-width:768px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const showcase = document.querySelector('.showcase');
  const pauseButton = document.querySelector('.pause-slides');
  let current = 0;
  let timer;
  let paused = reducedMotion.matches;
  let touchStart;

  function syncSlides() {
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-active', index === current);
      // The reference shows all project tiles in the mobile vertical feed.
      slide.inert = desktop.matches && index !== current;
    });
    document.querySelector('#current-slide').textContent = String(current + 1).padStart(2, '0');
  }
  function schedule() {
    clearTimeout(timer);
    if (paused || !desktop.matches || document.hidden || reducedMotion.matches ||
        showcase.matches(':focus-within') || document.querySelector('dialog[open]') ||
        menuButton.getAttribute('aria-expanded') === 'true') return;
    timer = setTimeout(() => showSlide(current + 1), 10000);
  }
  function showSlide(index) {
    const focusWasInSlide = slides[current].contains(document.activeElement);
    current = (index + slides.length) % slides.length;
    syncSlides();
    if (focusWasInSlide) slides[current].querySelector('a').focus({ preventScroll:true });
    schedule();
  }
  function updatePlayback() {
    pauseButton.setAttribute('aria-pressed', String(paused));
    pauseButton.setAttribute('aria-label', paused ? '자동 전환 재생' : '자동 전환 일시정지');
    pauseButton.textContent = paused ? '▷' : 'Ⅱ';
    schedule();
  }
  document.querySelector('.prev-slide').addEventListener('click', () => showSlide(current - 1));
  document.querySelector('.next-slide').addEventListener('click', () => showSlide(current + 1));
  pauseButton.addEventListener('click', () => { paused = !paused; updatePlayback(); });
  desktop.addEventListener('change', () => { syncSlides(); schedule(); });
  reducedMotion.addEventListener('change', () => { paused = reducedMotion.matches; updatePlayback(); });
  document.addEventListener('visibilitychange', schedule);
  showcase.addEventListener('focusin', () => clearTimeout(timer));
  showcase.addEventListener('focusout', () => requestAnimationFrame(schedule));
  document.querySelectorAll('dialog').forEach(dialog => {
    new MutationObserver(schedule).observe(dialog, { attributes:true, attributeFilter:['open'] });
  });
  showcase.addEventListener('keydown', event => {
    if (!desktop.matches || document.querySelector('dialog[open]')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  // Touch laptops can swipe; phones retain native vertical scrolling.
  showcase.addEventListener('touchstart', event => {
    touchStart = desktop.matches && event.touches.length === 1
      ? { x:event.touches[0].clientX, y:event.touches[0].clientY } : undefined;
  }, { passive:true });
  showcase.addEventListener('touchend', event => {
    if (!touchStart) return;
    const dx = event.changedTouches[0].clientX - touchStart.x;
    const dy = event.changedTouches[0].clientY - touchStart.y;
    touchStart = undefined;
    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy)) showSlide(current + (dx < 0 ? 1 : -1));
  }, { passive:true });
  syncSlides();
  updatePlayback();
}

if (matchMedia('(hover:hover) and (pointer:fine)').matches && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const ring = document.createElement('span');
  ring.className = 'pointer-ring';
  ring.setAttribute('aria-hidden', 'true');
  document.body.append(ring);
  let pointerFrame;
  document.addEventListener('pointermove', event => {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = requestAnimationFrame(() => {
      ring.style.transform = `translate(${event.clientX}px,${event.clientY}px)`;
      ring.style.opacity = '1';
      ring.classList.toggle('is-over', !!event.target.closest('a,button'));
    });
  }, { passive:true });
  document.addEventListener('pointerout', event => { if (!event.relatedTarget) ring.style.opacity = '0'; });
}
