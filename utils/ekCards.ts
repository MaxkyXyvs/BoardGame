export interface EKCardInfo {
  type: string;
  count: number;
  name: string;
  nameTH: string;
  nameLA: string;
  descriptionTH: string;
  descriptionLA: string;
  theme: 'danger' | 'action' | 'cat';
  imageUrl: string;
}

export const EK_CARDS: EKCardInfo[] = [
  {
    type: 'EXPLODING_KITTEN',
    count: 4,
    name: 'Exploding Kitten',
    nameTH: 'แมวระเบิด',
    nameLA: 'ແມວລະເບີດ',
    descriptionTH: 'จั่วโดนใบนี้ หากไม่มีการ์ด "ปลดชนวน" จะต้องออกจากเกมทันที',
    descriptionLA: 'ຈົ່ວໂດນໃບນີ້ ຫາກບໍ່ມີກາດ "ປົດຊະນວນ" ຈະຕ້ອງອອກຈາກເກມທັນທີ',
    theme: 'danger',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/exploding-kitten.webp`
  },
  {
    type: 'DEFUSE',
    count: 6,
    name: 'Defuse',
    nameTH: 'ปลดชนวน',
    nameLA: 'ປົດຊະນວນ',
    descriptionTH: 'ใช้เมื่อจั่วได้การ์ด "แมวระเบิด" เพื่อให้คุณรอดชีวิต และนำแมวระเบิดแอบซ่อนกลับเข้ากองจั่วที่ตำแหน่งใดก็ได้ตามต้องการ',
    descriptionLA: 'ໃຊ້ເມື່ອຈົ່ວໄດ້ກາດ "ແມວລະເບີດ" ເພື່ອໃຫ້ທ່ານລອດຊີວິດ ແລະນຳແມວລະເບີດແອບຊ້ອນກັບເຂົ້າກອງຈົ່ວທີ່ຕຳແໜ່ງໃດກໍໄດ້ຕາມຕ້ອງການ',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/defuse.webp`
  },
  {
    type: 'NOPE',
    count: 5,
    name: 'Nope',
    nameTH: 'ปฏิเสธ',
    nameLA: 'ປະຕິເສດ',
    descriptionTH: 'ยกเลิกการเล่นการ์ดของผู้เล่นคนอื่น (รวมถึง Nope ของคนอื่นด้วย!) ยกเว้นการ์ดแมวระเบิดและปลดชนวน',
    descriptionLA: 'ຍົກເລີກການຫຼິ້ນກາດຂອງຜູ້ຫຼິ້ນຄົນອື່ນ (ລວມເຖິງ Nope ຂອງຄົນອື່ນນຳ!) ຍົກເວັ້ນກາດແມວລະເບີດແລະປົດຊະນວນ',
    theme: 'danger',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/nope.webp`
  },
  {
    type: 'ATTACK',
    count: 4,
    name: 'Attack',
    nameTH: 'โจมตี',
    nameLA: 'ໂຈມຕີ',
    descriptionTH: 'จบเทิร์นของคุณโดยไม่ต้องจั่วการ์ด และบังคับให้ผู้เล่นคนต่อไปต้องเล่น 2 เทิร์นติดต่อกัน',
    descriptionLA: 'ຈົບເທີນຂອງທ່ານໂດຍບໍ່ຕ້ອງຈົ່ວໃບ ແລະບັງຄັບໃຫ້ຜູ້ຫຼິ້ນຄົນຕໍ່ໄປຕ້ອງຫຼິ້ນ 2 ເທີນຕິດຕໍ່ກັນ',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/attack.webp`
  },
  {
    type: 'SKIP',
    count: 4,
    name: 'Skip',
    nameTH: 'ข้ามเทิร์น',
    nameLA: 'ຂ້າມເທີນ',
    descriptionTH: 'จบเทิร์นของคุณทันทีโดยไม่ต้องจั่วการ์ดขึ้นมือ',
    descriptionLA: 'ຈົບເທີນຂອງທ່ານທັນທີໂດຍບໍ່ຕ້ອງຈົ່ວໃບຂຶ້ນມື',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/skip.webp`
  },
  {
    type: 'SEE_THE_FUTURE',
    count: 5,
    name: 'See the Future',
    nameTH: 'มองอนาคต',
    nameLA: 'ເບິ່ງອະນາຄົດ',
    descriptionTH: 'แอบดูการ์ด 3 ใบแรกที่อยู่ด้านบนสุดของกองจั่วอย่างลับๆ',
    descriptionLA: 'ແອບເບິ່ງກາດ 3 ໃບທຳອິດທີ່ຢູ່ດ້ານເທິງສຸດຂອງກອງຈົ່ວຢ່າງລັບໆ',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/see-the-future.webp`
  },
  {
    type: 'SHUFFLE',
    count: 4,
    name: 'Shuffle',
    nameTH: 'สับไพ่',
    nameLA: 'ສັບໄພ່',
    descriptionTH: 'ทำการสับกองการ์ดจั่วทั้งหมดทันที',
    descriptionLA: 'ເຮັດການສັບກອງກາດຈົ່ວທັງໝົດທັນທີ',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/shuffle.webp`
  },
  {
    type: 'FAVOR',
    count: 4,
    name: 'Favor',
    nameTH: 'ขอของ',
    nameLA: 'ຂໍຂອງ',
    descriptionTH: 'เลือกบังคับผู้เล่น 1 คน ให้เลือกมอบการ์ดในมือของเขาให้คุณ 1 ใบ',
    descriptionLA: 'ເລືອກບັງຄັບຜູ້ຫຼິ້ນ 1 ຄົນ ໃຫ້ເລືອກມອບກາດໃນມືຂອງເຂົາໃຫ້ທ່ານ 1 ໃບ',
    theme: 'action',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/favor.webp`
  },
  {
    type: 'CAT_1',
    count: 4,
    name: 'Cattermelon',
    nameTH: 'แมวแตงโม',
    nameLA: 'ແມວແຕງໂມ',
    descriptionTH: 'การ์ดแมวแตงโมธรรมดาไม่มีความสามารถพิเศษ สะสมครบ 2 ใบสุ่มหยิบการ์ดจากมือผู้เล่นอื่นได้ 1 ใบ',
    descriptionLA: 'ກາດແມວແຕງໂມທຳມະດາບໍ່ມີຄວາມສາມາດພິເສດ ສະສົມຄົບ 2 ໃບສຸ່ມຢິບກາດຈາກມືຜູ້ຫຼິ້ນອື່ນໄດ້ 1 ໃບ',
    theme: 'cat',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-watermelon.webp`
  },
  {
    type: 'CAT_2',
    count: 4,
    name: 'Tacocat',
    nameTH: 'แมวทาโก้',
    nameLA: 'ແມວທາໂກ້',
    descriptionTH: 'การ์ดแมวทาโก้ธรรมดาไม่มีความสามารถพิเศษ (อ่านจากหลังไปหน้าก็ยังเป็น Tacocat!) สะสมครบ 2 ใบสุ่มหยิบการ์ดผู้เล่นอื่น',
    descriptionLA: 'ກາດແມວທາໂກ້ທຳມະດາບໍ່ມີຄວາມສາມາດພິເສດ (ອ່ານຈາກຫຼັງໄປໜ້າກໍຍັງເປັນ Tacocat!) ສະສົມຄົບ 2 ໃບສຸ່ມຢິບກາດຜູ້ຫຼິ້ນອື່ນ',
    theme: 'cat',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-taco.webp`
  },
  {
    type: 'CAT_3',
    count: 4,
    name: 'Beard Cat',
    nameTH: 'แมวมีเครา',
    nameLA: 'ແມວມີເຄົາ',
    descriptionTH: 'การ์ดแมวมีเคราธรรมดาไม่มีความสามารถพิเศษ สะสมครบ 2 ใบสุ่มหยิบการ์ดผู้เล่นอื่น',
    descriptionLA: 'ກາດແມວມີເຄົາທຳມະດາບໍ່ມີຄວາມສາມາດພິເສด ສະສົມຄົບ 2 ໃບສຸ່ມຢິບກາດຜູ້ຫຼິ້ນອື່ນ',
    theme: 'cat',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-beard.webp`
  },
  {
    type: 'CAT_4',
    count: 4,
    name: 'Hairy Potato Cat',
    nameTH: 'แมวมันฝรั่ง',
    nameLA: 'ແມວມັນຝຣັ່ງ',
    descriptionTH: 'การ์ดแมวมันฝรั่งธรรมดาไม่มีความสามารถพิเศษ สะสมครบ 2 ใบสุ่มหยิบการ์ดผู้เล่นอื่น',
    descriptionLA: 'ກາດແມວມັນຝຣັ່ງທຳມະດາບໍ່ມີຄວາມສາມາດພິເສດ ສະສົມຄົບ 2 ໃບສຸ່ມຢິບກາດຜູ້ຫຼິ້ນອື່น',
    theme: 'cat',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-potato.webp`
  },
  {
    type: 'CAT_5',
    count: 4,
    name: 'Rainbow-Ralphing Cat',
    nameTH: 'แมวสายรุ้ง',
    nameLA: 'ແມວສາຍຮຸ້ງ',
    descriptionTH: 'การ์ดแมวสายรุ้งอ้วกสุดป่วน สะสมครบ 2 ใบสุ่มหยิบการ์ดผู้เล่นอื่น',
    descriptionLA: 'ກາດແມວສายຮຸ້ງຮາກສຸດປ່ວນ ສະສົມຄົບ 2 ໃບສຸ່ມຢິບກາດຜູ້ຫຼິ້ນອື່น',
    theme: 'cat',
    imageUrl: `${process.env.NEXT_PUBLIC_BASE_PATH || ""}/ek-cards/cat-rainbow.webp`
  }
];
