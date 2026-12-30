export interface DalmutiCardInfo {
  rank: number;
  count: number;
  name: string;
  nameTH: string;
  nameLA: string;
  descriptionTH: string;
  descriptionLA: string;
  theme: 'royal' | 'noble' | 'commoner' | 'jester';
  imageUrl?: string;
  imageScale?: string;
  imagePosition?: string;
}

export const DALMUTI_CARDS: DalmutiCardInfo[] = [
  { 
    rank: 1, 
    count: 1, 
    name: 'The Great Dalmuti', 
    nameTH: 'มหาดาลมิวติ', 
    nameLA: 'ມະຫາດານມິວຕິ',
    descriptionTH: 'ผู้นำสูงสุดแห่งดินแดน มีอำนาจเด็ดขาดในการเก็บภาษีและสั่งการทุกอย่าง',
    descriptionLA: 'ຜູ້ນຳສູງສຸດແຫ່ງດິນແດນ ມີອຳນາດເດັດຂາດໃນການເກັບພາສີແລະສັ່ງການທຸກຢ່າງ',
    theme: 'royal',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/1_greater_dalmuti.webp`,
    imageScale: '125%',
    imagePosition: 'center 30%'
  },
  { 
    rank: 2, 
    count: 2, 
    name: 'Archbishop', 
    nameTH: 'อาร์คบิชอป', 
    nameLA: 'ອາກບິຊອບ',
    descriptionTH: 'ผู้นำทางศาสนาที่เป็นรองเพียงองค์ดาลมิวติเท่านั้น',
    descriptionLA: 'ຜູ້ນຳທາງສາສະໜາທີ່ເປັນຮອງພຽງອົງດານມິວຕິເທົ່ານັ້ນ',
    theme: 'royal',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/2_lesser_dalmuti.webp`,
    imageScale: 'cover',
    imagePosition: 'center 20%'
  },
  { 
    rank: 3, 
    count: 3, 
    name: 'Earl Marshal', 
    nameTH: 'เอิร์ล มาร์แชล', 
    nameLA: 'ເອີລ ມາແຊລ',
    descriptionTH: 'ขุนพลผู้บัญชาการกองทหาร คอยปกป้องอาณาจักร',
    descriptionLA: 'ຂຸນພົນຜູ້ບັນຊາການກອງທະຫານ ຄອຍປົກປ້ອງອານາຈັກ',
    theme: 'noble',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/3_earl_marshal.webp`,
    imageScale: 'cover',
    imagePosition: 'center 20%'
  },
  { 
    rank: 4, 
    count: 4, 
    name: 'Baroness', 
    nameTH: 'บารอนเนส', 
    nameLA: 'ບາຣອນເນສ',
    descriptionTH: 'ขุนนางหญิงผู้สูงศักดิ์ ควบคุมดูแลทรัพย์สินมากมาย',
    descriptionLA: 'ຂຸນນາງຍິງຜູ້ສູງສັກ ຄວບຄຸມດູແລຊັບສິນຫຼວງຫຼາຍ',
    theme: 'noble',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/4_baroness.webp`,
    imageScale: '110%',
    imagePosition: 'center 25%'
  },
  { 
    rank: 5, 
    count: 5, 
    name: 'Abbess', 
    nameTH: 'หัวหน้าแม่ชี', 
    nameLA: 'ຫົວໜ້າແມ່ຊີ',
    descriptionTH: 'ผู้นำคอนแวนต์ มีอิทธิพลในการสั่งสอนชนชั้นสูง',
    descriptionLA: 'ຜູ້ນຳຄອນແວນ ມີອິດທິພົນໃນການສັ່ງສອນຊົນຊັ້ນສູງ',
    theme: 'noble',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/5_abbess.webp`,
    imageScale: 'cover',
    imagePosition: 'center 20%'
  },
  { 
    rank: 6, 
    count: 6, 
    name: 'Knight', 
    nameTH: 'อัศวิน', 
    nameLA: 'ອັດສະວິນ',
    descriptionTH: 'นักรบผู้กล้าหาญพร้อมรับใช้ชนชั้นปกครอง',
    descriptionLA: 'ນັກຮົບຜູ້ກ້າຫານພ້ອມຮັບໃຊ້ຊົນຊັ້ນປົກຄອງ',
    theme: 'noble',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/6_knight.webp`,
    imageScale: '120%',
    imagePosition: 'center 25%'
  },
  { 
    rank: 7, 
    count: 7, 
    name: 'Seamstress', 
    nameTH: 'ช่างเย็บผ้า', 
    nameLA: 'ຊ່າງຫຍິບຜ້າ',
    descriptionTH: 'ช่างฝีมือผู้ถักทอเสื้อผ้าอันงดงามให้เหล่าขุนนาง',
    descriptionLA: 'ຊ່າງຝີມືຜູ້ຖັກທໍເສື້ອຜ້າອັນງົດງາມໃຫ້ເຫຼົ່າຂຸນນາງ',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/7_seamstress.webp`,
    imageScale: '130%',
    imagePosition: '65% 30%'
  },
  { 
    rank: 8, 
    count: 8, 
    name: 'Mason', 
    nameTH: 'ช่างก่อสร้าง', 
    nameLA: 'ຊ່າງກໍ່ສ້າງ',
    descriptionTH: 'ผู้สร้างปราสาทและกำแพงเมืองให้แข็งแกร่ง',
    descriptionLA: 'ຜູ້ສ້າງປາສາດແລະກຳແພງເມືອງໃຫ້ແຂງແກ່ງ',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/8_mason.webp`,
    imageScale: '120%',
    imagePosition: 'center 30%'
  },
  { 
    rank: 9, 
    count: 9, 
    name: 'Cook', 
    nameTH: 'คนครัว', 
    nameLA: 'ຄົນຄົວ',
    descriptionTH: 'ผู้เตรียมอาหารเลิศรสสำหรับงานเลี้ยงของดาลมิวติ',
    descriptionLA: 'ຜູ້ກຽມອາຫານເລີດລົດສຳລັບງານລ້ຽງຂອງດານມິວຕິ',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/9_cook.webp`,
    imageScale: 'cover',
    imagePosition: 'center'
  },
  { 
    rank: 10, 
    count: 10, 
    name: 'Shepherdess', 
    nameTH: 'คนเลี้ยงแกะ', 
    nameLA: 'ຄົນລ້ຽງແກະ',
    descriptionTH: 'หญิงชาวบ้านผู้ต้อนฝูงแกะในทุ่งหญ้าอันกว้างใหญ่',
    descriptionLA: 'ຍິງຊາວບ້ານຜູ້ຕ້ອນຝູງແກະໃນທົ່ງຫຍ້າອັນກວ້າງໃຫຍ່',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/10_shepherdess.webp`,
    imageScale: '135%',
    imagePosition: '70% 25%'
  },
  { 
    rank: 11, 
    count: 11, 
    name: 'Stonecutter', 
    nameTH: 'ช่างตัดหิน', 
    nameLA: 'ຊ່າງຕັດຫີນ',
    descriptionTH: 'กรรมกรผู้สกัดหินหนักอึ้งเพื่อสร้างเมือง',
    descriptionLA: 'ກຳມະກອນຜູ້ສະກັດຫີນໜັກອຶ້ງເພື່ອສ້າງເມືອງ',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/11_stonecutter.webp`,
    imageScale: '120%',
    imagePosition: 'center 30%'
  },
  { 
    rank: 12, 
    count: 12, 
    name: 'Peasant', 
    nameTH: 'ชาวนา', 
    nameLA: 'ຊາວນາ',
    descriptionTH: 'ชนชั้นแรงงานล่างสุดที่ต้องทนทุกข์และเสียภาษีเสมอ',
    descriptionLA: 'ຊົນຊັ້ນແຮງງານລຸ່ມສຸດທີ່ຕ້ອງທົນທຸກແລະເສຍພາສີສະເໝີ',
    theme: 'commoner',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/12_peasant.webp`,
    imageScale: '120%',
    imagePosition: 'center 30%'
  },
  { 
    rank: 13, 
    count: 2, 
    name: 'Jester', 
    nameTH: 'ตัวตลก', 
    nameLA: 'ຕົວຕະຫຼົກ',
    descriptionTH: 'ตัวตลกไร้ค่าเมื่ออยู่เดี่ยวๆ แต่สามารถสวมรอยคู่กับไพ่ใบอื่นเพื่อเป็นไพ่ใบนั้นได้ และถ้าใครมี 2 ใบ สามารถก่อกบฏได้!',
    descriptionLA: 'ຕົວຕະຫຼົກໄຮ້ຄ່າເມື່ອຢູ່ດ່ຽວໆ ແຕ່ສາມາດສວມຮອຍຄູ່ກັບໄພ່ໃບອື່ນເພື່ອເປັນໄພ່ໃບນັ້ນໄດ້ ແລະຖ້າໃຜມີ 2 ໃບ ສາມາດກໍ່ກະບົດໄດ້!',
    theme: 'jester',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/dalmuti-roles/13_jester.webp`,
    imageScale: '125%',
    imagePosition: 'center 25%'
  }
];
