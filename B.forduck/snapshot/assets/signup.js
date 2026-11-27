// Korean administrative neighborhood names and MOIS codes, 2026-10-01.
// Source: https://github.com/vuski/admdongkor/tree/master/ver20261001
const languages = ['ko', 'en', 'vi', 'th', 'id', 'bn'];
const messages = {
  search: ['동네 이름 검색', 'Search neighborhood', 'Tìm khu vực', 'ค้นหาย่าน', 'Cari lingkungan', 'এলাকা খুঁজুন'],
  empty: ['검색 결과가 없어요. 다른 동 이름을 입력해 주세요.', 'No results. Try another neighborhood.', 'Không có kết quả. Hãy thử tên khác.', 'ไม่พบผลลัพธ์ ลองชื่ออื่น', 'Tidak ada hasil. Coba nama lain.', 'ফলাফল নেই। অন্য নাম লিখুন।'],
  manual: ['지역 직접 선택', 'Choose area manually', 'Tự chọn khu vực', 'เลือกพื้นที่เอง', 'Pilih area sendiri', 'নিজে এলাকা বাছুন'],
  limit: ['직접 선택한 동네에서는 걷기 포인트를 받을 수 없어요.', 'Walking points are unavailable for manually selected areas.', 'Khu vực tự chọn không được tích điểm đi bộ.', 'พื้นที่ที่เลือกเองจะไม่ได้คะแนนเดิน', 'Area pilihan manual tidak mendapat poin berjalan.', 'নিজে বাছা এলাকায় হাঁটার পয়েন্ট পাওয়া যায় না।'],
  retry: ['동네 목록 다시 불러오기', 'Reload neighborhoods', 'Tải lại khu vực', 'โหลดพื้นที่อีกครั้ง', 'Muat ulang area', 'এলাকা আবার লোড করুন'],
  loading: ['동네 목록을 불러오는 중…', 'Loading neighborhoods…', 'Đang tải khu vực…', 'กำลังโหลดพื้นที่…', 'Memuat area…', 'এলাকা লোড হচ্ছে…'],
  wrong: ['코드가 달라요. 화면의 6자리를 확인해 주세요.', 'Check the six digits shown.', 'Kiểm tra lại 6 chữ số.', 'ตรวจสอบรหัส 6 หลัก', 'Periksa enam digit kode.', 'ছয় অঙ্কের কোড দেখুন।'],
  demo: ['체험용 코드 확인 완료', 'Demo code confirmed', 'Đã xác nhận mã demo', 'ยืนยันรหัสทดลองแล้ว', 'Kode demo dikonfirmasi', 'ডেমো কোড নিশ্চিত হয়েছে'],
  optional: ['휴대폰 코드 체험 (선택)', 'Try a phone code (optional)', 'Thử mã điện thoại (tùy chọn)', 'ทดลองรหัสโทรศัพท์ (ไม่บังคับ)', 'Coba kode telepon (opsional)', 'ফোন কোড চেষ্টা করুন (ঐচ্ছিক)'],
  profile: ['닉네임은 이웃에게 공개돼요. 본인확인은 거래 등 필요한 기능에서 진행해요.', 'Neighbors see your nickname. Identity checks take place when needed for activities such as trading.', 'Hàng xóm thấy biệt danh. Xác minh danh tính khi sử dụng tính năng như giao dịch.', 'เพื่อนบ้านเห็นชื่อเล่น ยืนยันตัวตนเมื่อใช้ฟีเจอร์ เช่น ซื้อขาย', 'Tetangga melihat nama panggilan. Verifikasi identitas saat diperlukan, misalnya untuk transaksi.', 'প্রতিবেশীরা ডাকনাম দেখেন। লেনদেনের মতো কাজে প্রয়োজনে পরিচয় যাচাই হয়।'],
};
export function label(lang, key) {
  return messages[key][languages.indexOf(lang)] || messages[key][0];
}

export function validBirthday(value, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const birth = new Date(value + 'T00:00:00Z');
  if (Number.isNaN(+birth) || birth.toISOString().slice(0, 10) !== value) return false;
  const today = new Date(+now + 9 * 3600000).toISOString().slice(0, 10);
  const age = Number(today.slice(0, 4)) - Number(value.slice(0, 4))
    - Number(today.slice(5) < value.slice(5));
  return age >= 14 && age <= 100;
}

let neighborhoods;
export function AreaPicker({react, lang, locate, selected, onSelect, translate}) {
  const {createElement: h, useState, useRef, useEffect} = react;
  const [mode, setMode] = useState(selected?.source || '');
  const [query, setQuery] = useState('');
  const [rows, setRows] = useState(neighborhoods || []);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const generation = useRef(0);
  useEffect(() => () => { generation.current++; }, []);
  const text = key => label(lang, key);
  const button = (caption, click, props = {}) => h('button', {
    type: 'button', className: 'btn btn-outline', onClick: click, ...props
  }, caption);

  async function start(method) {
    const current = ++generation.current;
    setMode(method);
    onSelect(null);
    setError('');
    setLoading(true);
    try {
      if (method === 'gps') {
        const result = await locate();
        if (current === generation.current) onSelect({...result, source: method});
      } else {
        if (!neighborhoods) {
          const response = await fetch('/assets/neighborhoods.json');
          if (!response.ok) throw Error();
          neighborhoods = await response.json();
        }
        if (current === generation.current) setRows(neighborhoods);
      }
    } catch (err) {
      if (current === generation.current) setError(method === 'gps' ? err.message : text('retry'));
    } finally {
      if (current === generation.current) setLoading(false);
    }
  }

  const terms = query.trim().normalize('NFC').split(/\s+/);
  const matches = query.trim() ? rows.filter(([name]) => terms.every(t => name.includes(t))) : [];
  return h('section', {className: 'field', style: {marginTop: 20, gap: 10}},
    button(translate('현재 위치로 설정'), () => start('gps'), {disabled: loading && mode === 'gps'}),
    button(text('manual'), () => start('manual')),
    loading && h('span', {role: 'status'}, mode === 'gps' ? translate('위치 확인 중…') : text('loading')),
    error && h('span', {role: 'alert', className: 'err-line'}, error),
    mode === 'manual' && h('label', null, text('search'), h('input', {
      className: 'input', value: query, placeholder: '예: 역삼 / 수원 영통',
      onChange: e => {setQuery(e.target.value); onSelect(null);}
    })),
    mode === 'manual' && query.trim() && !loading && !error && h('div', {
      style: {maxHeight: 210, overflowY: 'auto', display: 'grid', gap: 4}
    }, matches.length ? matches.map(([name, code]) => button(name, () => onSelect({
      dongFull: name, dong: name.split(' ').at(-1), code, source: 'manual'
    }), {key: code, 'aria-pressed': selected?.code === code})) : text('empty')),
    selected && h('strong', {role: 'status'}, '✓ ' + selected.dongFull),
    mode === 'manual' && h('p', {className: 'ob-note'}, text('limit'))
  );
}
