// Walking progress and XP share the profile write so reloads cannot replay a reward.
export const STEPS_PER_POINT = 100;

export function canTrack(profile) {
  return profile.onboarded === true && profile.gpsVerified === true &&
    profile.dongSource !== 'manual'; // Older GPS profiles have no source field.
}

export function nextStep(profile) {
  const steps = (profile.walkSteps || 0) + 1;
  const amount = steps % STEPS_PER_POINT === 0 ? 1 : 0;
  return {steps, amount};
}

// Detect one rising peak after the acceleration falls below the reset threshold.
// Magnitudes tolerate phone rotation. A slow baseline removes gravity and drift.
export function stepDetector() {
  let baseline;
  let previousTime;
  let armed = false;
  let lastStep = -Infinity;
  return (event) => {
    const vector = [event.accelerationIncludingGravity, event.acceleration].find(
      v => v && [v.x, v.y, v.z].every(Number.isFinite)
    );
    if (!vector) return null;
    const magnitude = Math.hypot(vector.x, vector.y, vector.z);
    const time = event.timeStamp;
    const elapsed = time - previousTime;
    previousTime = time;
    if (baseline === undefined || elapsed > 2000 || elapsed < 0) {
      baseline = magnitude;
      armed = true;
      return false;
    }
    baseline += (magnitude - baseline) * (1 - Math.exp(-elapsed / 850));
    const amplitude = magnitude - baseline;
    if (amplitude < 0.45) armed = true;
    if (!armed || amplitude < 1.4 || time - lastStep < 320) return false;
    lastStep = time;
    armed = false;
    return true;
  };
}

const copy = {
  ko: ['걷기 포인트', '100걸음마다 1 XP', '걷기 시작', '측정 중지', '홈 화면을 열어 두고 걸어 주세요.', '내 동네를 GPS로 확인하면 적립할 수 있어요.', '동작 센서를 사용할 수 없어요. 센서와 권한을 확인해 주세요.', '다른 탭에서 측정 중이에요.', '누적 걸음', '적립 XP', '걸음을 저장하지 못했어요.'],
  en: ['Walking points', '1 XP per 100 steps', 'Start walking', 'Stop tracking', 'Keep Home open while walking.', 'Verify your neighborhood by GPS to earn points.', 'Motion unavailable. Check your sensor and permission.', 'Tracking in another tab.', 'Total steps', 'Earned XP', 'Could not save this step.'],
  vi: ['Điểm đi bộ', '1 XP mỗi 100 bước', 'Bắt đầu đi bộ', 'Dừng đếm', 'Giữ trang chủ mở khi đi bộ.', 'Xác minh khu vực bằng GPS để tích điểm.', 'Kiểm tra cảm biến chuyển động và quyền truy cập.', 'Đang đếm ở tab khác.', 'Tổng số bước', 'XP đã nhận', 'Không lưu được bước đi.'],
  th: ['คะแนนเดิน', '100 ก้าว ได้ 1 XP', 'เริ่มเดิน', 'หยุดนับ', 'เปิดหน้าหลักไว้ขณะเดิน', 'ยืนยันพื้นที่ด้วย GPS เพื่อสะสมคะแนน', 'ตรวจสอบเซ็นเซอร์และสิทธิ์การเคลื่อนไหว', 'กำลังนับในแท็บอื่น', 'จำนวนก้าวรวม', 'XP ที่ได้รับ', 'บันทึกก้าวไม่ได้'],
  id: ['Poin berjalan', '1 XP tiap 100 langkah', 'Mulai berjalan', 'Berhenti', 'Biarkan beranda terbuka saat berjalan.', 'Verifikasi area dengan GPS untuk mendapat poin.', 'Periksa sensor gerak dan izinnya.', 'Pengukuran aktif di tab lain.', 'Total langkah', 'XP diperoleh', 'Langkah gagal disimpan.'],
  bn: ['হাঁটার পয়েন্ট', 'প্রতি ১০০ পদক্ষেপে ১ XP', 'হাঁটা শুরু', 'গণনা বন্ধ', 'হাঁটার সময় হোম খোলা রাখুন।', 'পয়েন্ট পেতে GPS দিয়ে এলাকা যাচাই করুন।', 'মোশন সেন্সর ও অনুমতি দেখুন।', 'অন্য ট্যাবে গণনা চলছে।', 'মোট পদক্ষেপ', 'অর্জিত XP', 'পদক্ষেপ সংরক্ষণ হয়নি।']
};

export function WalkingCard({react, profile, readProfile, record}) {
  const {createElement: h, useEffect, useRef, useState} = react;
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState(null);
  const session = useRef(null);
  const eligible = canTrack(profile);
  const words = copy[profile.lang] || copy.ko;

  function stop(reason = null) {
    const current = session.current;
    session.current = null;
    current?.cleanup?.();
    setStatus('idle');
    setMessage(reason);
  }

  useEffect(() => {
    const hide = () => { if (document.hidden) stop(); };
    const leave = () => stop();
    const changed = () => { if (!canTrack(readProfile())) stop(); };
    document.addEventListener('visibilitychange', hide);
    window.addEventListener('pagehide', leave);
    window.addEventListener('storage', changed);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', hide);
      window.removeEventListener('pagehide', leave);
      window.removeEventListener('storage', changed);
    };
  }, [readProfile]);
  useEffect(() => { if (!eligible) stop(); }, [eligible]);

  async function start() {
    if (!canTrack(readProfile()) || session.current) return;
    const current = {};
    session.current = current;
    setStatus('starting');
    setMessage(null);
    try {
      const motion = window.DeviceMotionEvent;
      if (!motion || !navigator.locks || !window.isSecureContext) return stop(6);
      if (motion.requestPermission && await motion.requestPermission() !== 'granted') {
        if (session.current === current) stop(6);
        return;
      }
      if (session.current !== current) return;
      await navigator.locks.request('podeok-walking', {ifAvailable: true}, async lock => {
        if (session.current !== current) return;
        if (!lock) return stop(7);
        if (!canTrack(readProfile()) || document.hidden) return stop();
        const detect = stepDetector();
        await new Promise(resolve => {
          const timeout = setTimeout(() => stop(6), 8000);
          function sample(event) {
            if (document.hidden) return stop();
            const step = detect(event);
            if (step === null) return;
            clearTimeout(timeout);
            if (step && !record('walk')) stop(10);
          }
          current.cleanup = () => {
            clearTimeout(timeout);
            window.removeEventListener('devicemotion', sample);
            resolve();
          };
          window.addEventListener('devicemotion', sample);
          setStatus('active');
        });
      });
    } catch {
      if (session.current === current) stop(6);
    }
  }

  const steps = profile.walkSteps || 0;
  return h('section', {className: 'card', style: {padding: 16, marginBottom: 12}},
    h('h2', {className: 't-title'}, words[0]),
    h('p', null, words[1]),
    h('p', null, words[8] + ' ' + steps + ' · ' + words[9] + ' ' + Math.floor(steps / STEPS_PER_POINT)),
    h('p', {role: 'status'}, words[eligible ? message ?? 4 : 5]),
    h('button', {className: 'outline-pill', disabled: !eligible,
      onClick: status === 'idle' ? start : () => stop()}, words[status === 'idle' ? 2 : 3])
  );
}
