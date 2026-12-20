// Bếp Âu – dữ liệu game (bản chơi thử)
export const MIN_PER_SEC = 1.5;        // x1: 1 phút ngoài đời = 90 phút game → 7h–22h = 10 phút
export const OPEN = 7 * 60, CLOSE = 22 * 60, LAST_IN = 21 * 60 + 15;
export const DAYS_PER_SEASON = 7, SEASONS = ['Xuân', 'Hạ', 'Thu', 'Đông'];
export const DAYS_PER_YEAR = DAYS_PER_SEASON * 4; // 28 ngày/năm (chờ Duyen chốt)
export const START_YEAR = 2027;

export const DIFF = {
  easy:   { label: 'Dễ',          capital: 12e9,  loan: 0,   traffic: 0.95, rival: 0.15, hint: 'Vốn 12 tỷ. Khách dễ tính, đối thủ ít phá.' },
  normal: { label: 'Bình thường', capital: 9.5e9, loan: 0,   traffic: 0.8,   rival: 0.28, hint: 'Vốn 9,5 tỷ: đủ mua một mặt bằng tầm trung.' },
  hard:   { label: 'Khó',         capital: 9e9,   loan: 1e9, traffic: 0.72, rival: 0.42, hint: 'Vốn 9 tỷ, trong đó 1 tỷ là nợ ngân hàng (lãi 0,15%/ngày). Đối thủ phá thường xuyên.' },
};

// Nhóm khách: fair = mức giá chấp nhận so với giá gốc; like = độ thích món
export const GROUPS = {
  sv: { name: 'Sinh viên',       color: '#7cc6e8', fair: 0.78, like: { pizza: 3, pasta: 3, steak: 0.6 }, patience: 50 },
  vp: { name: 'Dân văn phòng',   color: '#b4a3e6', fair: 1.0,  like: { pizza: 2, pasta: 3, steak: 1.2 }, patience: 40 },
  gd: { name: 'Gia đình',        color: '#f3a6a6', fair: 1.0,  like: { pizza: 3, pasta: 2, steak: 2 },   patience: 60 },
  dk: { name: 'Du khách',        color: '#f6c86c', fair: 1.2,  like: { pizza: 2, pasta: 2, steak: 2 },   patience: 55 },
  nn: { name: 'Khách nước ngoài',color: '#8fd3b9', fair: 1.4,  like: { pizza: 1.5, pasta: 1, steak: 3 }, patience: 55 },
  lt: { name: 'Người lớn tuổi',  color: '#d9b59a', fair: 0.9,  like: { pizza: 1, pasta: 2, steak: 2 },   patience: 70 },
};

// Giá đất: dựa trên bảng giá đất TP.HCM áp dụng từ 1/1/2026 (Đồng Khởi/Nguyễn Huệ 687,2 tr/m²)
// và giá rao bán thị trường cuối 2026 (ước tính). Diện tích mặt bằng ~100–150 m².
// Khu phố quanh mỗi mặt bằng: 9 vị trí (phải, trái, 5 bên kia đường, 2 phía sau)
const R = { type: 'rival', name: 'Pizza Nhanh Ý' };
export const NEIGHBORS = {
  thuduc:   [{ type: 'dorm', name: 'Ký túc xá sinh viên' }, { type: 'market', name: 'Siêu thị mini' }, { type: 'uni', name: 'Làng Đại học' }, { type: 'school', name: 'THPT Thủ Đức' }, R, { type: 'cafe', name: 'Cà phê Sân Vườn' }, { type: 'apartment', name: 'Chung cư Linh Trung' }, { type: 'park', name: 'Công viên nhỏ' }, { type: 'apartment', name: 'Nhà trọ' }],
  binhtan:  [{ type: 'apartment', name: 'Chung cư Tên Lửa' }, { type: 'market', name: 'Siêu thị mini' }, { type: 'mall', name: 'Trung tâm thương mại' }, { type: 'school', name: 'Trường Tiểu học' }, R, { type: 'park', name: 'Công viên' }, { type: 'apartment', name: 'Khu dân cư' }, { type: 'hospital', name: 'Bệnh viện quận' }, { type: 'apartment', name: 'Nhà phố' }],
  hanhthong:[{ type: 'office', name: 'Tòa văn phòng' }, { type: 'apartment', name: 'Chung cư Gò Vấp' }, { type: 'market', name: 'Siêu thị lớn' }, { type: 'school', name: 'THCS Gò Vấp' }, R, { type: 'park', name: 'Công viên Gia Định' }, { type: 'cafe', name: 'Cà phê Góc Phố' }, { type: 'apartment', name: 'Nhà phố' }, { type: 'hospital', name: 'Phòng khám' }],
  phunhuan: [{ type: 'office', name: 'Cao ốc văn phòng' }, { type: 'cafe', name: 'Phố cà phê' }, { type: 'apartment', name: 'Chung cư Phú Nhuận' }, { type: 'hotel', name: 'Khách sạn gần sân bay' }, R, { type: 'school', name: 'THPT Phú Nhuận' }, { type: 'market', name: 'Siêu thị' }, { type: 'office', name: 'Văn phòng' }, { type: 'apartment', name: 'Nhà phố' }],
  tandinh:  [{ type: 'office', name: 'Tòa văn phòng' }, { type: 'cafe', name: 'Cà phê sách' }, { type: 'church', name: 'Nhà thờ Tân Định' }, { type: 'hotel', name: 'Khách sạn boutique' }, R, { type: 'market', name: 'Chợ Tân Định' }, { type: 'school', name: 'Trường Lê Quý Đôn' }, { type: 'apartment', name: 'Chung cư cũ' }, { type: 'office', name: 'Văn phòng' }],
  benthanh: [{ type: 'hotel', name: 'Khách sạn 4 sao' }, { type: 'office', name: 'Cao ốc văn phòng' }, { type: 'market', name: 'Chợ Bến Thành' }, { type: 'hotel', name: 'Khách sạn phố Tây' }, R, { type: 'mall', name: 'Trung tâm thương mại' }, { type: 'cafe', name: 'Cà phê vỉa hè' }, { type: 'park', name: 'Công viên 23/9' }, { type: 'office', name: 'Văn phòng' }],
  saigon:   [{ type: 'office', name: 'Tòa văn phòng hạng A' }, { type: 'hotel', name: 'Khách sạn 5 sao' }, { type: 'landmark', name: 'Tháp Bitexco' }, { type: 'mall', name: 'Trung tâm thương mại' }, R, { type: 'park', name: 'Phố đi bộ Nguyễn Huệ' }, { type: 'hotel', name: 'Khách sạn ven sông' }, { type: 'office', name: 'Ngân hàng' }, { type: 'office', name: 'Văn phòng' }],
};
export const NB_GROUP = { school: 'sv', uni: 'sv', dorm: 'sv', office: 'vp', apartment: 'gd', mall: 'gd', market: 'lt', hotel: 'dk', church: 'dk', landmark: 'nn', cafe: 'vp', hospital: 'lt', park: 'gd', rival: null, cinema: 'sv' };

export const LOTS = [
  { id: 'thuduc',   name: 'Phường Thủ Đức',   near: 'Gần Làng Đại học, chợ Thủ Đức', price: 6.5e9, traffic: 45, area: 140,
    mix: { sv: 5, vp: 2, gd: 2, dk: 0.3, nn: 0.3, lt: 1 }, tags: ['🎓 Trường học', '🛵 Bình dân'] },
  { id: 'binhtan',  name: 'Phường Bình Tân',  near: 'Gần AEON Mall Bình Tân', price: 7e9, traffic: 48, area: 130,
    mix: { sv: 2, vp: 2, gd: 5, dk: 0.3, nn: 0.3, lt: 2 }, tags: ['🛍️ TTTM', '👨‍👩‍👧 Gia đình'] },
  { id: 'hanhthong',name: 'Phường Hạnh Thông',near: 'Gò Vấp, gần Emart & công viên Gia Định', price: 8.5e9, traffic: 52, area: 120,
    mix: { sv: 3, vp: 3, gd: 3, dk: 0.5, nn: 0.5, lt: 1.5 }, tags: ['🛒 Siêu thị', '⚖️ Cân bằng'], mid: true },
  { id: 'phunhuan', name: 'Phường Phú Nhuận', near: 'Phan Xích Long, gần sân bay', price: 13e9, traffic: 62, area: 110,
    mix: { sv: 2, vp: 4, gd: 3, dk: 1, nn: 1, lt: 1 }, tags: ['🍜 Phố ẩm thực', '✈️ Gần sân bay'] },
  { id: 'tandinh',  name: 'Phường Tân Định',  near: 'Gần nhà thờ Tân Định (hồng)', price: 28e9, traffic: 80, area: 100,
    mix: { sv: 1, vp: 4, gd: 2, dk: 3, nn: 2, lt: 1 }, tags: ['⛪ Địa danh', '📸 Check-in'] },
  { id: 'benthanh', name: 'Phường Bến Thành', near: 'Gần chợ Bến Thành, phố Tây Bùi Viện', price: 60e9, traffic: 95, area: 90,
    mix: { sv: 1, vp: 2, gd: 1, dk: 5, nn: 5, lt: 0.5 }, tags: ['🏮 Chợ Bến Thành', '🌏 Khách Tây'] },
  { id: 'saigon',   name: 'Phường Sài Gòn',   near: 'Phố đi bộ Nguyễn Huệ, cạnh Bitexco', price: 90e9, traffic: 100, area: 90,
    mix: { sv: 0.5, vp: 4, gd: 1, dk: 5, nn: 5, lt: 0.5 }, tags: ['🏙️ Bitexco', '💎 Đắt nhất'] },
];

export const ING = {
  bot:    { name: 'Bột mì',       icon: '🌾', price: 12000 },
  phomai: { name: 'Phô mai',      icon: '🧀', price: 25000 },
  cachua: { name: 'Cà chua',      icon: '🍅', price: 8000 },
  mi:     { name: 'Mì Ý',         icon: '🍝', price: 10000 },
  thitbo: { name: 'Thịt bò Úc',   icon: '🥩', price: 95000 },
  rau:    { name: 'Rau củ',       icon: '🥬', price: 10000 },
};

export const DISHES = {
  pizza: { name: 'Pizza Margherita', icon: '🍕', base: 179000, ing: { bot: 1, phomai: 1, cachua: 1 }, cook: 8,  station: 'oven' },
  pasta: { name: 'Mì Ý sốt cà chua', icon: '🍝', base: 139000, ing: { mi: 1, cachua: 1, phomai: 1 },  cook: 6,  station: 'stove' },
  steak: { name: 'Bít tết bò Úc',    icon: '🥩', base: 289000, ing: { thitbo: 1, rau: 1 },           cook: 10, station: 'grill' },
};

export const STAFF = {
  chef:    { name: 'Đầu bếp',        icon: '👨‍🍳', wage: 600000, min: 1, max: 4, desc: 'Nấu món. Nhiều đầu bếp thì ra món nhanh.' },
  waiter:  { name: 'Phục vụ',        icon: '🤵', wage: 250000, min: 1, max: 4, desc: 'Bưng món từ quầy bếp ra bàn.' },
  porter:  { name: 'Nhân viên kho',  icon: '📦', wage: 220000, min: 1, max: 2, desc: 'Khuân hàng từ xe tải vào kho/bếp.' },
  cleaner: { name: 'Nhân viên dọn dẹp', icon: '🧹', wage: 200000, min: 0, max: 3, desc: 'Nhặt rác ở bàn và sàn. Cuối ngày tổng vệ sinh. Quán dơ thì khách chê, thanh tra phạt.' },
  shipper: { name: 'Shipper',        icon: '🛵', wage: 280000, min: 0, max: 3, desc: 'Giao đơn đặt online bằng xe máy. Có shipper mới nhận đơn online.' },
  driver:  { name: 'Tài xế', icon: '🚚', wage: 300000, min: 0, max: 2, desc: 'Lái xe tải Bếp Âu ra chợ lấy hàng về, giao cho nhân viên kho. Không có tài xế thì chợ chở giúp nhưng tính phí chở hàng.' },
  assistant: { name: 'Trợ lý kế toán', icon: '🧾', wage: 700000, min: 0, max: 1, desc: 'Tổng hợp chi phí mỗi kỳ 7 ngày, làm báo cáo thuế, đưa đề xuất cho quán (có cái hay, có cái tào lao, bạn tự duyệt).' },
  manager: { name: 'Quản lý',        icon: '🧑‍💼', wage: 900000, min: 0, max: 1, desc: 'Báo đồ cũ cần thay, tiếp thanh tra, chạy quảng cáo TV/báo/mạng và thuê TikToker.' },
};

// Nội thất & trang trí (mua trong chế độ Xây dựng). beauty = điểm đẹp
export const FURN = {
  round2:  { name: 'Bàn tròn kem 2 ghế', icon: '🪑', price: 12e6, beauty: 1, table: true, seats: 2, shape: 'round', theme: 'cream', chair: 'cream', happy: 0 },
  square4: { name: 'Bàn gỗ 4 ghế',       icon: '🍽️', price: 28e6, beauty: 2, table: true, seats: 4, shape: 'square', theme: 'wood', chair: 'wood', happy: 0 },
  lace2:   { name: 'Bàn ren trắng',      icon: '🤍', price: 18e6, beauty: 3, table: true, seats: 2, shape: 'round', theme: 'lace', chair: 'white', happy: 1 },
  beach2:  { name: 'Bàn sọc biển',       icon: '🏖️', price: 18e6, beauty: 3, table: true, seats: 2, shape: 'round', theme: 'beach', chair: 'beach', happy: 1 },
  daisy2:  { name: 'Bàn hoa cúc',        icon: '🌼', price: 22e6, beauty: 4, table: true, seats: 2, shape: 'round', theme: 'daisy', chair: 'stool', grass: true, happy: 2 },
  pine2:   { name: 'Bàn trái cây',       icon: '🍍', price: 24e6, beauty: 4, table: true, seats: 2, shape: 'round', theme: 'pine', chair: 'orange', grass: true, happy: 2 },
  rose2:   { name: 'Bàn đá hồng',        icon: '🌸', price: 26e6, beauty: 5, table: true, seats: 2, shape: 'round', theme: 'rose', chair: 'pink', happy: 2 },
  dot4:    { name: 'Bàn chấm bi 4 ghế',  icon: '🔴', price: 34e6, beauty: 5, table: true, seats: 4, shape: 'square', theme: 'dot', chair: 'dot', happy: 2 },
  modern2: { name: 'Bàn trắng hiện đại', icon: '⚪', price: 20e6, beauty: 3, table: true, seats: 2, shape: 'round', theme: 'modern', chair: 'modern', happy: 1 },
  modern4: { name: 'Bàn hiện đại 4 ghế', icon: '⬜', price: 36e6, beauty: 5, table: true, seats: 4, shape: 'square', theme: 'modern', chair: 'modern', happy: 2 },
  classic4:{ name: 'Bàn cổ điển 4 ghế', icon: '🕯️', price: 48e6, beauty: 7, table: true, seats: 4, shape: 'square', theme: 'classic', chair: 'velvet', happy: 3 },
  classic2:{ name: 'Bàn cổ điển 2 ghế', icon: '🍷', price: 28e6, beauty: 5, table: true, seats: 2, shape: 'round', theme: 'classic', chair: 'velvet', happy: 2 },
  wood2:   { name: 'Bàn gỗ tròn 2 ghế', icon: '🪵', price: 14e6, beauty: 2, table: true, seats: 2, shape: 'round', theme: 'woodr', chair: 'wood', happy: 1 },
  flora4:  { name: 'Bàn hoa nhí 4 ghế',  icon: '💐', price: 40e6, beauty: 6, table: true, seats: 4, shape: 'square', theme: 'flora', chair: 'magenta', happy: 3 },
  plant:   { name: 'Chậu cây xanh',  icon: '🪴', price: 3e6,  beauty: 2, model: 'cactus_medium_A', s: 1.1, r: 0.6, happy: 1 },
  plant2:  { name: 'Cây nhỏ',        icon: '🌵', price: 2e6,  beauty: 1, model: 'cactus_small_A', s: 1.2, r: 0.5, happy: 1 },
  lamp:    { name: 'Đèn cây',        icon: '💡', price: 6e6,  beauty: 3, model: 'lamp_standing', s: 0.85, r: 0.5, happy: 1, patience: 1 },
  rug:     { name: 'Thảm sọc',       icon: '🟧', price: 5e6,  beauty: 2, model: 'rug_rectangle_stripes_A', s: 0.9, r: 1.3, flat: true, patience: 1 },
  rugoval: { name: 'Thảm tròn',      icon: '🟡', price: 4e6,  beauty: 2, model: 'rug_oval_A', s: 0.9, r: 1.2, flat: true, patience: 1 },
  cabinet: { name: 'Tủ trang trí',   icon: '🗄️', price: 9e6,  beauty: 4, model: 'cabinet_medium_decorated', s: 1, r: 0.9, happy: 1 },
  sofa:    { name: 'Sofa chờ',       icon: '🛋️', price: 14e6, beauty: 4, model: 'couch_pillows', s: 0.85, r: 1.2, patience: 4 },
  armchair:{ name: 'Ghế bành',       icon: '💺', price: 8e6,  beauty: 3, model: 'armchair', s: 0.85, r: 0.9, patience: 2 },
  frame:   { name: 'Tranh treo tường',icon: '🖼️', price: 7e6,  beauty: 4, model: 'pictureframe_large_A', s: 1.4, r: 0.6, wall: true, happy: 2 },
  flower:  { name: 'Chậu hoa hồng',  icon: '🌷', price: 4e6,  beauty: 3, custom: 'flower', r: 0.5, happy: 1, attract: { gd: 0.05 } },
  bigplant:{ name: 'Cây cảnh lớn',   icon: '🌳', price: 7e6,  beauty: 3, model: 'cactus_medium_B', s: 1.6, r: 0.7, happy: 2 },
  rugbig:  { name: 'Thảm lớn',       icon: '🟥', price: 8e6,  beauty: 3, model: 'rug_rectangle_A', s: 1.0, r: 1.5, flat: true, patience: 2 },
  sofa2:   { name: 'Sofa nệm',       icon: '🛋️', price: 18e6, beauty: 5, model: 'couch', s: 0.9, r: 1.3, patience: 5 },
  armchair2:{ name: 'Ghế bành nệm',  icon: '🪑', price: 10e6, beauty: 4, model: 'armchair_pillows', s: 0.85, r: 0.9, patience: 3 },
  coffee:  { name: 'Bàn trà thấp',   icon: '☕', price: 6e6,  beauty: 2, model: 'table_low', s: 0.8, r: 1.0, patience: 1 },
  cabsmall:{ name: 'Tủ nhỏ',         icon: '🧺', price: 7e6,  beauty: 3, model: 'cabinet_small_decorated', s: 1.0, r: 0.7, happy: 1 },
  books:   { name: 'Kệ sách',        icon: '📚', price: 12e6, beauty: 5, custom: 'bookshelf', r: 0.9, patience: 3, attract: { sv: 0.08 } },
  wine:    { name: 'Kệ rượu vang',   icon: '🍷', price: 16e6, beauty: 6, custom: 'wine', r: 0.8, happy: 2, attract: { vp: 0.06, nn: 0.06 } },
  piano:   { name: 'Đàn piano',      icon: '🎹', price: 45e6, beauty: 10, custom: 'piano', r: 1.1, happy: 4, patience: 4, attract: { lt: 0.1, dk: 0.06 } },
  fountain:{ name: 'Đài phun nước',  icon: '⛲', price: 30e6, beauty: 8, custom: 'fountain', r: 1.0, happy: 3, attract: { gd: 0.08, dk: 0.06 } },
  cake:    { name: 'Tủ bánh kem',     icon: '🎂', price: 15e6, beauty: 5, custom: 'cake', r: 0.9, happy: 2, attract: { gd: 0.06, sv: 0.05 } },
  bucket:  { name: 'Xô hoa tươi',     icon: '💐', price: 3e6,  beauty: 2, custom: 'bucket', r: 0.7, happy: 1 },
  frame2:  { name: 'Tranh nhỏ',      icon: '🖼️', price: 4e6,  beauty: 2, model: 'pictureframe_medium', s: 1.4, r: 0.5, wall: true, happy: 1 },
};

export const NAMES_M = ['Minh', 'Tuấn', 'Hùng', 'Khoa', 'Phúc', 'Đạt', 'Long', 'Quân', 'Huy', 'Bảo'];
export const NAMES_F = ['Lan', 'Mai', 'Thảo', 'Vy', 'Ngân', 'Hà', 'Trang', 'Linh', 'Hương', 'My'];

export const WAREHOUSE_PRICE = 1.5e9;
export const CAP_FRIDGE = 80, CAP_WAREHOUSE = 500;
export const UTIL_PER_DAY = 300000;
export const PROMO_COST = 8e6;
export const REPAIR_COST = 3e6;
export const DELIVERY_FEE = 15000;

// ---------- Bếp sáng tạo: topping tự chọn ----------
// cost = tiền mua topping cho 1 món (trừ thẳng khi nấu). like = khẩu vị từng nhóm khách (+ thích, − ghét)
export const TOPS = {
  xucxich: { name: 'Xúc xích Ý',      icon: '🌭', cost: 15000, color: '#c0473e', on: ['pizza', 'pasta'],          like: { sv: 0.35, gd: 0.2, vp: 0.1 } },
  bacon:   { name: 'Thịt xông khói',  icon: '🥓', cost: 18000, color: '#d77a6a', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.25, nn: 0.25, sv: 0.15 } },
  ga:      { name: 'Gà nướng',        icon: '🍗', cost: 15000, color: '#d8a15e', on: ['pizza', 'pasta'],          like: { gd: 0.3, lt: 0.15 } },
  tom:     { name: 'Tôm',             icon: '🦐', cost: 25000, color: '#f19a7a', on: ['pizza', 'pasta'],          like: { dk: 0.35, nn: 0.25, gd: 0.1 } },
  muc:     { name: 'Mực',             icon: '🦑', cost: 22000, color: '#f3e2d3', on: ['pizza', 'pasta'],          like: { dk: 0.3, lt: 0.1 } },
  nam:     { name: 'Nấm',             icon: '🍄', cost: 8000,  color: '#c9ad8f', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.25, vp: 0.15, nn: 0.1 } },
  oliu:    { name: 'Ô liu',           icon: '🫒', cost: 10000, color: '#4e5a3a', on: ['pizza', 'pasta'],          like: { nn: 0.35, dk: 0.15, sv: -0.1 } },
  dua:     { name: 'Dứa',             icon: '🍍', cost: 6000,  color: '#f4d35e', on: ['pizza'],                   like: { sv: 0.35, gd: 0.1, nn: -0.3 } },
  otchuong:{ name: 'Ớt chuông',       icon: '🫑', cost: 5000,  color: '#6fbf5a', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.2, gd: 0.1 } },
  hanhtay: { name: 'Hành tây',        icon: '🧅', cost: 4000,  color: '#e7c6e8', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.1, lt: 0.1 } },
  phomai2: { name: 'Thêm phô mai',    icon: '🧀', cost: 15000, color: '#fbe6a8', on: ['pizza', 'pasta'],          like: { sv: 0.3, gd: 0.25, lt: -0.1 } },
  hungque: { name: 'Húng quế',        icon: '🌿', cost: 4000,  color: '#3f9a4a', on: ['pizza', 'pasta'],          like: { nn: 0.15, dk: 0.15 } },
  trung:   { name: 'Trứng ốp',        icon: '🍳', cost: 5000,  color: '#fff3c4', on: ['pizza', 'steak'],          like: { sv: 0.2, vp: 0.15 } },
  khoai:   { name: 'Khoai tây chiên', icon: '🍟', cost: 8000,  color: '#f2c14e', on: ['steak'],                   like: { sv: 0.3, gd: 0.3, nn: 0.1 } },
  sottieu: { name: 'Sốt tiêu đen',    icon: '🫙', cost: 10000, color: '#5b4636', on: ['steak'],                   like: { vp: 0.25, lt: 0.2, nn: 0.1 } },
  botoi:   { name: 'Bơ tỏi',          icon: '🧈', cost: 6000,  color: '#f6e7a5', on: ['steak', 'pasta'],          like: { nn: 0.2, dk: 0.2 } },
  mangtay: { name: 'Măng tây',        icon: '🥦', cost: 14000, color: '#7fb069', on: ['steak'],                   like: { nn: 0.3, lt: 0.2, sv: -0.15 } },
  ruou:    { name: 'Sốt rượu vang',   icon: '🍷', cost: 20000, color: '#7a2f45', on: ['steak'],                   like: { nn: 0.35, dk: 0.25, vp: 0.1 } },
  // --- thịt ---
  bo:      { name: 'Thịt bò thái',    icon: '🥩', cost: 30000, color: '#8c3b2e', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.25, vp: 0.2, gd: 0.1 } },
  bowagyu: { name: 'Bò Wagyu',        icon: '🥩', cost: 90000, color: '#b85c4e', shape: 'thit', on: ['pizza', 'steak'],          like: { nn: 0.4, dk: 0.3, sv: -0.2 } },
  cuu:     { name: 'Thịt cừu',        icon: '🐑', cost: 45000, color: '#a5584a', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.4, dk: 0.2, lt: -0.15 } },
  de:      { name: 'Thịt dê',         icon: '🐐', cost: 38000, color: '#93503f', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.25, lt: 0.15, nn: -0.1 } },
  heo:     { name: 'Thịt heo quay',   icon: '🐖', cost: 20000, color: '#d9906e', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { gd: 0.25, sv: 0.2, vp: 0.1 } },
  trau:    { name: 'Thịt trâu gác bếp',icon: '🐃', cost: 35000, color: '#5e2e24', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { dk: 0.3, vp: 0.15 } },
  vit:     { name: 'Ức vịt xông khói',icon: '🦆', cost: 32000, color: '#b9654f', shape: 'thit', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.3, lt: 0.1 } },
  pepperoni:{ name: 'Pepperoni',      icon: '🍕', cost: 16000, color: '#b8352a', shape: 'xucxich', on: ['pizza', 'pasta'],      like: { sv: 0.4, gd: 0.15, lt: -0.15 } },
  // --- cá ---
  cahoi:   { name: 'Cá hồi',          icon: '🐟', cost: 40000, color: '#f39a6b', shape: 'ca', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.3, lt: 0.25, vp: 0.15 } },
  ngu:     { name: 'Cá ngừ',          icon: '🐟', cost: 30000, color: '#c25a5a', shape: 'ca', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.2, nn: 0.2 } },
  catuyet: { name: 'Cá tuyết',        icon: '🐟', cost: 55000, color: '#f4efe6', shape: 'ca', on: ['pasta', 'steak'],          like: { nn: 0.35, lt: 0.3 } },
  cathu:   { name: 'Cá thu',          icon: '🐟', cost: 22000, color: '#9fb0b8', shape: 'ca', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.3, gd: 0.1, sv: -0.1 } },
  cabasa:  { name: 'Cá basa',         icon: '🐟', cost: 12000, color: '#f1e3d3', shape: 'ca', on: ['pizza', 'pasta', 'steak'], like: { gd: 0.2, sv: 0.15 } },
  cacom:   { name: 'Cá cơm (anchovy)',icon: '🐟', cost: 14000, color: '#8a7f78', shape: 'ca', on: ['pizza', 'pasta'],          like: { nn: 0.35, sv: -0.2, gd: -0.1 } },
  // --- tôm, hải sản ---
  tomsu:   { name: 'Tôm sú',          icon: '🦐', cost: 35000, color: '#ef8a5f', shape: 'tom', on: ['pizza', 'pasta', 'steak'], like: { dk: 0.35, gd: 0.2 } },
  tomhum:  { name: 'Tôm hùm',         icon: '🦞', cost: 120000,color: '#d8492f', shape: 'tom', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.45, dk: 0.4, sv: -0.25 } },
  tomcang: { name: 'Tôm càng xanh',   icon: '🦐', cost: 45000, color: '#f5a07e', shape: 'tom', on: ['pizza', 'pasta', 'steak'], like: { dk: 0.3, lt: 0.15 } },
  tomtit:  { name: 'Tôm nõn',         icon: '🦐', cost: 18000, color: '#fbb79a', shape: 'tom', on: ['pizza', 'pasta'],          like: { gd: 0.2, sv: 0.15 } },
  ngheu:   { name: 'Nghêu',           icon: '🐚', cost: 15000, color: '#e9d8c2', shape: 'oliu', on: ['pizza', 'pasta'],         like: { dk: 0.3, nn: 0.15 } },
  // --- rau củ, trái cây ---
  cachuabi:{ name: 'Cà chua bi',      icon: '🍅', cost: 5000,  color: '#e0463a', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.15, vp: 0.1 } },
  ngo:     { name: 'Bắp ngọt',        icon: '🌽', cost: 4000,  color: '#f6d743', shape: 'rac', on: ['pizza', 'pasta'],          like: { sv: 0.25, gd: 0.25, nn: -0.1 } },
  cuaithia:{ name: 'Cải bó xôi',      icon: '🥬', cost: 6000,  color: '#3e8e41', shape: 'hungque', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.25, vp: 0.1 } },
  cavang:  { name: 'Cà tím nướng',    icon: '🍆', cost: 7000,  color: '#6b3f7a', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.2, nn: 0.1 } },
  bi:      { name: 'Bí ngòi',         icon: '🥒', cost: 6000,  color: '#8fc46a', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.2, nn: 0.15 } },
  thom:    { name: 'Bơ (trái)',       icon: '🥑', cost: 15000, color: '#a8c66c', on: ['pizza', 'pasta'],          like: { vp: 0.2, nn: 0.15, lt: -0.1 } },
  nhokho:  { name: 'Nho khô',         icon: '🍇', cost: 8000,  color: '#5a2d4a', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { lt: 0.2, gd: 0.1, sv: -0.1 } },
  oc:      { name: 'Óc chó',          icon: '🌰', cost: 12000, color: '#a57442', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.2, lt: 0.2 } },
  ottuoi:  { name: 'Ớt tươi',         icon: '🌶️', cost: 3000,  color: '#d62f2f', shape: 'otchuong', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.2, sv: 0.15, lt: -0.2, nn: -0.1 } },
  // --- phô mai ---
  mozza:   { name: 'Mozzarella tươi', icon: '🧀', cost: 18000, color: '#fffaf0', shape: 'phomai2', on: ['pizza', 'pasta'],     like: { nn: 0.25, gd: 0.2 } },
  parmesan:{ name: 'Parmesan bào',    icon: '🧀', cost: 20000, color: '#f3de9a', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.3, vp: 0.15 } },
  xanh:    { name: 'Phô mai xanh',    icon: '🧀', cost: 25000, color: '#d9e2dc', shape: 'phomai2', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.35, sv: -0.25, gd: -0.15 } },
  // --- gia vị, rau thơm, sốt ---
  hanhla:  { name: 'Hành lá',         icon: '🌱', cost: 2000,  color: '#56b34d', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { gd: 0.15, lt: 0.15, dk: 0.1 } },
  toi:     { name: 'Tỏi phi',         icon: '🧄', cost: 3000,  color: '#e8c77a', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.15, gd: 0.1 } },
  tieu:    { name: 'Tiêu xay',        icon: '⚫', cost: 2000,  color: '#2b2522', shape: 'rac', on: ['pizza', 'pasta', 'steak'], like: { vp: 0.1, nn: 0.1 } },
  oregano: { name: 'Lá oregano',      icon: '🌿', cost: 3000,  color: '#5c7f3a', shape: 'rac', on: ['pizza', 'pasta'],          like: { nn: 0.2, dk: 0.1 } },
  hthao:   { name: 'Hương thảo',      icon: '🌿', cost: 4000,  color: '#4f7a4a', shape: 'hungque', on: ['steak', 'pasta'],     like: { nn: 0.25, lt: 0.1 } },
  ngogai:  { name: 'Ngò gai',         icon: '🌿', cost: 2000,  color: '#3fa34a', shape: 'hungque', on: ['pizza', 'pasta', 'steak'], like: { dk: 0.25, gd: 0.1, nn: -0.15 } },
  muoiot:  { name: 'Muối ớt Tây Ninh',icon: '🧂', cost: 3000,  color: '#e8785c', shape: 'rac', on: ['pizza', 'steak'],          like: { sv: 0.3, dk: 0.2, nn: -0.2 } },
  dauolive:{ name: 'Dầu ô liu',       icon: '🫗', cost: 6000,  color: '#c9b34a', shape: 'ruou', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.2, lt: 0.2 } },
  pesto:   { name: 'Sốt pesto',       icon: '🫙', cost: 12000, color: '#5f9b3f', shape: 'sottieu', on: ['pizza', 'pasta', 'steak'], like: { nn: 0.3, vp: 0.15 } },
  kem:     { name: 'Sốt kem nấm',     icon: '🥛', cost: 10000, color: '#f2ead9', shape: 'ruou', on: ['pasta', 'steak'],        like: { gd: 0.25, lt: 0.2, sv: 0.1 } },
  bbq:     { name: 'Sốt BBQ',         icon: '🍖', cost: 8000,  color: '#6e2e1f', shape: 'sottieu', on: ['pizza', 'steak'],     like: { sv: 0.3, gd: 0.15, nn: 0.1 } },
  matong:  { name: 'Mật ong',         icon: '🍯', cost: 9000,  color: '#e9a92b', shape: 'sottieu', on: ['pizza', 'steak'],     like: { gd: 0.2, lt: 0.15, vp: -0.05 } },
};
export const TOP_GROUPS = [
  ['Thịt', ['xucxich', 'pepperoni', 'bacon', 'ga', 'bo', 'bowagyu', 'cuu', 'de', 'heo', 'trau', 'vit']],
  ['Cá', ['cahoi', 'ngu', 'catuyet', 'cathu', 'cabasa', 'cacom']],
  ['Tôm & hải sản', ['tom', 'tomsu', 'tomhum', 'tomcang', 'tomtit', 'muc', 'ngheu']],
  ['Rau củ & trái cây', ['nam', 'oliu', 'dua', 'otchuong', 'hanhtay', 'cachuabi', 'ngo', 'cuaithia', 'cavang', 'bi', 'thom', 'mangtay', 'khoai', 'nhokho', 'oc', 'ottuoi', 'trung']],
  ['Phô mai', ['phomai2', 'mozza', 'parmesan', 'xanh']],
  ['Gia vị & sốt', ['hungque', 'hanhla', 'toi', 'tieu', 'oregano', 'hthao', 'ngogai', 'muoiot', 'dauolive', 'pesto', 'kem', 'bbq', 'matong', 'sottieu', 'botoi', 'ruou']],
];
export const MAX_TOPS = 99, MAX_RECIPES = 20;
export const RECIPE_FEE = 5e6;          // phí thử món, in thực đơn mới

// ---------- vệ sinh & thanh tra ----------
export const INSPECT_CHANCE = 0.22;     // mỗi ngày (từ ngày 3)
export const INSPECT_FINE = 15e6;

// ---------- giờ cao điểm theo khu phố xung quanh ----------
// Mỗi loại tòa nhà có các khung giờ người ra về đông (giờ, nhóm khách, độ đông)
export const RUSH = {
  office:   [{ from: 11.5, to: 13,   g: 'vp', k: 1.6, txt: 'Văn phòng nghỉ trưa' }, { from: 17, to: 18.5, g: 'vp', k: 2.2, txt: 'Văn phòng tan ca' }],
  school:   [{ from: 10.75, to: 11.75, g: 'sv', k: 1.6, txt: 'Học sinh tan học buổi sáng' }, { from: 16.5, to: 17.5, g: 'sv', k: 2.0, txt: 'Học sinh tan học chiều' }],
  uni:      [{ from: 11.5, to: 12.5, g: 'sv', k: 1.5, txt: 'Sinh viên nghỉ trưa' }, { from: 17, to: 18, g: 'sv', k: 1.7, txt: 'Sinh viên tan học' }],
  dorm:     [{ from: 18, to: 20, g: 'sv', k: 1.5, txt: 'Sinh viên ra ăn tối' }],
  apartment:[{ from: 18, to: 20, g: 'gd', k: 1.5, txt: 'Gia đình ra ăn tối' }],
  hotel:    [{ from: 19, to: 21, g: 'dk', k: 1.6, txt: 'Du khách đi ăn tối' }],
  mall:     [{ from: 18, to: 21, g: 'gd', k: 1.4, txt: 'Khách dạo TTTM' }],
  market:   [{ from: 7, to: 9, g: 'lt', k: 1.3, txt: 'Người đi chợ sáng' }],
  landmark: [{ from: 16, to: 20, g: 'nn', k: 1.5, txt: 'Khách tham quan' }],
  cinema:   [{ from: 19, to: 22, g: 'sv', k: 1.5, txt: 'Khán giả rạp phim' }],
  hospital: [{ from: 11, to: 12.5, g: 'lt', k: 1.3, txt: 'Người nhà bệnh nhân' }],
};

// ---------- bản đồ thành phố: chuỗi đối thủ & đất trống ----------
export const RIVAL_CHAINS = [
  { id: 'nhanhy', name: 'Pizza Nhanh Ý',  color: '#e05a47', style: 'giá rẻ, ra món nhanh' },
  { id: 'roma',   name: 'Roma Bistro',     color: '#6b8fd6', style: 'sang trọng, giá cao' },
  { id: 'steak',  name: 'Steak House 79',  color: '#8a5a3c', style: 'chuyên bít tết' },
  { id: 'mama',   name: 'Mama Pasta',      color: '#e0a03a', style: 'mì Ý gia đình' },
  { id: 'songgio', name: 'Pizza Sóng Gió',  color: '#3fa7b5', style: 'pizza đế dày, khuyến mãi liên tục' },
  { id: 'venezia', name: 'Venezia Phố',     color: '#9b6fc9', style: 'không gian lãng mạn, giá cao' },
  { id: 'moc',     name: 'Bếp Ý Mộc',       color: '#6aa36f', style: 'nguyên liệu sạch, món healthy' },
  { id: 'grill',   name: 'Grill 24h',       color: '#c7533a', style: 'nướng và bít tết, mở khuya' },
  { id: 'tihon',   name: 'Pasta Tí Hon',    color: '#e57fa6', style: 'phần nhỏ, giá sinh viên' },
  { id: 'duongpho',name: 'Pizza Đường Phố', color: '#d9a13a', style: 'bán mang đi, rẻ và nhanh' },
];
export const RIVAL_COUNT = { easy: 4, normal: 7, hard: 10 };
// mức độ "khôn" của đối thủ theo chế độ: hay hành động, lời nhiều, mở chi nhánh nhanh
export const RIVAL_AI = { easy: { act: 0.2, earn: 0.8, cash: 2.5e8 }, normal: { act: 0.35, earn: 1, cash: 3.5e8 }, hard: { act: 0.6, earn: 1.5, cash: 5e8 } };
export const BRANCH_COST = [3e8, 9e8];   // thuê mặt bằng + sửa sang: xa trung tâm → gần trung tâm
export const YARD_PRICE = 2.2e9;          // kho ngoài (đất trống trong thành phố)
export const CAP_YARD = 400;

// ---------- nhân viên có kỹ năng riêng ----------
export const SKILLS = { acc: 'Kế toán', idea: 'Sáng kiến', cook: 'Nấu ăn', serve: 'Phục vụ', lift: 'Khuân vác', clean: 'Dọn dẹp', drive: 'Lái xe', deal: 'Ngoại giao', mkt: 'Tiếp thị', speed: 'Tốc độ', health: 'Sức khỏe', resp: 'Trách nhiệm' };
export const ROLE_SKILLS = {
  chef: ['cook', 'speed', 'health', 'resp'], waiter: ['serve', 'speed', 'health', 'resp'], porter: ['lift', 'speed', 'health', 'resp'],
  cleaner: ['clean', 'speed', 'health', 'resp'], shipper: ['drive', 'speed', 'health', 'resp'], manager: ['deal', 'mkt', 'health', 'resp'], driver: ['drive', 'speed', 'health', 'resp'], assistant: ['acc', 'idea', 'health', 'resp'],
};
export const TRAIN_COST = 2e6;         // mỗi buổi đào tạo
export const TRAIN_GAIN = [4, 7];      // điểm tăng mỗi buổi (thang 100, mỗi bậc 20 điểm)
export const TRAITS_GOOD = ['Chăm chỉ', 'Vui vẻ', 'Cẩn thận', 'Nhanh nhẹn', 'Thật thà', 'Khéo tay', 'Hiếu học'];
export const TRAITS_BAD = ['Hay đi trễ', 'Nóng tính', 'Hay quên', 'Lười dọn', 'Nói nhiều', 'Hậu đậu'];
export const SURNAMES = ['Nguyễn', 'Trần', 'Lê', 'Phạm', 'Hoàng', 'Võ', 'Đặng', 'Bùi', 'Đỗ', 'Huỳnh', 'Ngô', 'Dương'];

// ---------- chi phí vận hành mỗi ngày (ước tính cho quán ~100 m² ở TP.HCM) ----------
export const COSTS = {
  elec: { name: 'Tiền điện', base: 180000, perServed: 2500 },
  water: { name: 'Tiền nước', base: 60000, perServed: 1200 },
  gas: { name: 'Gas bếp', base: 30000, perServed: 2000 },
  rent: { name: 'Mặt bằng (thuế đất, bảo trì)', rate: 0.00003 },
  trash: { name: 'Phí thu gom rác', base: 35000 },
  wifi: { name: 'Wifi, điện thoại', base: 15000 },
};
export const DISHWARE_COST = 8e6;      // thay nguyên bộ chén dĩa, ly, dao nĩa

// ---------- quảng cáo (cần thuê quản lý) ----------
export const ADS = {
  news: { name: 'Quảng cáo báo giấy',  icon: '📰', cost: 12e6, days: 3, k: 1.12, groups: { lt: 1.6, vp: 1.2 }, desc: 'Rẻ, hợp người lớn tuổi và dân văn phòng.' },
  web:  { name: 'Quảng cáo trên mạng', icon: '📱', cost: 25e6, days: 4, k: 1.25, groups: { sv: 1.5, vp: 1.3 }, desc: 'Sinh viên, dân văn phòng thấy nhiều nhất.' },
  tv:   { name: 'Quảng cáo truyền hình', icon: '📺', cost: 60e6, days: 5, k: 1.35, groups: { gd: 1.4, lt: 1.3 }, desc: 'Đắt nhưng ai cũng thấy, nhất là gia đình.' },
};
// TikToker hư cấu (không phải người thật). stars = độ nổi tiếng
export const TIKTOKERS = [
  { name: 'Bé Mon Ăn Gì', stars: 1, cost: 20e6, views: '15 nghìn' },
  { name: 'Tèo Đi Ăn', stars: 1, cost: 22e6, views: '20 nghìn' },
  { name: 'Chị Ba Review', stars: 2, cost: 30e6, views: '80 nghìn' },
  { name: 'Hội Mê Pizza', stars: 2, cost: 35e6, views: '120 nghìn' },
  { name: 'Anh Bếp Phố', stars: 3, cost: 50e6, views: '400 nghìn' },
  { name: 'Ăn Sập Sài Gòn', stars: 4, cost: 75e6, views: '1,2 triệu' },
  { name: 'Food Tour Cùng Mây', stars: 4, cost: 80e6, views: '1,5 triệu' },
  { name: 'Vua Ẩm Thực Vlog', stars: 5, cost: 100e6, views: '4 triệu' },
];

// ---------- nâng cấp quán ----------
export const LEVELS = {
  1: { name: 'Cấp 1 · Quán nhỏ', tables: 6 },
  2: { name: 'Cấp 2 · Quán rộng', cost: 9e8, tables: 10, desc: 'Xây thêm 10 m mặt tiền trên phần đất trống: khu ăn thêm 4 chỗ đặt bàn, bếp thêm lò nướng và bếp nấu, tủ lạnh chứa thêm 60 phần.' },
  3: { name: 'Cấp 3 · Nhà hàng cao cấp', cost: 2.2e9, tables: 14, desc: 'Phủ kín lô đất: thêm 4 chỗ đặt bàn, đèn chùm, bếp lớn hơn nữa, tủ lạnh thêm 60 phần. Khách sang chịu trả giá cao hơn.' },
};

// thuế hộ kinh doanh ăn uống: GTGT 3% + TNCN 1,5% trên doanh thu
export const TAX_RATE = 0.045;
// đề xuất của trợ lý: good = hay thật; eff: rep (uy tín), traffic (khách, theo ngày), cogs (giá vốn), beauty
export const SUGGESTIONS = [
  { t: 'Giảm 10% mì Ý giờ trưa để kéo dân văn phòng', cost: 5e6, good: true, eff: { traffic: 1.08, days: 5 } },
  { t: 'Đổi sang nhà cung cấp phô mai sỉ rẻ hơn 8%', cost: 3e6, good: true, eff: { cogs: 0.92, days: 14 } },
  { t: 'Làm thẻ tích điểm cho khách quen', cost: 12e6, good: true, eff: { rep: 4, traffic: 1.05, days: 10 } },
  { t: 'Đăng ký bán trên app giao đồ ăn', cost: 8e6, good: true, eff: { traffic: 1.1, days: 7 } },
  { t: 'Tổ chức đêm nhạc acoustic cuối tuần', cost: 10e6, good: true, eff: { rep: 3, traffic: 1.06, days: 4 } },
  { t: 'Đàm phán lại giá thịt bò với lò mổ', cost: 2e6, good: true, eff: { cogs: 0.95, days: 21 } },
  { t: 'Sơn cả quán màu đen cho "ngầu"', cost: 15e6, good: false, eff: { rep: -4 } },
  { t: 'Bán pizza nhân sầu riêng mắm tôm', cost: 4e6, good: false, eff: { rep: -5, traffic: 0.95, days: 3 } },
  { t: 'Cho nhân viên vừa phục vụ vừa hát karaoke', cost: 6e6, good: false, eff: { rep: -3 } },
  { t: 'Treo 50 cái đèn nháy LED khắp quán', cost: 9e6, good: false, eff: { rep: -2 } },
  { t: 'Mua máy làm pizza tự động bằng giọng nói', cost: 40e6, good: false, eff: { rep: -1 } },
  { t: 'Phát tờ rơi ở trường đại học gần đó', cost: 4e6, good: true, eff: { traffic: 1.07, days: 4 } },
];

// chợ lấy hàng: chợ mở cả ngày. Gần thì giao nhanh nhưng giá nhỉnh hơn; chợ đầu mối xa nhưng rẻ
export const MARKETS = {
  phuong:   { name: 'Chợ phường gần quán',    icon: '🧺', delay: 20, k: 1.06, desc: 'Gần nhất, xe chợ tới sau ~20 phút. Giá lẻ nhỉnh hơn.' },
  bachieu:  { name: 'Chợ Bà Chiểu',           icon: '🛒', delay: 40, k: 1.0,  desc: 'Chợ lớn, giá vừa phải, giao sau ~40 phút.' },
  binhdien: { name: 'Chợ đầu mối Bình Điền',  icon: '🚛', delay: 80, k: 0.88, desc: 'Chợ đầu mối xa, giá rẻ nhất nhưng giao lâu (~80 phút).' },
};
// biến động giá: lâu lâu có đợt tăng giá theo mùa, thời tiết
export const PRICE_EVENTS = [
  { ings: ['rau', 'cachua'], k: 1.35, days: 4, txt: 'Mưa bão miền Tây, rau củ và cà chua tăng giá' },
  { ings: ['thitbo'], k: 1.25, days: 6, txt: 'Thịt bò nhập khẩu tăng giá vì tỷ giá' },
  { ings: ['phomai'], k: 1.2, days: 5, txt: 'Phô mai nhập khẩu khan hàng' },
  { ings: ['bot', 'mi'], k: 1.15, days: 7, txt: 'Giá lúa mì thế giới tăng, bột và mì Ý đắt hơn' },
  { ings: ['rau', 'cachua'], k: 0.8, days: 4, txt: 'Rau củ được mùa, giá giảm' },
];
export const WH_EXPAND = { cost: 6e8, cap: 300, max: 3 };

// ---------- giang hồ ----------
export const THUG_HIRE = 25e6, THUG_CAUGHT = 0.3, THUG_FINE = 50e6;
// ---------- mặt bằng tầng trệt tòa nhà cao ----------
export const TOWER_RENT = 2e6;
export const GF_TENANTS = ['một tiệm cà phê chuỗi', 'một cửa hàng tiện lợi', 'một ngân hàng', 'một tiệm trà sữa', 'một shop thời trang', 'một nhà thuốc', 'một quán bánh mì', 'một phòng gym'];
export const QUEUE_PATIENCE = 25;   // phút chờ trên ghế băng trước khi bỏ về
export const SHIP_FEE = 60000;   // phí chợ chở hàng mỗi chuyến khi không có tài xế
// ---------- ngân hàng ----------
export const BANK = { name: 'Ngân hàng Sen Vàng', rateDay: 0.0015, minLimit: 2e9, assetPct: 0.6, steps: [5e8, 1e9, 2e9] };

// ---------- bếp tự đặt (dọc tường sau) ----------
export const KITCHEN = {
  oven:   { name: 'Lò nướng pizza', icon: '🔥', price: 35e6, station: 'oven',  fx: 'Nướng pizza. Mỗi lò cho thêm 1 đầu bếp nướng cùng lúc.' },
  stove:  { name: 'Bếp gas',        icon: '🍳', price: 18e6, station: 'stove', fx: 'Nấu mì Ý và các món nấu.' },
  grill:  { name: 'Bếp nướng than', icon: '🥩', price: 24e6, station: 'grill', fx: 'Nướng bít tết.' },
  fridge: { name: 'Tủ lạnh',        icon: '🧊', price: 15e6, fx: 'Giữ nguyên liệu tươi. Mỗi tủ thêm 60 phần chứa.' },
  sink:   { name: 'Bồn rửa chén',   icon: '🚰', price: 8e6,  fx: 'Rửa chén: chén dĩa bền hơn, quán sạch hơn.' },
  rack:   { name: 'Kệ chén dĩa',    icon: '🍽️', price: 6e6,  fx: 'Có chén dĩa sạch sẵn: ra món nhanh hơn 10%.' },
};
export const FRIDGE_CAP = 60;
// điều kiện tối thiểu để mở cửa (bảng hướng dẫn xây)
export const GUIDE = [
  { id: 'cook',   text: 'Ít nhất 1 chỗ nấu (lò pizza, bếp gas hoặc bếp nướng)' },
  { id: 'fridge', text: 'Ít nhất 1 tủ lạnh' },
  { id: 'rack',   text: 'Ít nhất 1 kệ chén dĩa' },
  { id: 'sink',   text: 'Ít nhất 1 bồn rửa chén' },
  { id: 'prep',   text: 'Ít nhất 1 quầy sơ chế (tab Quầy)' },
  { id: 'pass',   text: '1 quầy ra món (tab Quầy)' },
  { id: 'door',   text: 'Chọn chỗ đặt cửa ra vào' },
  { id: 'tables', text: 'Ít nhất 2 bàn ăn' },
];
export const DOOR_SPOTS = [6.9, 1.0, -4.2];
export const BENCH_PRICE = 6e6, BENCH_MAX = 4;
export const DOOR_PRICE = 5e6;

// ---------- tường, sàn và concept ----------
export const WALLS = {
  stripe:  { name: 'Sọc hồng pastel', price: 0,     beauty: 1, c: ['#f7c4b8', '#fde4dc'], pat: 'stripe' },
  concrete:{ name: 'Xám hiện đại',    price: 12e6,  beauty: 2, c: ['#e9e9ea', '#d5d7db'], pat: 'panel' },
  damask:  { name: 'Hoa văn cổ điển', price: 20e6,  beauty: 4, c: ['#8f3446', '#e9c98f'], pat: 'damask' },
  brick:   { name: 'Gạch thẻ đỏ',     price: 15e6,  beauty: 3, c: ['#c9674f', '#efe2d0'], pat: 'brick' },
  sea:     { name: 'Sọc xanh biển',   price: 10e6,  beauty: 2, c: ['#ffffff', '#8cc8ec'], pat: 'stripe' },
  garden:  { name: 'Lá xanh vườn',    price: 14e6,  beauty: 3, c: ['#dff1df', '#7cbf6a'], pat: 'leaf' },
  cream:   { name: 'Kem trơn',        price: 6e6,   beauty: 1, c: ['#fbf1e2', '#efe2cf'], pat: 'plain' },
};
export const FLOORS = {
  diamond: { name: 'Gạch hoa kem',    price: 0,     beauty: 1, c: ['#fbf1df', '#ead8bd', '#f5c9bf'], pat: 'diamond' },
  terrazzo:{ name: 'Đá mài terrazzo', price: 14e6,  beauty: 2, c: ['#eeeeec', '#9aa3ad', '#f2a99a'], pat: 'terrazzo' },
  herring: { name: 'Gỗ xương cá',     price: 22e6,  beauty: 4, c: ['#8a5a3b', '#a8714a', '#6e4630'], pat: 'herring' },
  plank:   { name: 'Sàn gỗ mộc',      price: 12e6,  beauty: 2, c: ['#d9a877', '#c99566', '#b98656'], pat: 'plank' },
  check:   { name: 'Caro xanh trắng', price: 10e6,  beauty: 2, c: ['#ffffff', '#7fb8e0'], pat: 'check' },
  stone:   { name: 'Gạch đất nung',   price: 12e6,  beauty: 2, c: ['#e7a383', '#d98c6c', '#f0b89c'], pat: 'tile' },
  marble:  { name: 'Đá cẩm thạch',    price: 30e6,  beauty: 5, c: ['#f7f5f2', '#cfc8c0'], pat: 'marble' },
};
// concept: 1 chạm đổi tường + sàn + bàn ghế cho đồng bộ (đồng bộ thì được thêm độ đẹp)
export const THEMES = {
  pastel:  { name: 'Pastel ngọt ngào', icon: '🌸', wall: 'stripe',   floor: 'diamond', t2: 'rose2',    t4: 'dot4',     decor: ['flower', 'cake', 'frame'] },
  modern:  { name: 'Hiện đại',         icon: '🏙️', wall: 'concrete', floor: 'terrazzo', t2: 'modern2', t4: 'modern4',  decor: ['lamp', 'plant', 'frame2'] },
  classic: { name: 'Cổ điển châu Âu',  icon: '🏛️', wall: 'damask',   floor: 'herring', t2: 'classic2', t4: 'classic4', decor: ['piano', 'wine', 'frame'] },
  rustic:  { name: 'Mộc mạc',          icon: '🪵', wall: 'brick',    floor: 'plank',   t2: 'wood2',    t4: 'square4',  decor: ['books', 'bigplant', 'rugbig'] },
  beach:   { name: 'Biển xanh',        icon: '🏖️', wall: 'sea',      floor: 'check',   t2: 'beach2',   t4: 'square4',  decor: ['bucket', 'plant2', 'rug'] },
  garden:  { name: 'Sân vườn',         icon: '🌿', wall: 'garden',   floor: 'stone',   t2: 'daisy2',   t4: 'flora4',   decor: ['fountain', 'bigplant', 'flower'] },
};
export const THEME_BONUS = 8;

// ---------- quầy ngăn bếp (người chơi tự đặt, tự chọn kiểu) ----------
export const COUNTERS = {
  prep:  { name: 'Quầy sơ chế',  icon: '🔪', price: 12e6, fx: 'Đầu bếp sơ chế, rải topping ở đây trước khi nấu. Nhiều quầy thì nhiều người làm cùng lúc.' },
  pass:  { name: 'Quầy ra món',  icon: '🛎️', price: 10e6, fx: 'Đầu bếp đặt món xong ở đây, phục vụ và shipper tới lấy. Cần đúng 1 quầy.' },
  plain: { name: 'Quầy ngăn',    icon: '🧱', price: 6e6,  fx: 'Ngăn bếp với khu ăn cho gọn gàng. Có chậu cây và hũ gia vị.' },
  bar:   { name: 'Quầy nước',    icon: '🥤', price: 40e6, fx: 'Pha cà phê, nước ép, soda. Mở bán nước uống, cần nhân viên pha chế.' },
};
export const COUNTER_STYLES = {
  mosaic: { name: 'Gạch mosaic xanh', front: '#4fb3e3', top: '#4fb3e3', price: 0 },
  pink:   { name: 'Hồng pastel',      front: '#f7c4c9', top: '#fbe3e6', pat: 'panel', price: 6e6 },
  mint:   { name: 'Xanh mint',        front: '#9fd8c3', top: '#e6f6ef', pat: 'panel', price: 6e6 },
  wood:   { name: 'Gỗ mộc',           front: '#c99566', top: '#9a6a45', pat: 'wood', price: 8e6 },
  marble: { name: 'Đá cẩm thạch',     front: '#f4f1ec', top: '#e9e4dc', pat: 'marble', price: 12e6, rough: 0.3 },
  brick:  { name: 'Gạch đỏ',          front: '#c9674f', top: '#3d3a3a', pat: 'brick', price: 8e6 },
  steel:  { name: 'Inox hiện đại',    front: '#c9ced3', top: '#2f3238', pat: 'steel', price: 10e6, metal: 0.5, rough: 0.35 },
};
