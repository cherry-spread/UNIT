const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('#navigation');

function setBackgroundInert(inert) {
  document.querySelectorAll('main, footer').forEach(element => { element.inert = inert; });
}

function closeMenu() {
  setBackgroundInert(false);
  menuButton.setAttribute('aria-expanded', 'false');
  menuButton.setAttribute('aria-label', '메뉴 열기');
}

menuButton.addEventListener('click', () => {
  const expanded = menuButton.getAttribute('aria-expanded') === 'true';
  menuButton.setAttribute('aria-expanded', String(!expanded));
  setBackgroundInert(!expanded);
  menuButton.setAttribute('aria-label', expanded ? '메뉴 열기' : '메뉴 닫기');
});

matchMedia('(max-width: 700px)').addEventListener('change', closeMenu);

navigation.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && menuButton.getAttribute('aria-expanded') === 'true') {
    closeMenu();
    menuButton.focus();
  }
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
  let current = 0;
  let lastWheel = 0;
  let touchStart;

  function showSlide(index) {
    const previous = slides[current];
    current = (index + slides.length) % slides.length;
    // Focus remains on the controls unless a project link had focus.
    const focusWasInSlide = previous.contains(document.activeElement);
    slides.forEach((slide, slideIndex) => {
      const active = slideIndex === current;
      slide.classList.toggle('is-active', active);
      slide.inert = !active;
    });
    document.querySelector('#current-slide').textContent = String(current + 1).padStart(2, '0');
    if (focusWasInSlide) slides[current].querySelector('a').focus({ preventScroll: true });
  }

  document.querySelector('.prev-slide').addEventListener('click', () => showSlide(current - 1));
  document.querySelector('.next-slide').addEventListener('click', () => showSlide(current + 1));
  const showcase = document.querySelector('.showcase');
  showcase.addEventListener('keydown', event => {
    if (document.querySelector('dialog[open]')) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      showSlide(current + (event.key === 'ArrowRight' ? 1 : -1));
    }
  });
  showcase.addEventListener('wheel', event => {
    if (document.querySelector('dialog[open]') || Math.abs(event.deltaY) < 30 || Date.now() - lastWheel < 1000) return;
    lastWheel = Date.now();
    showSlide(current + (event.deltaY > 0 ? 1 : -1));
  }, { passive: true });
  showcase.addEventListener('touchstart', event => {
    touchStart = event.touches.length === 1 ? event.touches[0].clientX : undefined;
  }, { passive: true });
  showcase.addEventListener('touchend', event => {
    if (touchStart === undefined) return;
    const distance = event.changedTouches[0].clientX - touchStart;
    touchStart = undefined;
    if (Math.abs(distance) > 65) showSlide(current + (distance < 0 ? 1 : -1));
  }, { passive: true });
}
