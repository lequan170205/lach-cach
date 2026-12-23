import type { Appearance } from '../../modules/catalog/domain/product.js';
import type { ProductSpecs } from '../../modules/catalog/domain/product-specs.js';

export interface SeedProduct {
  slug: string;
  name: string;
  brand: string;
  description: string;
  specs: ProductSpecs;
  variants: [
    sku: string,
    name: string,
    priceVnd: number,
    colours: Appearance,
    /** For switches, which come in boxes. */
    packSize?: number,
  ][];
}

const colours = (base: string, detail: string, accent: string): Appearance => ({
  base,
  detail,
  accent,
});

/** Invented brands and products. Listed oldest first. */
export const seedProducts: SeedProduct[] = [
  {
    slug: 'doc-moc-60',
    name: 'Độc Mộc 60',
    brand: 'Xưởng Mây',
    description:
      'Kit 60% gọn nhất của xưởng: không hàng phím chức năng, không phím mũi tên. Case nhựa ABS nhẹ, hợp để mang đi hoặc làm bộ phím tự ráp đầu tiên.',
    specs: {
      kind: 'keyboard-kit',
      layout: '60',
      mount: 'tray',
      caseMaterial: 'abs',
      switchPins: 3,
      wireless: false,
    },
    variants: [
      [
        'DOCMOC60-WHITE',
        'Trắng sứ',
        890_000,
        colours('#eceff2', '#c9d0d8', '#17233a'),
      ],
      [
        'DOCMOC60-BLACK',
        'Đen than',
        890_000,
        colours('#2a2f38', '#464e5b', '#f0462b'),
      ],
    ],
  },
  {
    slug: 'nhip-do',
    name: 'Nhịp Đỏ',
    brand: 'Nhịp',
    description:
      'Switch linear lò xo 45 g, đi thẳng một mạch không khấc. Lựa chọn an toàn nếu bạn chưa biết mình thích gì.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 3,
      actuationGrams: 45,
      travelMm: 4,
      silent: false,
    },
    variants: [
      [
        'NHIPDO-35',
        'Hộp 35 chiếc',
        175_000,
        colours('#23262d', '#dfe4ea', '#e2382c'),
        35,
      ],
    ],
  },
  {
    slug: 'nhip-xanh',
    name: 'Nhịp Xanh',
    brand: 'Nhịp',
    description:
      'Switch clicky có tiếng tách rõ ở mỗi lần nhấn. Rất vui tay khi ở một mình, nên cân nhắc nếu làm việc trong văn phòng.',
    specs: {
      kind: 'switch',
      feel: 'clicky',
      pins: 3,
      actuationGrams: 50,
      travelMm: 4,
      silent: false,
    },
    variants: [
      [
        'NHIPXANH-35',
        'Hộp 35 chiếc',
        175_000,
        colours('#23262d', '#dfe4ea', '#2873d9'),
        35,
      ],
    ],
  },
  {
    slug: 'giay-trang',
    name: 'Giấy Trắng',
    brand: 'Lò Nung',
    description:
      'Bộ keycap PBT profile Cherry hai tông xám trắng. Mặt phím hơi nhám, không bóng dầu sau thời gian dài sử dụng.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'GIAYTRANG-CHERRY',
        'Bộ đầy đủ',
        690_000,
        colours('#f4f5f6', '#b9c1ca', '#5d6b7c'),
      ],
    ],
  },
  {
    slug: 'suong-65',
    name: 'Sương 65',
    brand: 'Xưởng Mây',
    description:
      'Kit 65% giữ lại cụm mũi tên. Case nhôm phay CNC, mạch treo trên gasket cho cảm giác gõ êm và tiếng trầm. Kết nối USB-C, Bluetooth và 2.4 GHz.',
    specs: {
      kind: 'keyboard-kit',
      layout: '65',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'SUONG65-NAVY',
        'Xanh đêm',
        2_890_000,
        colours('#25365a', '#c4cbd6', '#f2b233'),
      ],
      [
        'SUONG65-SILVER',
        'Bạc',
        2_790_000,
        colours('#c3c9d1', '#eef0f3', '#25365a'),
      ],
      [
        'SUONG65-CORAL',
        'San hô',
        2_990_000,
        colours('#ea6a55', '#f6d9d2', '#25365a'),
      ],
    ],
  },
  {
    slug: 'moc-nau',
    name: 'Mộc Nâu',
    brand: 'Nhịp',
    description:
      'Switch tactile có khấc tròn ngay đầu hành trình, không phát tiếng tách. Cân bằng giữa phản hồi tay và độ yên tĩnh.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 55,
      travelMm: 3.8,
      silent: false,
    },
    variants: [
      [
        'MOCNAU-35',
        'Hộp 35 chiếc',
        245_000,
        colours('#ded3c3', '#f1ece3', '#7d4e2d'),
        35,
      ],
      [
        'MOCNAU-70',
        'Hộp 70 chiếc',
        469_000,
        colours('#ded3c3', '#f1ece3', '#7d4e2d'),
        70,
      ],
    ],
  },
  {
    slug: 'hai-dang',
    name: 'Hải Đăng',
    brand: 'Lò Nung',
    description:
      'Keycap PBT profile Cherry phối xanh hải quân và trắng, phím Enter đỏ như đèn báo. Đủ phím cho mọi layout trong shop.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'HAIDANG-CHERRY',
        'Bộ đầy đủ',
        850_000,
        colours('#eef1f4', '#274067', '#e5432f'),
      ],
    ],
  },
  {
    slug: 'troi-75',
    name: 'Trời 75',
    brand: 'Xưởng Mây',
    description:
      'Kit 75% có hàng phím chức năng và núm xoay chỉnh âm lượng. Case nhôm, treo gasket, hỗ trợ ba thiết bị Bluetooth.',
    specs: {
      kind: 'keyboard-kit',
      layout: '75',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'TROI75-SKY',
        'Xanh trời',
        3_490_000,
        colours('#8fb8de', '#e6eff8', '#f0462b'),
      ],
      [
        'TROI75-GRAPHITE',
        'Than chì',
        3_390_000,
        colours('#3a414c', '#6a7381', '#f2b233'),
      ],
    ],
  },
  {
    slug: 'da-cuoi',
    name: 'Đá Cuội',
    brand: 'Lò Nung',
    description:
      'Keycap PBT profile XDA: mọi hàng phím cùng chiều cao, mặt phím rộng và phẳng. Dễ đổi vị trí phím nếu bạn dùng layout riêng.',
    specs: {
      kind: 'keycap-set',
      profile: 'xda',
      material: 'pbt',
      layouts: ['60', '65'],
    },
    variants: [
      ['DACUOI-SAGE', 'Rêu', 590_000, colours('#dfe5dc', '#8aa08a', '#3f5a4a')],
      [
        'DACUOI-LILAC',
        'Tím khoai',
        590_000,
        colours('#ebe5f2', '#a895c9', '#5a4589'),
      ],
    ],
  },
  {
    slug: 'suoi-trong',
    name: 'Suối Trong',
    brand: 'Nhịp',
    description:
      'Switch linear vỏ trong, lò xo 50 g, đã lube sẵn từ xưởng. Tiếng gõ gọn và ít ù trên case nhôm.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 50,
      travelMm: 3.6,
      silent: false,
    },
    variants: [
      [
        'SUOITRONG-35',
        'Hộp 35 chiếc',
        315_000,
        colours('#b9dbe6', '#e3f1f6', '#2b8fa8'),
        35,
      ],
      [
        'SUOITRONG-70',
        'Hộp 70 chiếc',
        599_000,
        colours('#b9dbe6', '#e3f1f6', '#2b8fa8'),
        70,
      ],
    ],
  },
  {
    slug: 'ga-xep-tkl',
    name: 'Ga Xép TKL',
    brand: 'Thợ Phím',
    description:
      'Kit TKL đủ cụm điều hướng, bỏ phím số. Case polycarbonate bắt vít phía trên, chỉ dùng dây để giữ độ trễ thấp nhất.',
    specs: {
      kind: 'keyboard-kit',
      layout: 'tkl',
      mount: 'top',
      caseMaterial: 'polycarbonate',
      switchPins: 5,
      wireless: false,
    },
    variants: [
      [
        'GAXEP-FROST',
        'Mờ sương',
        2_190_000,
        colours('#d9e2e8', '#f3f6f8', '#3d7f86'),
      ],
      [
        'GAXEP-AMBER',
        'Hổ phách',
        2_290_000,
        colours('#eeb45c', '#fbe7c4', '#6b3b16'),
      ],
    ],
  },
  {
    slug: 've-chai',
    name: 'Ve Chai',
    brand: 'Thợ Phím',
    description:
      'Keycap ABS đúc hai lớp profile SA cao và cong, phối màu lấy từ máy tính những năm 80. Tiếng gõ trầm và dày.',
    specs: {
      kind: 'keycap-set',
      profile: 'sa',
      material: 'abs',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'VECHAI-SA',
        'Bộ đầy đủ',
        1_250_000,
        colours('#e3dccb', '#6f7f78', '#d9772b'),
      ],
    ],
  },
  {
    slug: 'im-lang',
    name: 'Im Lặng',
    brand: 'Thợ Phím',
    description:
      'Switch linear có đệm silicone ở hai đầu hành trình, giảm phần lớn tiếng va. Dành cho văn phòng và người gõ khuya.',
    specs: {
      kind: 'switch',
      feel: 'linear',
      pins: 5,
      actuationGrams: 45,
      travelMm: 3.5,
      silent: true,
    },
    variants: [
      [
        'IMLANG-35',
        'Hộp 35 chiếc',
        385_000,
        colours('#54467a', '#cbc2e0', '#f3f0fa'),
        35,
      ],
    ],
  },
  {
    slug: 'may-65-lite',
    name: 'Mây 65 Lite',
    brand: 'Xưởng Mây',
    description:
      'Phiên bản nhẹ của dòng 65%: case ABS, vẫn treo gasket, vẫn có Bluetooth. Đường vào dễ nhất để thử layout 65%.',
    specs: {
      kind: 'keyboard-kit',
      layout: '65',
      mount: 'gasket',
      caseMaterial: 'abs',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'MAY65L-MINT',
        'Bạc hà',
        1_390_000,
        colours('#a9d8c6', '#e9f6f0', '#1f5a4a'),
      ],
      [
        'MAY65L-ROSE',
        'Hồng phấn',
        1_390_000,
        colours('#f0b9c3', '#fbe9ec', '#8c2f45'),
      ],
      [
        'MAY65L-INK',
        'Mực',
        1_390_000,
        colours('#1e2430', '#3b4557', '#8fb8de'),
      ],
    ],
  },
  {
    slug: 'buu-dien',
    name: 'Bưu Điện',
    brand: 'Lò Nung',
    description:
      'Keycap PBT profile OEM lấy màu từ thùng thư: vàng, đỏ và trắng ngà. Độ dốc giữa các hàng quen tay với người dùng bàn phím văn phòng.',
    specs: {
      kind: 'keycap-set',
      profile: 'oem',
      material: 'pbt',
      layouts: ['65', '75', 'tkl'],
    },
    variants: [
      [
        'BUUDIEN-OEM',
        'Bộ đầy đủ',
        720_000,
        colours('#f7f3e9', '#f2b92f', '#cf3a2b'),
      ],
    ],
  },
  {
    slug: 'hat-de',
    name: 'Hạt Dẻ',
    brand: 'Thợ Phím',
    description:
      'Switch tactile khấc lớn, lò xo 63 g. Mỗi lần nhấn có điểm dừng rõ ràng, hợp với người gõ văn bản nhiều và nặng tay.',
    specs: {
      kind: 'switch',
      feel: 'tactile',
      pins: 5,
      actuationGrams: 63,
      travelMm: 3.4,
      silent: false,
    },
    variants: [
      [
        'HATDE-35',
        'Hộp 35 chiếc',
        355_000,
        colours('#5b3a29', '#d8b48f', '#f0d9b5'),
        35,
      ],
    ],
  },
  {
    slug: 'dem-tkl',
    name: 'Đêm TKL',
    brand: 'Thợ Phím',
    description:
      'Kit TKL đầu bảng của Thợ Phím: case nhôm nguyên khối, treo gasket, chạy không dây. Nặng gần hai ký nên đứng yên một chỗ trên bàn.',
    specs: {
      kind: 'keyboard-kit',
      layout: 'tkl',
      mount: 'gasket',
      caseMaterial: 'aluminium',
      switchPins: 5,
      wireless: true,
    },
    variants: [
      [
        'DEMTKL-MIDNIGHT',
        'Nửa đêm',
        4_290_000,
        colours('#1b2340', '#3c4875', '#f0462b'),
      ],
      [
        'DEMTKL-PEARL',
        'Ngọc trai',
        4_490_000,
        colours('#e4e1ea', '#f7f6fa', '#6d5bb0'),
      ],
    ],
  },
  {
    slug: 'cho-noi',
    name: 'Chợ Nổi',
    brand: 'Lò Nung',
    description:
      'Keycap PBT profile Cherry với màu xoài, lá chuối và mận chín. Bộ nhiều màu nhất của lò, hợp với case trung tính.',
    specs: {
      kind: 'keycap-set',
      profile: 'cherry',
      material: 'pbt',
      layouts: ['60', '65', '75', 'tkl'],
    },
    variants: [
      [
        'CHONOI-CHERRY',
        'Bộ đầy đủ',
        890_000,
        colours('#fbd36b', '#3f8f5f', '#8e2f5c'),
      ],
    ],
  },
];
