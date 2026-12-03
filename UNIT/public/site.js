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
  const fields = Object.fromEntries(new FormData(form));
  let { project, email, brief, website } = fields;
  if (fields.category) {
    const metadata = [['문의 유형', fields.category], ['이름', fields.contactName],
      ['기업/단체명', fields.organization], ['연락처', fields.phone]]
      .filter(([, value]) => value?.trim()).map(([label, value]) => `${label}: ${value}`).join('\n');
    // Keep the existing inbox schema while including optional contact fields.
    project = project?.trim() || fields.category;
    brief = `${metadata}\n\n${brief}`;
  }
  if (!fields.brief.trim()) {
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
  const desktop = matchMedia('(min-width:768px), (hover:hover) and (pointer:fine)');
  const reducedMotion = matchMedia('(prefers-reduced-motion:reduce)');
  const showcase = document.querySelector('.showcase');
  const pauseButton = document.querySelector('.pause-slides');
  let current = 0;
  let timer;
  let transitionTimer;
  let transitioning = false;
  let paused = reducedMotion.matches;
  let touchStart;

  function projectHasFocus() {
    return slides.some(slide => slide.contains(document.activeElement));
  }
  function syncSlides() {
    slides.forEach((slide, index) => {
      slide.classList.toggle('is-active', index === current);
      slide.inert = desktop.matches && index !== current;
    });
    document.querySelector('#current-slide').textContent = String(current + 1).padStart(2, '0');
  }
  function schedule() {
    clearTimeout(timer);
    showcase.classList.remove('is-playing');
    if (paused || !desktop.matches || document.hidden || projectHasFocus() ||
        document.querySelector('dialog[open]') || menuButton.getAttribute('aria-expanded') === 'true') return;
    // Arrow/pause controls retain focus after a mouse click. They must not stop autoplay.
    void showcase.offsetWidth;
    showcase.classList.add('is-playing');
    timer = setTimeout(() => showSlide(current + 1), 7000);
  }
  function clearTransition() {
    clearTimeout(transitionTimer);
    transitioning = false;
    slides.forEach(slide => slide.classList.remove('is-entering', 'is-leaving', 'is-reverse'));
  }
  function showSlide(index) {
    if (transitioning) return;
    const previous = slides[current];
    const hadFocus = previous.contains(document.activeElement);
    const reverse = index < current;
    current = (index + slides.length) % slides.length;
    syncSlides();
    if (desktop.matches && !reducedMotion.matches) {
      transitioning = true;
      previous.classList.add('is-leaving');
      slides[current].classList.add('is-entering');
      previous.classList.toggle('is-reverse', reverse);
      slides[current].classList.toggle('is-reverse', reverse);
      transitionTimer = setTimeout(clearTransition, 1500);
    }
    if (hadFocus) slides[current].querySelector('a').focus({ preventScroll:true });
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
  desktop.addEventListener('change', () => { clearTransition(); syncSlides(); schedule(); });
  reducedMotion.addEventListener('change', () => { clearTransition(); paused = reducedMotion.matches; updatePlayback(); });
  document.addEventListener('visibilitychange', schedule);
  showcase.addEventListener('focusin', schedule);
  showcase.addEventListener('focusout', () => requestAnimationFrame(schedule));
  new MutationObserver(schedule).observe(menuButton, { attributes:true, attributeFilter:['aria-expanded'] });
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

const contactOpener = document.querySelector('.contact-open');
const contactPanel = document.querySelector('#contact-panel');
if (contactOpener && contactPanel) {
  contactOpener.addEventListener('click', () => {
    contactPanel.hidden = false;
    contactOpener.setAttribute('aria-expanded', 'true');
    contactPanel.scrollIntoView({ behavior:matchMedia('(prefers-reduced-motion:reduce)').matches ? 'instant' : 'smooth', block:'start' });
    contactPanel.querySelector('input[name=contactName]').focus({ preventScroll:true });
  });
  contactPanel.querySelector('.contact-close').addEventListener('click', () => {
    contactPanel.hidden = true;
    contactOpener.setAttribute('aria-expanded', 'false');
    contactOpener.focus({ preventScroll:true });
    contactOpener.scrollIntoView({ block:'center' });
  });
}

document.querySelectorAll('.work-meta h2').forEach(heading => {
  const label = heading.textContent;
  heading.replaceChildren();
  for (let i = 0; i < 6; i++) {
    const copy = document.createElement('span');
    copy.textContent = label;
    if (i) copy.setAttribute('aria-hidden', 'true');
    heading.append(copy);
  }
});

if (!matchMedia('(prefers-reduced-motion:reduce)').matches) {
  const revealObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.remove('reveal-pending');
      const count = entry.target.querySelector('[data-count]');
      if (count) {
        const target = Number(count.dataset.count);
        const started = performance.now();
        const step = now => {
          const progress = Math.min((now - started) / 1000, 1);
          count.textContent = String(Math.round(target * (1 - (1 - progress) ** 3))).padStart(2, '0');
          if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
      }
      revealObserver.unobserve(entry.target);
    });
  }, { threshold:.08 });
  document.querySelectorAll('[data-reveal]').forEach(element => {
    element.classList.add('reveal-pending');
    revealObserver.observe(element);
  });

  const curtain = document.createElement('div');
  curtain.className = 'page-curtain';
  curtain.setAttribute('aria-hidden', 'true');
  const word = document.createElement('span');
  word.textContent = 'unit. unit. unit.';
  curtain.append(word);
  document.body.append(curtain);
  let navigating = false;
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href]');
    if (!link || event.defaultPrevented || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey ||
        link.target || link.hasAttribute('download') || link.hasAttribute('data-dialog')) return;
    const destination = new URL(link.href, location.href);
    if (destination.origin !== location.origin || destination.hash || destination.pathname === location.pathname ||
        destination.pathname.startsWith('/api/') || destination.pathname === '/admin') return;
    event.preventDefault();
    if (navigating) return;
    navigating = true;
    curtain.classList.add('is-visible');
    setTimeout(() => location.assign(destination.href), 500);
  });
  addEventListener('pageshow', () => { navigating = false; curtain.classList.remove('is-visible'); });
}
