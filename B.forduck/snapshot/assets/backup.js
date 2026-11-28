import {STEPS_PER_POINT} from './walking.js';

const $ = id => document.getElementById(id);
const profileKey = 'podeok.v1.profile';
const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
let pending;
let selection = 0;

function snapshot() {
  return Object.fromEntries(Object.keys(localStorage)
    .filter(key => key.startsWith('podeok.'))
    .map(key => [key, localStorage.getItem(key)]));
}

function summary(storage) {
  const profile = JSON.parse(storage[profileKey]);
  if (!profile || typeof profile !== 'object' || Array.isArray(profile)) throw Error();
  const steps = profile.walkSteps ?? 0;
  const xp = profile.xp ?? 0;
  if (![steps, xp].every(value => Number.isSafeInteger(value) && value >= 0)) throw Error();
  return '누적 ' + steps + '걸음 · 걷기 ' + Math.floor(steps / STEPS_PER_POINT) + ' XP · 전체 ' + xp + ' XP';
}

function validate(backup) {
  const data = backup.storage;
  if (backup.version !== undefined && backup.version !== 1) throw Error();
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error();
  for (const [key, value] of Object.entries(data)) {
    if (!key.startsWith('podeok.') || typeof value !== 'string') throw Error();
  }
  summary(data);
  return data;
}

function replace(data) {
  // Release old values first so even a nearly full store can be restored or rolled back.
  const current = snapshot();
  for (const [key, oldValue] of Object.entries(current)) {
    if (data[key] !== oldValue) localStorage.removeItem(key);
  }
  for (const [key, value] of Object.entries(data)) {
    if (current[key] !== value) localStorage.setItem(key, value);
  }
}

function refresh() {
  const data = snapshot();
  $('save').disabled = !data[profileKey];
  $('current').textContent = data[profileKey] ? summary(data) : '저장된 프로필이 없습니다.';
}

$('save').onclick = () => {
  const backup = {version: 1, origin: location.origin, exportedAt: new Date().toISOString(), storage: snapshot()};
  const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], {type: 'application/json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'forduck-browser-backup-' + backup.exportedAt.replace(/[:.]/g, '-') + '.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
};

$('file').onchange = async event => {
  const revision = ++selection;
  pending = null;
  $('review').hidden = true;
  $('message').textContent = '';
  const file = event.target.files[0];
  if (!file) return;
  try {
    const data = validate(JSON.parse(await file.text()));
    if (revision !== selection) return;
    pending = data;
    $('preview').textContent = '복원할 기록 · ' + summary(data);
    $('review').hidden = false;
  } catch {
    if (revision === selection) $('message').textContent = '포덕 프로필을 포함한 유효한 백업 파일을 선택해 주세요.';
  }
};

$('restore').onclick = async () => {
  const data = pending;
  if (!data) return;
  $('restore').disabled = $('file').disabled = true;
  try {
    await navigator.locks.request('podeok-walking', {ifAvailable: true}, lock => {
      if (!lock) throw Error('다른 탭에서 걷기 측정을 중지한 뒤 다시 시도해 주세요.');
      const before = snapshot();
      try { replace(data); }
      catch {
        replace(before);
        throw Error('저장 공간을 확인해 주세요. 기존 기록으로 되돌렸습니다.');
      }
    });
    pending = null;
    $('file').value = '';
    $('review').hidden = true;
    refresh();
    $('message').textContent = '복원했습니다. ' + summary(snapshot());
  } catch (error) {
    $('message').textContent = error.message;
  } finally {
    $('restore').disabled = $('file').disabled = false;
  }
};

if (local) refresh();
else {
  $('save').disabled = $('file').disabled = true;
  $('message').textContent = 'localhost 포덕에서 열어 주세요.';
}
