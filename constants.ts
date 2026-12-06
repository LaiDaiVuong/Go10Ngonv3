

import { Finger, KeyConfig, Lesson, PracticeText } from './types';

// Keyboard Layout (Simplified QWERTY mapping for visuals)
export const KEYBOARD_ROWS: KeyConfig[][] = [
  [
    { char: '`', shiftChar: '~', finger: Finger.LeftPinky },
    { char: '1', shiftChar: '!', finger: Finger.LeftPinky },
    { char: '2', shiftChar: '@', finger: Finger.LeftRing },
    { char: '3', shiftChar: '#', finger: Finger.LeftMiddle },
    { char: '4', shiftChar: '$', finger: Finger.LeftIndex },
    { char: '5', shiftChar: '%', finger: Finger.LeftIndex },
    { char: '6', shiftChar: '^', finger: Finger.RightIndex },
    { char: '7', shiftChar: '&', finger: Finger.RightIndex },
    { char: '8', shiftChar: '*', finger: Finger.RightMiddle },
    { char: '9', shiftChar: '(', finger: Finger.RightRing },
    { char: '0', shiftChar: ')', finger: Finger.RightPinky },
    { char: '-', shiftChar: '_', finger: Finger.RightPinky },
    { char: '=', shiftChar: '+', finger: Finger.RightPinky },
    { char: 'Backspace', finger: Finger.RightPinky, width: 2, code: 'Backspace' },
  ],
  [
    { char: 'Tab', finger: Finger.LeftPinky, width: 1.5, code: 'Tab' },
    { char: 'q', finger: Finger.LeftPinky },
    { char: 'w', finger: Finger.LeftRing },
    { char: 'e', finger: Finger.LeftMiddle },
    { char: 'r', finger: Finger.LeftIndex },
    { char: 't', finger: Finger.LeftIndex },
    { char: 'y', finger: Finger.RightIndex },
    { char: 'u', finger: Finger.RightIndex },
    { char: 'i', finger: Finger.RightMiddle },
    { char: 'o', finger: Finger.RightRing },
    { char: 'p', finger: Finger.RightPinky },
    { char: '[', shiftChar: '{', finger: Finger.RightPinky },
    { char: ']', shiftChar: '}', finger: Finger.RightPinky },
    { char: '\\', shiftChar: '|', finger: Finger.RightPinky },
  ],
  [
    { char: 'Caps', finger: Finger.LeftPinky, width: 1.8, code: 'CapsLock' },
    { char: 'a', finger: Finger.LeftPinky },
    { char: 's', finger: Finger.LeftRing },
    { char: 'd', finger: Finger.LeftMiddle },
    { char: 'f', finger: Finger.LeftIndex },
    { char: 'g', finger: Finger.LeftIndex },
    { char: 'h', finger: Finger.RightIndex },
    { char: 'j', finger: Finger.RightIndex },
    { char: 'k', finger: Finger.RightMiddle },
    { char: 'l', finger: Finger.RightRing },
    { char: ';', shiftChar: ':', finger: Finger.RightPinky },
    { char: "'", shiftChar: '"', finger: Finger.RightPinky },
    { char: 'Enter', finger: Finger.RightPinky, width: 2.2, code: 'Enter' },
  ],
  [
    { char: 'Shift', finger: Finger.LeftPinky, width: 2.4, code: 'ShiftLeft' },
    { char: 'z', finger: Finger.LeftPinky },
    { char: 'x', finger: Finger.LeftRing },
    { char: 'c', finger: Finger.LeftMiddle },
    { char: 'v', finger: Finger.LeftIndex },
    { char: 'b', finger: Finger.LeftIndex },
    { char: 'n', finger: Finger.RightIndex },
    { char: 'm', finger: Finger.RightIndex },
    { char: ',', shiftChar: '<', finger: Finger.RightMiddle },
    { char: '.', shiftChar: '>', finger: Finger.RightRing },
    { char: '/', shiftChar: '?', finger: Finger.RightPinky },
    { char: 'Shift', finger: Finger.RightPinky, width: 2.4, code: 'ShiftRight' },
  ],
  [
    { char: 'Space', finger: Finger.Thumb, width: 12, code: 'Space' },
  ]
];

export const FINGER_NAMES_VI: Record<Finger, string> = {
  [Finger.LeftPinky]: 'Ngón Út',
  [Finger.LeftRing]: 'Ngón Áp Út',
  [Finger.LeftMiddle]: 'Ngón Giữa',
  [Finger.LeftIndex]: 'Ngón Trỏ',
  [Finger.Thumb]: 'Ngón Cái',
  [Finger.RightIndex]: 'Ngón Trỏ',
  [Finger.RightMiddle]: 'Ngón Giữa',
  [Finger.RightRing]: 'Ngón Áp Út',
  [Finger.RightPinky]: 'Ngón Út',
};

export const LESSONS: Lesson[] = [
  // --- PHẦN 1: HÀNG CƠ SỞ ---
  {
    id: 'basic_home_1', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 1: Phím F và J', description: 'Ngón trỏ đặt tại hai phím có gai',
    content: 'f j f j f j f j ff jj fj jf ff jj fj jf', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_2', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 2: Ngón trỏ (F G H J)', description: 'Luyện ngón trỏ với các phím F, G, H, J',
    content: 'f g h j f g h j fg jh gh jg hf hg fh jh', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_3', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 3: Ngón giữa (D K)', description: 'Luyện ngón giữa với các phím D, K',
    content: 'd k d k d k d k dd kk dk kd dd kk dk kd', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_4', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 4: Tổng hợp ngón trỏ và giữa', description: 'F, J, D, K, G, H',
    content: 'fd jk df kj gh jg fh jh dk fd gj hg kj df', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_5', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 5: Ngón áp út (S L)', description: 'Luyện ngón áp út với các phím S, L',
    content: 's l s l s l s l ss ll sl ls ss ll sl ls', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_6', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 6: Ngón út (A ;)', description: 'Luyện ngón út với các phím A, ;',
    content: 'a ; a ; a ; a ; aa ;; a; ;a aa ;; a; ;a', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_7', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 7: Toàn bộ tay trái (A S D F G)', description: 'Luyện tập tay trái trên hàng cơ sở',
    content: 'a s d f g a s d f g f d s a ag af ad as fa da sa', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_8', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 8: Toàn bộ tay phải (H J K L ;)', description: 'Luyện tập tay phải trên hàng cơ sở',
    content: 'h j k l ; h j k l ; ; l k j h hl jk lh kh jh lj', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_9', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 9: Các phím đối xứng', description: 'Luyện tập tay trái và tay phải cùng lúc',
    content: 'af j; sd kl as l; df jk gf hj ga hl fa j; sa', difficulty: 'easy', category: 'basics'
  },
  {
    id: 'basic_home_10', groupId: 'hangcoso', groupTitle: '1. Hàng Cơ Sở',
    title: 'Bài 10: Tổng hợp hàng cơ sở', description: 'Gõ tất cả các phím trên hàng cơ sở',
    content: 'asdf jkl; asdfgh jkl; la da ga ha sa fa da la ga ha', difficulty: 'easy', category: 'basics'
  },

  // --- PHẦN 2: HÀNG TRÊN ---
  {
    id: 'basic_top_1', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 11: Phím R và U', description: 'Ngón trỏ vươn lên hàng trên',
    content: 'r u r u r u r u rr uu ru ur rr uu ru ur', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_2', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 12: Phím T và Y', description: 'Ngón trỏ vươn chéo lên hàng trên',
    content: 't y t y t y t y tt yy ty yt tt yy ty yt', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_3', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 13: Phím E và I', description: 'Ngón giữa vươn lên hàng trên',
    content: 'e i e i e i e i ee ii ei ie ee ii ei ie', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_4', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 14: Phím W và O', description: 'Ngón áp út vươn lên hàng trên',
    content: 'w o w o w o w o ww oo wo ow ww oo wo ow', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_5', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 15: Phím Q và P', description: 'Ngón út vươn lên hàng trên',
    content: 'q p q p q p q p qq pp qp pq qq pp qp pq', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_6', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 16: Tay trái hàng trên (Q W E R T)', description: 'Vươn ngón tay trái lên hàng phím trên',
    content: 'q w e r t q w e r t te re we qe tr ew wq', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_7', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 17: Tay phải hàng trên (Y U I O P)', description: 'Vươn ngón tay phải lên hàng phím trên',
    content: 'y u i o p y u i o p yu io op ui uy oy ip', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_8', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 18: Kết hợp hàng trên', description: 'Kết hợp các phím hàng trên với nhau',
    content: 'qw er ty ui op po iu yt re wq qe ry uo pi wu', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_9', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 19: Kết hợp trên và cơ sở', description: 'Gõ xen kẽ hàng trên và hàng cơ sở',
    content: 'fr ju de ki sw lo aq p; gt hy aq sw de fr gt', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_top_10', groupId: 'hangtren', groupTitle: '2. Hàng Trên',
    title: 'Bài 20: Tổng hợp hàng trên', description: 'Ôn tập toàn bộ phím hàng trên',
    content: 'ty ei wo qp tieu yeu que qua to te ti tu ta tuy', difficulty: 'medium', category: 'basics'
  },

  // --- PHẦN 3: HÀNG DƯỚI ---
  {
    id: 'basic_bot_1', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 21: Phím V và M', description: 'Ngón trỏ gập xuống hàng dưới',
    content: 'v m v m v m v m vv mm vm mv vv mm vm mv', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_2', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 22: Phím B và N', description: 'Ngón trỏ gập chéo xuống hàng dưới',
    content: 'b n b n b n b n bb nn bn nb bb nn bn nb', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_3', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 23: Phím C và ,', description: 'Ngón giữa gập xuống hàng dưới',
    content: 'c , c , c , c , cc ,, c, ,c cc ,, c, ,c', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_4', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 24: Phím X và .', description: 'Ngón áp út gập xuống hàng dưới',
    content: 'x . x . x . x . xx .. x. .x xx .. x. .x', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_5', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 25: Phím Z và /', description: 'Ngón út gập xuống hàng dưới',
    content: 'z / z / z / z / zz // z/ /z zz // z/ /z', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_6', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 26: Tay trái hàng dưới (Z X C V B)', description: 'Gập ngón tay trái xuống hàng phím dưới',
    content: 'z x c v b z x c v b za xa ca va ba vc xz', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_7', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 27: Tay phải hàng dưới (N M , . /)', description: 'Gập ngón tay phải xuống hàng phím dưới',
    content: 'n m , . / n m , . / na ma am an mn nm', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_8', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 28: Kết hợp hàng dưới', description: 'Gõ các phím hàng dưới xen kẽ',
    content: 'zv xm c, v. b/ b, v. c/ x, z. m, n/ b, v. c,', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_9', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 29: Kết hợp dưới và cơ sở', description: 'Gõ xen kẽ hàng dưới và hàng cơ sở',
    content: 'fv jm dc k, sx l. az ;/ gb hn fv dc sx az gb', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_bot_10', groupId: 'hangduoi', groupTitle: '3. Hàng Dưới',
    title: 'Bài 30: Tổng hợp các hàng', description: 'Luyện tập các từ ghép đơn giản sử dụng 3 hàng',
    content: 'con meo nam ngu xem phim ba me em be xe dap bay', difficulty: 'medium', category: 'basics'
  },

  // --- PHẦN 4: HÀNG PHÍM SỐ ---
  {
    id: 'basic_num_1', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 31: Phím 4 và 7', description: 'Ngón trỏ vươn lên hàng phím số',
    content: '4 7 4 7 4 7 4 7 44 77 47 74 44 77 47 74', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_2', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 32: Phím 5 và 6', description: 'Ngón trỏ vươn chéo lên hàng phím số',
    content: '5 6 5 6 5 6 5 6 55 66 56 65 55 66 56 65', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_3', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 33: Phím 3 và 8', description: 'Ngón giữa vươn lên hàng phím số',
    content: '3 8 3 8 3 8 3 8 33 88 38 83 33 88 38 83', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_4', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 34: Phím 2 và 9', description: 'Ngón áp út vươn lên hàng phím số',
    content: '2 9 2 9 2 9 2 9 22 99 29 92 22 99 29 92', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_5', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 35: Phím 1 và 0', description: 'Ngón út vươn lên hàng phím số',
    content: '1 0 1 0 1 0 1 0 11 00 10 01 11 00 10 01', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_6', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 36: Tay trái (1 2 3 4 5)', description: 'Luyện tập tay trái trên hàng phím số',
    content: '1 2 3 4 5 1 2 3 4 5 54 32 12 34 45 23 15 41 35', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_7', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 37: Tay phải (6 7 8 9 0)', description: 'Luyện tập tay phải trên hàng phím số',
    content: '6 7 8 9 0 6 7 8 9 0 09 87 67 89 90 78 60 96 80', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_8', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 38: Số đối xứng', description: 'Gõ các cặp số đối xứng hai tay',
    content: '10 29 38 47 56 01 92 83 74 65 19 28 37 46 50', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_9', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 39: Dãy số ngắn', description: 'Gõ các cụm số liên tiếp',
    content: '123 456 789 012 345 678 901 246 135 802 975', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'basic_num_10', groupId: 'hangso', groupTitle: '4. Hàng Phím Số',
    title: 'Bài 40: Tổng hợp hàng số', description: 'Ôn tập toàn bộ các phím từ 0 đến 9',
    content: '1945 1975 2025 2026 0912 3456 7890 12345 67890', difficulty: 'hard', category: 'basics'
  },

  // --- PHẦN 5: KÝ TỰ ĐẶC BIỆT ---
  {
    id: 'sym_1', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 41: Phím - và =', description: 'Luyện phím dấu trừ và dấu bằng',
    content: '- = - = - = - = -- == -= =- -- == -= =-', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_2', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 42: Phím _ và +', description: 'Kết hợp Shift với phím gạch dưới và dấu cộng',
    content: '_ + _ + _ + _ + __ ++ _+ +_ -_ =+ _- +=', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_3', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 43: Phím ! @ #', description: 'Luyện các ký tự đặc biệt bên tay trái',
    content: '! @ # ! @ # !! @@ ## !@ @# #! !# @# !@', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_4', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 44: Phím $ % ^', description: 'Luyện các ký tự đặc biệt ngón trỏ',
    content: '$ % ^ $ % ^ $$ %% ^^ $% %^ ^$ $^ %$ ^%', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_5', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 45: Phím & * ( )', description: 'Luyện các ký tự đặc biệt bên tay phải',
    content: '& * ( ) & * ( ) && ** () )( &* (* )& ()', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_6', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 46: Phím [ ] { }', description: 'Luyện cặp dấu ngoặc vuông và ngoặc nhọn',
    content: '[ ] { } [ ] { } [] {} [{ }] [] {} [{ }]', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_7', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 47: Phím : ; " \'', description: 'Luyện dấu hai chấm, chấm phẩy và ngoặc kép',
    content: '; : \' " ; : \' " ;: \'" :; "\' ;\' :" :; \'"', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_8', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 48: Phím < > ? \\ |', description: 'Luyện dấu so sánh, hỏi chấm và gạch chéo',
    content: '< > ? \\ | < > ? \\ | <> ?\\ \\| <? >| \\? <>', difficulty: 'hard', category: 'basics'
  },
  {
    id: 'sym_9', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 49: Phím ` và ~', description: 'Luyện phím dấu huyền ngược và dấu ngã',
    content: '` ~ ` ~ ` ~ ` ~ `` ~~ `~ ~` `~ ~` `` ~~', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'sym_10', groupId: 'kytudacbiet', groupTitle: '5. Ký Tự Đặc Biệt',
    title: 'Bài 50: Tổng hợp ký tự đặc biệt', description: 'Ôn tập kết hợp các ký tự đặc biệt thông dụng',
    content: 'a+b=c 10-5=5 [x] {y} (100%) #1 @vn $50 !? <ok>', difficulty: 'hard', category: 'basics'
  },

  // --- PHẦN 6: LUYỆN DẤU TIẾNG VIỆT ---
  {
    id: 'dau1', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 51: Dấu Sắc', description: 'Gõ phím S/1 để thêm dấu sắc',
    content: 'ca cá ma má na ná ta tá ba bá da dá ga gá', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau2', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 52: Dấu Huyền', description: 'Gõ phím F/2 để thêm dấu huyền',
    content: 'ca cà ma mà na nà ta tà ba bà da dà ga gà', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau3', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 53: Sắc và Huyền', description: 'Kết hợp dấu sắc và dấu huyền',
    content: 'cá cà má mà ná nà tá tà bá bà dá dà gá gà', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau4', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 54: Dấu Hỏi', description: 'Gõ phím R/3 để thêm dấu hỏi',
    content: 'ca cả ma mả na nả ta tả ba bả da dả ga gả', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau5', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 55: Dấu Ngã', description: 'Gõ phím X/4 để thêm dấu ngã',
    content: 'ca cã ma mã na nã ta tã ba bã da dã ga gã', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau6', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 56: Dấu Nặng', description: 'Gõ phím J/5 để thêm dấu nặng',
    content: 'ca cạ ma mạ na nạ ta tạ ba bạ da dạ ga gạ', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau7', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 57: Hỏi, Ngã, Nặng', description: 'Kết hợp các dấu hỏi, ngã, nặng',
    content: 'cả cã cạ mả mã mạ nả nã nạ tả tã tạ bả bã bạ', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau8', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 58: Chữ Â, Ê, Ô', description: 'Gõ AA/6, EE/6, OO/6',
    content: 'a â e ê o ô ca câu me mê to tô ba bâu la lê', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau9', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 59: Chữ Ă, Ơ, Ư, Đ', description: 'Gõ AW/8, OW/7, UW/7, DD/9',
    content: 'a ă o ơ u ư d đ na năm ca cơ thu thư da đi', difficulty: 'medium', category: 'basics'
  },
  {
    id: 'dau10', groupId: 'dau', groupTitle: '6. Luyện Dấu',
    title: 'Bài 60: Tổng hợp Dấu', description: 'Luyện tập các dấu thanh và chữ cái đặc biệt',
    content: 'cá mập đi chơi mùa thu mây trôi nước chảy cá lội', difficulty: 'medium', category: 'basics'
  },

  // --- PHẦN 7: VĂN BẢN CÓ DẤU ---
  {
    id: 'vb1', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 61: Công Cha', description: 'Ứng dụng dấu vào câu',
    content: 'công cha như núi thái sơn\nnghĩa mẹ như nước trong nguồn chảy ra', difficulty: 'medium', category: 'sentences'
  },
  {
    id: 'vb2', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 62: Con Mèo', description: 'Luyện tập tổng hợp',
    content: 'con mèo mà trèo cây cau\nhỏi thăm chú chuột đi đâu vắng nhà', difficulty: 'hard', category: 'sentences'
  },
  {
    id: 'vb3', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 63: Rùa và Thỏ', description: 'Đoạn văn dài',
    content: 'ngày xưa có một chú rùa và một chú thỏ\nthỏ chê rùa chậm chạp\nrùa quyết tâm chạy đua với thỏ', difficulty: 'hard', category: 'sentences'
  },
  {
    id: 'vb4', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 64: Thầy Bói Xem Voi', description: 'Đoạn văn ngắn vui nhộn',
    content: 'năm ông thầy bói mù rủ nhau đi xem voi\nmỗi ông sờ một bộ phận của con voi\nông thì bảo voi như cái quạt\nông thì bảo voi như cái cột đình', difficulty: 'medium', category: 'sentences'
  },
  {
    id: 'vb5', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 65: Ếch Ngồi Đáy Giếng', description: 'Bài học về sự khiêm tốn',
    content: 'có một chú ếch sống lâu ngày trong một cái giếng nọ\nxung quanh nó chỉ có vài con nhái cua ốc bé nhỏ\nhằng ngày nó cất tiếng kêu ồm ộp làm vang động cả giếng', difficulty: 'medium', category: 'sentences'
  },
  {
    id: 'vb6', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 66: Hạt Gạo Làng Ta', description: 'Thơ Trần Đăng Khoa',
    content: 'hạt gạo làng ta\ncó vị phù sa\ncủa sông kinh thầy\ncó hương sen thơm\ntrong hồ nước đầy', difficulty: 'medium', category: 'sentences'
  },
  {
    id: 'vb7', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 67: Chú Ếch Con', description: 'Bài hát quen thuộc',
    content: 'kìa chú là chú ếch con\ncó hai là hai mắt tròn\nchú ngồi học bài một mình\nbên hố bom kề vườn xoan', difficulty: 'easy', category: 'sentences'
  },
  {
    id: 'vb8', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 68: Mèo Con Đi Học', description: 'Thơ vui cho bé',
    content: 'hôm nay trời nắng chang chang\nmèo con đi học chẳng mang thứ gì\nchỉ mang một cái bút chì\nvà mang một mẩu bánh mì con con', difficulty: 'easy', category: 'sentences'
  },
  {
    id: 'vb9', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 69: Cáo Và Quạ', description: 'Truyện ngụ ngôn',
    content: 'một con quạ ngậm miếng thịt đậu trên cành cây\ncáo già tinh ranh lừa quạ cất tiếng hát\nquạ há mỏ làm rơi miếng thịt vào miệng cáo', difficulty: 'medium', category: 'sentences'
  },
  {
    id: 'vb10', groupId: 'codau', groupTitle: '7. Văn Bản Có Dấu',
    title: 'Bài 70: Quê Hương', description: 'Thơ Đỗ Trung Quân',
    content: 'quê hương là chùm khế ngọt\ncho con trèo hái mỗi ngày\nquê hương là đường đi học\ncon về rợp bướm vàng bay', difficulty: 'medium', category: 'sentences'
  }
];

export const TELEX_RULES = [
  { key: 's', effect: 'Dấu sắc (á)' },
  { key: 'f', effect: 'Dấu huyền (à)' },
  { key: 'r', effect: 'Dấu hỏi (ả)' },
  { key: 'x', effect: 'Dấu ngã (ã)' },
  { key: 'j', effect: 'Dấu nặng (ạ)' },
  { key: 'aa', effect: 'Â (âm)' },
  { key: 'aw', effect: 'Ă (ăn)' },
  { key: 'ee', effect: 'Ê (êm)' },
  { key: 'oo', effect: 'Ô (ôm)' },
  { key: 'ow', effect: 'Ơ (ơn)' },
  { key: 'dd', effect: 'Đ (đất)' },
  { key: 'uw', effect: 'Ư (ư)' },
];

export const VNI_RULES = [
  { key: '1', effect: 'Sắc (á)' },
  { key: '2', effect: 'Huyền (à)' },
  { key: '3', effect: 'Hỏi (ả)' },
  { key: '4', effect: 'Ngã (ã)' },
  { key: '5', effect: 'Nặng (ạ)' },
  { key: '6', effect: 'Ô, Â' },
  { key: '7', effect: 'Ơ, Ư' },
  { key: '8', effect: 'Ă' },
  { key: '9', effect: 'Đ' },
  { key: '0', effect: 'Xóa dấu' },
];

// Tiếng Việt không dấu danh cho trò chơi
export const GAME_WORDS = [
  "con", "meo", "cho", "ga", "vit", "heo", "bo", "trau", "ngua", "de",
  "cam", "tao", "xoai", "mit", "dua", "le", "man", "dao", "chanh",
  "ba", "me", "anh", "chi", "em", "ong", "ba", "co", "di", "chu", "bac",
  "nha", "cua", "ban", "ghe", "den", "sach", "vo", "but", "thuoc", "cap",
  "di", "hoc", "vui", "choi", "an", "ngu", "hat", "mua", "ve", "chay",
  "may", "tinh", "chuot", "phim", "loa", "man", "hinh", "dien", "thoai",
  "mua", "nang", "gio", "may", "sao", "trang", "dat", "nuoc", "lua", "khi"
];


// Văn bản dài cho chế độ Luyện Tập
export const PRACTICE_TEXTS: PracticeText[] = [
    // --- VĂN HỌC & TRUYỆN NGẮN ---
    {
        id: "van-hoc-1",
        title: "Tuyên ngôn Độc lập",
        category: "Văn Học Kinh Điển",
        author: "Hồ Chí Minh",
        difficulty: "medium",
        description: "Lời mở đầu bất hủ về quyền tự do, bình đẳng của các dân tộc trên toàn thế giới.",
        content: "Hỡi đồng bào cả nước! Tất cả mọi người đều sinh ra có quyền bình đẳng. Tạo hóa cho họ những quyền không ai có thể xâm phạm được; trong những quyền ấy, có quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc. Lời bất hủ ấy ở trong bản Tuyên ngôn Độc lập năm 1776 của nước Mỹ. Suy rộng ra, câu ấy có ý nghĩa là: tất cả các dân tộc trên thế giới đều sinh ra bình đẳng, dân tộc nào cũng có quyền sống, quyền sung sướng và quyền tự do."
    },
    {
        id: "van-hoc-2",
        title: "Dế Mèn Phiêu Lưu Ký",
        category: "Văn Học Kinh Điển",
        author: "Tô Hoài",
        difficulty: "easy",
        description: "Bài học về tính tự lập từ thuở nhỏ của chàng Dế Mèn.",
        content: "Tôi sống độc lập từ thuở bé. Ấy là tục lệ lâu đời trong họ nhà dế chúng tôi. Vả lại, mẹ thường bảo chúng tôi rằng: Phải như thế để các con biết kiếm ăn một mình cho quen đi. Con cái mà cứ nhong nhong ăn bám vào bố mẹ thì chỉ sinh ra tính ỷ lại, xấu lắm, rồi ra đời không làm nên trò trống gì đâu. Bởi thế, lứa sinh nào cũng vậy, đẻ xong là mẹ đem vứt ra một góc cỏ nào đấy."
    },
    {
        id: "van-hoc-3",
        title: "Tôi Đi Học",
        category: "Văn Học Kinh Điển",
        author: "Thanh Tịnh",
        difficulty: "easy",
        description: "Kỷ niệm ngày đầu tiên cắp sách tới trường đầy bâng khuâng xao xuyến.",
        content: "Hằng năm cứ vào cuối thu, lá ngoài đường rụng nhiều và trên không có những đám mây bàng bạc, lòng tôi lại nao nức những kỷ niệm mơn man của buổi tựu trường. Tôi quên thế nào được những cảm giác trong sáng ấy nảy nở trong lòng tôi như mấy cành hoa tươi mỉm cười giữa bầu trời quang đãng. Buổi mai hôm ấy, một buổi mai đầy sương thu và gió lạnh, mẹ tôi âu yếm nắm tay tôi dẫn đi trên con đường làng dài và hẹp."
    },
    {
        id: "van-hoc-4",
        title: "Gió Lạnh Đầu Mùa",
        category: "Văn Học Kinh Điển",
        author: "Thạch Lam",
        difficulty: "medium",
        description: "Tình cảm ấm áp, sẻ chia giữa những đứa trẻ trong ngày gió lạnh đầu mùa.",
        content: "Buổi sáng hôm nay, mùa đông đột nhiên đến, không báo trước. Vừa mới ngày hôm qua giời hãy còn nắng ấm và hanh, cái nắng về cuối tháng mười làm nứt nẻ đất ruộng và làm giòn khô những chiếc lá rơi. Sơn thức dậy giật mình vì thấy giời rét, chàng nằm cuộn tròn trong chiếc chăn bông ấm áp, nhìn ra ngoài sân thấy gió thổi vi vu, lá bàng rơi lác đác."
    },
    {
        id: "van-hoc-5",
        title: "Lặng Lẽ Sa Pa",
        category: "Văn Học Kinh Điển",
        author: "Nguyễn Thành Long",
        difficulty: "medium",
        description: "Vẻ đẹp cống hiến âm thầm của anh thanh niên làm công tác khí tượng trên đỉnh Yên Sơn.",
        content: "Hồi chưa vào nghề, những đêm làm việc, chung quanh chỉ có gió với mây mù, thấy cô độc lắm. Nhưng từ ngày biết công việc của mình gắn liền với máy bay, với mùa màng của bà con dưới xuôi, tôi thấy mình không còn cô độc nữa. Mình sinh ra là gì, mình đẻ ở đâu, mình vì ai mà làm việc? Khi ta làm việc, ta với công việc là đôi, sao gọi là một mình được?"
    },
    {
        id: "van-hoc-6",
        title: "Lão Hạc",
        category: "Văn Học Kinh Điển",
        author: "Nam Cao",
        difficulty: "hard",
        description: "Tình thương con sâu nặng và lòng tự trọng cao đẹp của người nông dân nghèo.",
        content: "Lão Hạc thổi cái mồi thuốc lào, rít một hơi dài rồi thở khói ra đằng mũi. Lão gật gù bảo: Con người ta sống ở đời, có cái lòng tự trọng là quý nhất đấy ông giáo ạ. Cậu Vàng đi rồi, tôi thương nó thắt ruột, nhưng tôi cũng không thể để mình làm gánh nặng cho ai. Số tiền bán chó với mảnh vườn này, tôi gửi ông giáo giữ hộ để dành cho thằng con trai tôi mai sau."
    },
    {
        id: "van-hoc-7",
        title: "Chiếc Lược Ngà",
        category: "Văn Học Kinh Điển",
        author: "Nguyễn Quang Sáng",
        difficulty: "medium",
        description: "Tình cha con thiêng liêng, bất diệt trong những năm tháng chiến tranh khốc liệt.",
        content: "Trong những ngày ở căn cứ rừng sâu, anh Sáu dồn hết tâm trí vào việc làm cây lược bằng ngà voi cho con gái. Anh cẩn thận mài từng chiếc răng lược, khắc lên sống lưng dòng chữ nhỏ: Yêu nhớ tặng Thu con của ba. Cây lược chưa kịp trao tận tay con thì anh đã hy sinh, nhưng tình cha con sâu đậm ấy vẫn sống mãi cùng thời gian."
    },

    // --- THƠ CA & DANH TÁC ---
    {
        id: "tho-ca-1",
        title: "Đất Nước",
        category: "Thơ Ca & Danh Tác",
        author: "Nguyễn Đình Thi",
        difficulty: "easy",
        description: "Khúc ca thu Hà Nội hào hùng và niềm tự hào về đất nước quật khởi.",
        content: "Sáng mát trong như sáng năm xưa\nGió thổi mùa thu hương cốm mới\nTôi nhớ những ngày thu đã xa\nSáng chớm lạnh trong lòng Hà Nội\nNhững phố dài xao xác hơi may\nNgười ra đi đầu không ngoảnh lại\nSau lưng thềm nắng lá rơi đầy."
    },
    {
        id: "tho-ca-2",
        title: "Đoàn Thuyền Đánh Cá",
        category: "Thơ Ca & Danh Tác",
        author: "Huy Cận",
        difficulty: "medium",
        description: "Bức tranh lao động rộn rã, tráng lệ trên vùng biển quê hương.",
        content: "Mặt trời xuống biển như hòn lửa\nSóng đã cài then, đêm sập cửa\nĐoàn thuyền đánh cá lại ra khơi\nCâu hát căng buồm cùng gió khơi\nHát rằng: cá bạc biển Đông lặng\nCá thu biển Đông như đoàn thoi\nĐêm ngày dệt biển muôn luồng sáng\nĐến dệt lưới ta, đoàn cá ơi!"
    },
    {
        id: "tho-ca-3",
        title: "Mùa Xuân Nho Nhỏ",
        category: "Thơ Ca & Danh Tác",
        author: "Thanh Hải",
        difficulty: "easy",
        description: "Khát vọng cống hiến một mùa xuân nho nhỏ vào mùa xuân lớn của đất nước.",
        content: "Mọc giữa dòng sông xanh\nMột bông hoa tím biếc\nƠi con chim chiền chiện\nHót chi mà vang trời\nTừng giọt long lanh rơi\nTôi đưa tay tôi hứng\nMùa xuân người cầm súng\nLộc giắt đầy trên lưng\nMùa xuân người ra đồng\nLộc trải dài nương mạ."
    },
    {
        id: "tho-ca-4",
        title: "Bài Thơ Về Tiểu Đội Xe Không Kính",
        category: "Thơ Ca & Danh Tác",
        author: "Phạm Tiến Duật",
        difficulty: "medium",
        description: "Tinh thần lạc quan, hiên ngang của những người lính lái xe Trường Sơn.",
        content: "Không có kính không phải vì xe không có kính\nBom giật, bom rung kính vỡ đi rồi\nUng dung buồng lái ta ngồi\nNhìn đất, nhìn trời, nhìn thẳng\nNhìn thấy gió vào xoa mắt đắng\nNhìn thấy con đường chạy thẳng vào tim\nThấy sao trời và đột ngột cánh chim\nNhư sa, như ùa vào buồng lái."
    },
    {
        id: "tho-ca-5",
        title: "Việt Bắc",
        category: "Thơ Ca & Danh Tác",
        author: "Tố Hữu",
        difficulty: "medium",
        description: "Nỗi nhớ tha thiết nghĩa tình đồng bào chiến khu Việt Bắc kháng chiến.",
        content: "Mình về mình có nhớ ta\nMười lăm năm ấy thiết tha mặn nồng\nMình về mình có nhớ không\nNhìn cây nhớ núi, nhìn sông nhớ nguồn\nRừng xanh hoa chuối đỏ tươi\nĐèo cao nắng ánh dao gài thắt lưng\nNgày xuân mơ nở trắng rừng\nNhớ người đan nón chuốt từng sợi giang."
    },
    {
        id: "tho-ca-6",
        title: "Tây Tiến",
        category: "Thơ Ca & Danh Tác",
        author: "Quang Dũng",
        difficulty: "hard",
        description: "Bức tượng đài bi tráng về người lính Tây Tiến hào hoa giữa núi rừng Tây Bắc.",
        content: "Sông Mã xa rồi Tây Tiến ơi!\nNhớ về rừng núi nhớ chơi vơi\nSài Khao sương lấp đoàn quân mỏi\nMường Lát hoa về trong đêm hơi\nDốc lên khúc khuỷu dốc thăm thẳm\nHeo hút cồn mây súng ngửi trời\nNgàn thước lên cao ngàn thước xuống\nNhà ai Pha Luông mưa xa khơi."
    },

    // --- THIÊN NHIÊN & QUÊ HƯƠNG ---
    {
        id: "que-huong-1",
        title: "Hà Nội Ba Mươi Sáu Phố Phường",
        category: "Thiên Nhiên & Quê Hương",
        author: "Thạch Lam",
        difficulty: "medium",
        description: "Nét thanh lịch, cổ kính và hương vị ẩm thực tinh tế của đất kinh kỳ.",
        content: "Hà Nội có ba mươi sáu phố phường, mỗi con phố mang một nét duyên thầm riêng biệt. Người Hà Nội yêu sự thanh lịch, quý cái tinh tế trong từng nếp sống, chén trà, bát phở sớm. Mùa thu Hà Nội ngào ngạt hương hoa sữa, gió heo may mang theo hơi lạnh đầu mùa thổi qua những mái ngói rêu phong, làm bừng lên nỗi nhớ quê hương da diết."
    },
    {
        id: "que-huong-2",
        title: "Kỳ Quan Vịnh Hạ Long",
        category: "Thiên Nhiên & Quê Hương",
        author: "Khám Phá Di Sản",
        difficulty: "medium",
        description: "Bức tranh thủy mặc khổng lồ với hàng nghìn đảo đá vôi nhấp nhô trên làn nước xanh ngọc.",
        content: "Vịnh Hạ Long là một kiệt tác thiên nhiên kỳ vĩ được UNESCO công nhận là di sản thế giới. Hàng ngàn hòn đảo đá vôi muôn hình vạn trạng nhấp nhô trên mặt biển xanh màu ngọc bích tạo nên một khung cảnh huyền ảo như chốn bồng lai tiên cảnh. Khi bình minh lên, những tia nắng vàng rực rỡ len lỏi qua từng khe đá, phản chiếu lung linh xuống mặt vịn phẳng lặng."
    },
    {
        id: "que-huong-3",
        title: "Cố Đô Huế Mộng Mơ",
        category: "Thiên Nhiên & Quê Hương",
        author: "Đất Nước Ngàn Năm",
        difficulty: "medium",
        description: "Vẻ đẹp trầm mặc của dòng sông Hương và những lăng tẩm hoàng thành cổ kính.",
        content: "Cố đô Huế nép mình bên dòng sông Hương thơ mộng, mang vẻ đẹp trầm mặc, cổ kính và sâu lắng. Những mái ngói rêu phong của Đại Nội, tiếng chuông chùa Thiên Mụ ngân vang trong chiều tà cùng làn điệu ca Huế êm ả trên sông tạo nên một bức tranh văn hóa độc đáo. Con người xứ Huế dịu dàng, mến khách với tà áo dài tím thướt tha."
    },
    {
        id: "que-huong-4",
        title: "Sa Pa Mùa Lúa Chín",
        category: "Thiên Nhiên & Quê Hương",
        author: "Miền Núi Phía Bắc",
        difficulty: "easy",
        description: "Mùa vàng rực rỡ trên những thửa ruộng bậc thang uốn lượn lưng chừng mây.",
        content: "Mỗi độ thu về, vùng cao Sa Pa lại khoác lên mình chiếc áo vàng óng ả của những thửa ruộng bậc thang mùa lúa chín. Từng dải lúa uốn lượn quanh sườn đồi tựa như những nấc thang dẫn lên trời cao. Không khí trong lành, sương sớm bảng lảng quyện cùng mùi lúa mới thơm ngát khiến lòng người lữ khách không khỏi xao xuyến, đắm say."
    },
    {
        id: "que-huong-5",
        title: "Miền Tây Sông Nước Cửu Long",
        category: "Thiên Nhiên & Quê Hương",
        author: "Vùng Đất Phương Nam",
        difficulty: "easy",
        description: "Nét trù phú, bình dị và chân chất của miền sông nước đồng bằng sông Cửu Long.",
        content: "Miền Tây Nam Bộ nổi bật với hệ thống kênh rạch chằng chịt, những vườn cây ăn trái trĩu quả và những khu chợ nổi tấp nập thuyền bè lúc rạng đông. Người miền Tây hào sảng, chân chất, luôn rộng mở tấm lòng đón chào khách phương xa bằng những câu hò ngọt ngào và những món ăn dân dã đậm đà tình quê hương."
    },
    {
        id: "que-huong-6",
        title: "Vườn Quốc Gia Cúc Phương",
        category: "Thiên Nhiên & Quê Hương",
        author: "Thiên Nhiên Xanh",
        difficulty: "medium",
        description: "Khu rừng nguyên sinh bạt ngàn với hệ sinh thái phong phú và mùa bướm bay rợp trời.",
        content: "Rừng Cúc Phương là vườn quốc gia đầu tiên của Việt Nam, nơi lưu giữ thảm thực vật nhiệt đới nguyên sinh vô cùng phong phú. Cây chò ngàn năm sừng sững vươn tán lá xanh thẳm lên bầu trời. Hàng năm vào đầu mùa hạ, hàng triệu cánh bướm trắng dập dìu bay lượn trên lối mòn biến khu rừng thành một xứ sở thần tiên diệu kỳ."
    },

    // --- KHOA HỌC & CÔNG NGHỆ ---
    {
        id: "khoa-hoc-1",
        title: "Kỷ Nguyên Trí Tuệ Nhân Tạo",
        category: "Khoa Học & Công Nghệ",
        author: "Công Nghệ Tương Lai",
        difficulty: "hard",
        description: "Sự phát triển mạnh mẽ của công nghệ AI và tác động sâu sắc đến đời sống nhân loại.",
        content: "Trí tuệ nhân tạo đang làm thay đổi sâu sắc cách con người làm việc, học tập và giao tiếp. Các mô hình học máy hiện đại có khả năng xử lý dữ liệu khổng lồ, tạo ra văn bản tự nhiên, phân tích hình ảnh y tế và hỗ trợ nghiên cứu khoa học với tốc độ chưa từng có. Tuy nhiên, việc phát triển công nghệ luôn cần đi đôi với đạo đức và trách nhiệm xã hội."
    },
    {
        id: "khoa-hoc-2",
        title: "Khám Phá Không Gian Vũ Trụ",
        category: "Khoa Học & Công Nghệ",
        author: "Thiên Văn Học",
        difficulty: "hard",
        description: "Hành trình con người vươn tới các vì sao xa xôi và giải mã bí ẩn của vũ trụ bao la.",
        content: "Vũ trụ bao la chứa đựng hàng trăm tỷ thiên hà, mỗi thiên hà lại có hàng trăm tỷ ngôi sao rực rỡ. Từ những kính viễn vọng không gian hiện đại đến các tàu thám hiểm bề mặt Sao Hỏa, con người không ngừng tìm kiếm dấu vết của sự sống ngoài Trái Đất và khám phá những định luật vật lý cơ bản định hình nên cấu trúc không gian thời gian."
    },
    {
        id: "khoa-hoc-3",
        title: "Lối Sống Xanh Và Tương Lai Bền Vững",
        category: "Khoa Học & Công Nghệ",
        author: "Môi Trường Sống",
        difficulty: "medium",
        description: "Hành động thiết thực mỗi ngày để bảo vệ hành tinh xanh cho các thế hệ tương lai.",
        content: "Bảo vệ môi trường không phải là một nhiệm vụ xa vời mà bắt đầu từ những thói quen giản dị hàng ngày: tiết kiệm năng lượng, hạn chế sử dụng đồ nhựa một lần, phân loại rác thải tại nguồn và trồng thêm cây xanh. Một hành tinh khỏe mạnh là nền tảng vững chắc cho sự thịnh vượng và hạnh phúc của toàn nhân loại."
    },
    {
        id: "khoa-hoc-4",
        title: "Mạng Internet Và Thế Giới Phẳng",
        category: "Khoa Học & Công Nghệ",
        author: "Kỷ Nguyên Số",
        difficulty: "medium",
        description: "Sức mạnh kết nối toàn cầu và vai trò của tri thức số trong thế kỷ 21.",
        content: "Internet đã xóa nhòa mọi khoảng cách địa lý, kết nối hàng tỷ bộ óc sáng tạo trên toàn cầu vào một mạng lưới tri thức khổng lồ. Bất kỳ ai ở bất kỳ đâu cũng có thể tiếp cận kho tàng kiến thức của nhân loại, mở ra cơ hội học tập bình đẳng và thúc đẩy sự hợp tác quốc tế trong mọi lĩnh vực của đời sống."
    },

    // --- KỸ NĂNG & CHÂM NGÔN SỐNG ---
    {
        id: "ky-nang-1",
        title: "Ý Nghĩa Của Việc Đọc Sách",
        category: "Kỹ Năng & Châm Ngôn",
        author: "Hạt Giống Tâm Hồn",
        difficulty: "easy",
        description: "Sách là người thầy vĩ đại, mở ra chân trời tri thức và nuôi dưỡng tâm hồn cao đẹp.",
        content: "Đọc sách là một trong những thói quen tốt đẹp nhất nuôi dưỡng tâm hồn và mở rộng tầm hiểu biết của mỗi con người. Mỗi cuốn sách hay giống như một cánh cửa mở ra thế giới mới, đưa ta gặp gỡ những tư tưởng vĩ đại và thấu hiểu hơn về cuộc sống quanh mình. Dành ra ba mươi phút đọc sách mỗi ngày sẽ giúp bạn tích lũy tri thức vô giá."
    },
    {
        id: "ky-nang-2",
        title: "Sức Mạnh Của Lòng Kiên Trì",
        category: "Kỹ Năng & Châm Ngôn",
        author: "Nghệ Thuật Sống",
        difficulty: "medium",
        description: "Thành công không đến sau một đêm mà là kết quả của sự nỗ lực bền bỉ mỗi ngày.",
        content: "Không có con đường nào dẫn đến thành công mà trải đầy hoa hồng. Những vĩ nhân trong lịch sử đều từng trải qua vô vàn thất bại trước khi chạm tới đỉnh cao vinh quang. Lòng kiên trì, ý chí vượt khó và tinh thần không bao giờ bỏ cuộc chính là chiếc chìa khóa vạn năng giúp bạn vượt qua mọi thử thách trên bước đường tương lai."
    },
    {
        id: "ky-nang-3",
        title: "Lòng Biết Ơn Và Hạnh Phúc",
        category: "Kỹ Năng & Châm Ngôn",
        author: "Tâm Lý Học Tích Cực",
        difficulty: "easy",
        description: "Biết ơn những điều giản dị quanh mình là suối nguồn của sự bình yên và hạnh phúc đích thực.",
        content: "Hạnh phúc không nằm ở những điều xa xôi mà ẩn chứa ngay trong từng khoảnh khắc hiện tại. Khi bạn học cách biết ơn một bữa cơm ấm cúng, một lời động viên chân thành hay một buổi sáng bình yên bên gia đình, tâm hồn bạn sẽ luôn tràn ngập niềm vui và sự thanh thản. Lòng biết ơn là cội nguồn của mọi điều kỳ diệu trong cuộc sống."
    },
    {
        id: "ky-nang-4",
        title: "Nghệ Thuật Lắng Nghe Và Thấu Hiểu",
        category: "Kỹ Năng & Châm Ngôn",
        author: "Giao Tiếp Hiệu Quả",
        difficulty: "medium",
        description: "Lắng nghe bằng cả trái tim để kết nối sâu sắc và xây dựng những mối quan hệ bền chặt.",
        content: "Lắng nghe chân thành là món quà tuyệt vời nhất mà bạn có thể trao tặng cho người khác. Khi bạn biết im lặng để thấu hiểu câu chuyện và cảm xúc của đối phương thay vì chỉ vội vàng đưa ra lời phán xét, bạn sẽ xây dựng được những mối liên kết bền chặt và nhận được sự tôn trọng, tin yêu từ mọi người xung quanh."
    }
];

