import type { CategoryId } from './types';

export interface Subcategory {
  id: string;
  category: CategoryId;
  name: string;
  /** 产品 id；同一子分类内跨品牌混排，按用途 / 强度排序 */
  ids: string[];
}

/** 分类下的第二层：每款产品恰好属于一个子分类，子分类顺序即页面上的显示顺序 */
export const SUBCATS: Subcategory[] = [
  // ── 预洗
  { id: 'pre-alk', category: 'pre', name: '碱性预洗 / TFR', ids: ['L-primus', 'M-foam-gun-prewash', 'C-lift', 'G-foam', 'K-vorreiniger-b', 'K-super-foam-fruit-bowl', 'K-super-foam', 'K-super-foam-nta-frei', 'K-active-foam', 'K-prewash-a', 'K-prewash-b', 'K-prewash-express', 'K-prefoam-efficient', 'L-libera', 'L-initio', 'F-supermafrasol-evo', 'F-supermafrasol', 'F-idrowash', 'P-frostbite'] },
  { id: 'pre-neu', category: 'pre', name: '中性预洗', ids: ['L-neve', 'K-gsf'] },
  { id: 'pre-acid', category: 'pre', name: '酸性预洗', ids: ['L-purifica', 'M-descale-foam-shampoo', 'C-descale', 'B-a55'] },

  // ── 正洗
  { id: 'wash-neu', category: 'wash', name: '日常正洗香波', ids: ['L-semper', 'M-neutral-foam-shampoo', 'C-reset', 'K-autoshampoo', 'G-bathe', 'F-shampoo-power', 'B-a43', 'B-a33', 'N-pure-wash', 'P-pearl', 'P-irs'] },
  { id: 'wash-protect', category: 'wash', name: '洗护一体 / 含蜡 / 镀膜香波', ids: ['L-revitax', 'M-ceramic-shampoo', 'K-ceramic-effect-shampoo', 'K-nanomagic-shampoo', 'C-hydro2-foam', 'K-glanzwachsshampoo', 'G-bathe-plus', 'F-shampoo-cera', 'F-polish-express', 'P-radiance', 'P-wash-wax'] },
  { id: 'wash-acid', category: 'wash', name: '酸性除垢香波', ids: ['K-reactivation-shampoo', 'G-restartwash', 'L-renova', 'B-e55'] },
  { id: 'wash-film', category: 'wash', name: '哑光 / 车衣专用香波', ids: ['L-satino', 'M-black-wrap-shampoo', 'G-ppf-wash'] },

  // ── 免冲洗 / 无水洗
  { id: 'rinseless-wash', category: 'rinseless', name: '免冲洗洗车液', ids: ['L-idrosave', 'K-rapid-rinseless-wash', 'C-rinsex', 'G-ecowash', 'N-pure-rinseless', 'P-absolute'] },
  { id: 'rinseless-waterless', category: 'rinseless', name: '无水洗车喷剂', ids: ['M-waterless', 'C-ech2o', 'K-wash-finish', 'F-waterless', 'P-epic'] },
  { id: 'rinseless-prep', category: 'rinseless', name: '免冲洗预喷液', ids: ['L-preludio-alkaline', 'L-preludio-acidic'] },

  // ── 轮清
  { id: 'wheel-iron', category: 'wheel', name: '铁粉反应型 / 无强酸轮清', ids: ['M-wheel-decontaminant', 'K-magic-wheel-cleaner', 'K-reactive-wheel-cleaner', 'K-felgenblitz-saeurefrei', 'G-iron-wheelcleaner', 'C-wheelx', 'F-regenera-rims', 'B-w35'] },
  { id: 'wheel-alk', category: 'wheel', name: '碱性轮毂 / 轮胎清洁', ids: ['M-wheel-tyre-cleaner', 'M-wheel-foam-cleaner', 'P-brake-buster', 'N-tire-wheel', 'F-splendorlega', 'F-cerchi-gomme', 'B-w55', 'K-alkali-wheel-cleaner', 'K-felgenblitz-alkalisch'] },
  { id: 'wheel-tyre', category: 'wheel', name: '专用轮胎清洁', ids: ['C-retyre', 'G-tirecleaner', 'P-undressed'] },
  { id: 'wheel-acid', category: 'wheel', name: '强酸轮清', ids: ['K-felgenreiniger-k', 'K-felgenreiniger-k-viskos', 'K-triple-acid-star', 'K-felgenreiniger-cl', 'K-felgenreiniger-extrem'] },

  // ── 虫尸
  { id: 'bug-clean', category: 'bug', name: '虫尸 / 鸟粪去除', ids: ['M-insect-remover', 'K-insect-dirt-remover', 'C-bugout', 'G-buggrime', 'F-killer', 'P-bug-off'] },

  // ── 铁粉
  { id: 'iron-clean', category: 'iron', name: '铁粉 / 锈斑去除', ids: ['L-sidero', 'M-iron-remover', 'C-ironx', 'G-iron', 'K-reactive-rust-remover', 'F-fallout', 'P-iron-buster', 'B-a53', 'C-ironx-paste', 'C-ironx-ss', 'C-ironx-limescale', 'C-trix', 'K-flugrostentferner-bmp', 'F-pulismog', 'P-crystal-wash'] },

  // ── 柏油 / 除胶
  { id: 'tar-asphalt', category: 'tar', name: '柏油 / 沥青', ids: ['K-teerwaesche-a', 'C-tarx', 'C-tarx-original', 'G-tar', 'F-decaflash', 'B-a35'] },
  { id: 'tar-glue', category: 'tar', name: '除胶 / 树脂', ids: ['K-eulex', 'K-eulex-m', 'K-eulex-v', 'K-orange-power', 'F-resinoff', 'P-tree-sap'] },

  // ── 水垢 / 除染
  { id: 'ws-spot', category: 'waterspot', name: '水垢 / 水斑', ids: ['L-energo', 'M-water-spot-mineral-remover', 'C-spotless', 'K-spotless-ceramic-finish', 'G-waterspot', 'B-p58', 'B-p35'] },
  { id: 'ws-lube', category: 'waterspot', name: '粘土润滑液', ids: ['L-lubrifica', 'K-clay-spray', 'C-claylube', 'G-claylube', 'N-prime', 'F-regenera-body'] },
  { id: 'ws-special', category: 'waterspot', name: '尾喉 / 车衣深度除染', ids: ['L-cronos', 'L-limpia', 'G-ppf-renew'] },

  // ── 玻璃
  { id: 'glass-clean', category: 'glass', name: '玻清 / 玻璃清洁', ids: ['L-nitido', 'M-glass-cleaner-degreaser', 'C-clarify', 'C-clarify-phobic', 'K-glas-star', 'K-glass-cleaner', 'K-speed-glass-cleaner', 'G-glass', 'G-glass-plus', 'F-glass-plus', 'F-glass-clean', 'F-glass-cleaner', 'B-g37', 'N-glass-cleaner', 'P-true-vue', 'P-reflect'] },
  { id: 'glass-polish', category: 'glass', name: '去油膜 / 玻璃抛光', ids: ['L-vitreo', 'C-ceriglass', 'C-gofx', 'G-glasspolish', 'B-g58', 'N-window-polish', 'P-clarity', 'P-paste-glass-chrome'] },
  { id: 'glass-coat', category: 'glass', name: '驱水 / 玻璃镀膜', ids: ['L-aquavelox', 'M-rain-speed', 'G-quickview', 'K-nano-glasversiegelung', 'K-ceramic-glass-cg001', 'C-dq-gforce', 'G-view-evo', 'N-window-coating', 'P-vue'] },
  { id: 'glass-winter', category: 'glass', name: '防雾 / 除冰 / 雨刷水', ids: ['G-antifog', 'G-defrost', 'F-notice', 'F-cristalbel'] },

  // ── APC
  { id: 'apc-conc', category: 'apc', name: '浓缩 APC / 机舱除油', ids: ['K-green-star', 'K-green-star-96', 'K-green-star-bmp', 'L-ductile', 'M-all-purpose-cleaner', 'C-multix', 'K-mehrzweckreiniger', 'G-apc', 'F-superapc', 'N-apc', 'P-apc', 'P-blast', 'P-hot-shot', 'P-enviro-clean'] },
  { id: 'apc-rtu', category: 'apc', name: '即用型多表面清洁', ids: ['L-varius', 'M-multisurface-cleaner', 'F-hp12', 'F-split'] },

  // ── 封体 / 蜡 / QD
  { id: 'seal-wet', category: 'seal', name: '喷涂即冲 / 湿式水蜡', ids: ['L-beneficia', 'M-wet-coat', 'C-hydro2', 'C-hydro2-lite', 'K-hydro-foam-sealant', 'K-wetgloss', 'K-protectorwax', 'G-wetcoat', 'G-wetcoat-essence', 'B-p47', 'B-p47-pro'] },
  { id: 'seal-spray', category: 'seal', name: '喷雾 / 擦拭封体', ids: ['L-cupido', 'L-venere', 'K-spray-sealant', 'K-perfectfinish-sealant', 'C-reload', 'C-release', 'C-madmatte', 'G-cure', 'G-cure-matte', 'G-ppf-maintain', 'M-ceramic-ultra-speed-wax', 'F-lasttouch', 'F-metalcar', 'B-p17', 'B-p27', 'B-z17', 'B-p17s', 'P-bead-maker', 'P-spray-it', 'P-matte-protectant', 'P-defender', 'P-ultracoat'] },
  { id: 'seal-wax', category: 'seal', name: '车蜡 / 釉蜡', ids: ['K-hand-wax-w001', 'G-wax', 'F-carlux', 'F-metalcrem', 'F-glazing', 'F-splendida', 'B-pf1', 'P-velocity-glaze', 'P-cherry-speed-wax'] },
  { id: 'seal-qd', category: 'seal', name: 'QD 快速美容剂', ids: ['L-perfecta', 'L-perfecta-sio2', 'M-exterior-quick-detailer', 'C-elixir', 'K-quick-shine-plus', 'K-quick-finish', 'K-allround-quick-shine', 'K-finish-spray-exterior', 'G-ceramicdetailer', 'G-quickdetailer', 'F-fast-cleaner', 'N-hybrid-detailer', 'P-paint-gloss', 'P-dream-maker'] },

  // ── 轮胎养护
  { id: 'tyre-shine', category: 'tyre', name: '胎油 / 轮胎上光', ids: ['G-tire-express', 'K-kcu-reifenschaum', 'F-nerissimo', 'F-nouveaunoir-spray', 'F-extremeblack', 'F-fastblack', 'F-black3', 'P-shine-all', 'P-dressed', 'P-island-shine'] },
  { id: 'tyre-seal', category: 'tyre', name: '轮胎封体 / 凝胶', ids: ['L-nero', 'C-darkside', 'G-tire', 'B-t47', 'N-black-velvet', 'P-wipe-n-shine'] },

  // ── 塑料 / 外饰养护
  { id: 'trim-care', category: 'trim', name: '外饰塑料 / 橡胶养护', ids: ['L-hydra', 'M-all-round-plastic-protectant', 'C-perl', 'K-plast-star-siliconoelfrei', 'K-plast-star-96', 'K-hydro-plast-care', 'K-gummi-kunststoff-vinylpflege', 'K-gummi-kunststoffpflege-glaenzend', 'K-nanomagic-plast-care', 'G-preserve', 'F-diamant-dressing', 'F-faspoiler', 'P-dynamic', 'P-bumpercoat', 'P-rubber-vinyl-shine', 'P-shape-up', 'P-no-rub', 'P-multi-dressing'] },
  { id: 'trim-restore', category: 'trim', name: '塑料翻新 / 补黑', ids: ['L-tpr', 'K-kunststoff-faerber-schwarz', 'N-plastic-black-ultra'] },
  { id: 'trim-special', category: 'trim', name: '机舱 / 敞篷软顶养护', ids: ['K-motorplast', 'K-cabriodach-versiegelung'] },

  // ── 内饰
  { id: 'int-clean', category: 'int', name: '内饰综合清洁', ids: ['L-omnia', 'L-igea', 'M-interior-cleaner-purifier', 'C-inside', 'K-multi-interior-cleaner', 'K-allround-surface-cleaner', 'G-trimcleaner', 'F-pulimax-spray', 'F-deterjet', 'N-interior-cleaner', 'P-xpress', 'P-xpress-wipes'] },
  { id: 'int-leather', category: 'int', name: '皮革清洁与养护', ids: ['L-derma-cleaner', 'M-leather-cleaner', 'C-cleanse', 'L-derma-sealant', 'C-lotion', 'K-leather-star', 'K-protect-leather-care', 'G-leathercleaner-natural', 'G-leathercleaner-strong', 'G-leathercoat', 'F-3in1-pelle', 'F-charming', 'F-nutrient', 'F-hydrating', 'B-i35', 'B-i43', 'P-leather-treatment'] },
  { id: 'int-fabric', category: 'int', name: '织物 / Alcantara', ids: ['L-glico', 'L-texia', 'M-alcantara-cleaner', 'K-pol-star', 'K-tinten-kuli-ex', 'K-allround-textile-sealant', 'G-fabriccleaner', 'F-3in1-tessuti', 'F-flash', 'F-flash-pet', 'P-terminator', 'P-carpet-bomber', 'P-upholstery-shampoo', 'P-extractor-shampoo', 'P-extreme-carpet', 'P-foaming-carpet', 'P-finisher', 'P-release'] },
  { id: 'int-care', category: 'int', name: '内饰塑料养护 / 内饰 QD', ids: ['M-interior-quick-detailer', 'C-innerqd', 'K-top-star', 'K-cockpit-super-pflege', 'K-gummifix', 'G-interior-detailer', 'F-3in1-plast', 'F-plast-shine', 'F-plast-satin', 'F-scic-blu', 'F-scic-green', 'F-scic-orange', 'F-3in1-cruscotto', 'P-swift', 'P-natural-finish'] },
  { id: 'int-odor', category: 'int', name: '车内除味 / 抗菌', ids: ['C-so2pure', 'G-purify-maintain', 'G-odorremover', 'G-odorremover-pads', 'F-odorbact', 'P-odor-doc'] },

  // ── 抛光 / 脱脂（研磨剂按切削力从强到弱）
  { id: 'polish-heavy', category: 'polish', name: '重切粗蜡', ids: ['C-ultracut', 'L-audace', 'K-heavy-cut-h902', 'K-heavy-quick-cut-b901', 'K-schleifpaste-h701', 'G-compound-plus', 'C-clearcut', 'F-corrector', 'N-a50', 'P-intervention', 'P-ego-maker', 'P-ballistic', 'P-smart-extra-cut'] },
  { id: 'polish-medium', category: 'polish', name: '中切 / 一步抛光', ids: ['L-leale', 'K-fine-cut-f601', 'K-one-cut-finish-p602', 'C-fixer', 'C-allin', 'G-compound', 'F-scratch', 'F-scratch-remover', 'N-a500', 'P-rehab', 'P-deep-finish', 'P-full-throttle'] },
  { id: 'polish-fine', category: 'polish', name: '细抛 / 收光', ids: ['K-micro-cut-m302', 'K-micro-cut-finish-p301', 'K-micro-cut-m202', 'K-lack-polish-violett', 'L-fiero', 'C-reflect', 'K-lack-polish-gruen', 'C-essence', 'G-polish', 'G-primer', 'F-illumina', 'F-cleanerwax', 'F-polish-clever', 'B-once', 'N-a1000', 'N-ceramic-primer', 'P-therapy', 'P-envy'] },
  { id: 'polish-prep', category: 'polish', name: '脱脂 / 除蜡检验', ids: ['L-veritas', 'C-eraser', 'G-prep', 'G-total-remover', 'K-silicon-wachsentferner', 'K-panel-preparation-spray', 'F-sherlock', 'B-p45', 'N-panel-prep', 'P-paint-prep'] },
  { id: 'polish-special', category: 'polish', name: '大灯 / 金属抛光', ids: ['K-headlight-polish-set', 'K-metal-polish', 'C-metallicut', 'G-metalpolish', 'F-regenera-view', 'F-regenera-headlights', 'F-flashbright', 'P-headlight-compound', 'P-headlight-polish', 'P-metal-brite'] },

  // ── 镀膜
  { id: 'coat-paint', category: 'coat', name: '漆面镀膜', ids: ['L-hpc-2', 'L-hpc-pro', 'L-sam', 'L-blindo', 'L-stc', 'K-ceramic-body-cb001', 'K-ceramic-allround-c002', 'K-ceramic-neo-c003', 'K-1k-nano', 'C-cq-lite', 'C-cq-uk', 'C-cq-uk4', 'C-cq-aqua', 'C-cq-sic', 'C-cq-pro', 'C-cqfr', 'C-dq-go', 'C-dquartz', 'G-one-evo', 'G-pure-evo', 'G-mohs-evo', 'G-syncro-evo', 'G-matte-evo', 'G-cancoat-evo', 'G-flash-evo', 'G-infinite-base-1', 'G-infinite-base-2', 'N-original', 'N-paul-dalton', 'N-ceramic-v3', 'N-ultra-v3', 'N-ceramic-plus', 'N-self-heal-plus', 'N-matte', 'P-sole', 'P-inspiration-classic', 'P-stout'] },
  { id: 'coat-top', category: 'coat', name: '面层 / 镀膜修复', ids: ['C-cq-gliss', 'C-essence-plus', 'G-infinite-top-1', 'G-infinite-top-2', 'G-cancoat-pro-evo', 'N-overcoat-v3', 'N-leveling-aid'] },
  { id: 'coat-trim', category: 'coat', name: '轮毂 / 塑料 / 轮胎 / 车衣镀膜', ids: ['K-ceramic-rims-cr001', 'C-cq-dlux', 'C-cq-dlux2', 'K-plast-shield', 'C-cq-blackout', 'C-cq-dlight', 'C-cq-skin', 'G-rim-evo', 'G-trim-evo', 'G-ppf-evo', 'N-wheel-caliper', 'N-ppf-vinyl', 'N-plastic-v2'] },
  { id: 'coat-int', category: 'coat', name: '皮革 / 织物 / 内饰镀膜', ids: ['C-cq-leather', 'C-cq-fabric', 'G-leathershield-evo', 'G-fabriccoat', 'G-purify-coat', 'B-tan', 'N-interior-ceramic'] },
  { id: 'coat-kit', category: 'coat', name: '镀膜套装', ids: ['L-kit-sam', 'L-kit-blindo', 'L-kit-stc'] },

  // ── 毛巾洗剂
  { id: 'towel-wash', category: 'towel', name: '超纤布 / 毛巾洗涤剂', ids: ['G-towelwash', 'C-mfx', 'F-mfwash', 'P-rags', 'P-chamois-cleaner'] },

  // ── 配件
  { id: 'acc-towel', category: 'acc', name: '擦车巾 / 超纤布', ids: ['L-ideale-ext', 'L-ideale-int', 'L-multi-towel', 'M-all-round-towel', 'L-buffing-towel', 'M-polish-sealant-remover', 'K-coating-towel', 'L-glass-towel', 'M-glass', 'L-drying-towel', 'K-pro-drying-towel', 'C-dhydrate', 'G-silkdryer', 'G-softwipe', 'G-polishwipe', 'G-glasswipe', 'G-suede', 'F-superdryer', 'F-extradry', 'F-martina', 'F-heavywork', 'F-topbuffing', 'F-panno-df', 'F-1shine-vetri', 'B-absorb', 'N-twisted-logic', 'N-glass-towel', 'P-refine'] },
  { id: 'acc-mitt', category: 'acc', name: '洗车手套 / 施工海绵', ids: ['K-exterior-wash-mitt', 'C-merino-mitt', 'K-application-sponge', 'K-allround-microfiber-sponge', 'K-schmutzradierer', 'C-mf-applicator', 'G-smoothie', 'G-silkmitt', 'G-wheelmitt', 'G-coating-applicator', 'G-mf-applicator', 'G-tire-applicator', 'F-guanto', 'F-allseasons', 'F-comfortpad', 'F-booster', 'F-mfpad', 'F-foampad', 'B-oncepad', 'N-plush-mitt', 'N-foam-block', 'P-applicator', 'P-side-kick'] },
  { id: 'acc-brush', category: 'acc', name: '刷具', ids: ['L-duo-scrub-pad', 'L-fabric-seat-brush', 'L-floor-carpet-brush', 'K-detail-wheel-brush', 'C-detailing-brushes', 'C-darkside-brush', 'G-wheelbrush', 'G-tirebrush', 'G-leatherbrush'] },
  { id: 'acc-clay', category: 'acc', name: '清洁泥 / 除染粘土', ids: ['K-reinigungsknete-blau', 'K-reinigungsknete-rot', 'C-clays', 'C-polyshave', 'G-clay', 'F-clay-soft', 'F-clay-medium', 'N-clay-sponge', 'P-reset-clay', 'P-perfect-putty', 'P-perfect-putty-purple'] },
  { id: 'acc-pad', category: 'acc', name: '抛光盘', ids: ['G-pad-heavy-cut', 'G-wool-heavy-cut', 'G-pad-cut', 'G-wool-cut', 'G-pad-polish', 'G-pad-finish', 'F-pad-white', 'F-pad-blu', 'F-microwool', 'F-hybrid', 'F-eskimo-white', 'F-eskimo-gold', 'F-pad-yellow', 'F-pad-black'] },
  { id: 'acc-other', category: 'acc', name: '喷壶 / 洗车桶 / 其他', ids: ['L-bottle', 'C-dilute', 'K-pressure-foam-sprayer', 'M-be-twin', 'F-secchio-wash', 'F-gritsafe', 'F-nebula'] },
];
