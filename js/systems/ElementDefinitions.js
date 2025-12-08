/**
 * ElementDefinitions.js
 * 属性システムのデータ定義
 *
 * 新しい属性を追加する場合：
 * 1. ELEMENT_DEFINITIONS に新しい属性オブジェクトを追加
 * 2. ELEMENT_CATEGORIES に必要ならカテゴリを追加
 * 3. ElementInteractions.js に関連する相互作用を追加
 */

// 属性カテゴリ
const ELEMENT_CATEGORIES = {
  energy: {
    id: "energy",
    name: "エネルギー系",
    description: "伝播性が高く、瞬間的な効果を持つ"
  },
  solid: {
    id: "solid",
    name: "物質系（固体）",
    description: "物理攻撃に使用され、持続的に存在する"
  },
  fluid: {
    id: "fluid",
    name: "物質系（液体・気体）",
    description: "拡散し、地形に影響を与える"
  },
  special: {
    id: "special",
    name: "複合・特殊系",
    description: "2つ以上の属性から生成され、強力な効果を持つ"
  }
};

// 属性定義
// 各属性は以下のプロパティを持つ:
// - id: 一意識別子（必須）
// - name: 表示名（必須）
// - category: カテゴリID（必須）
// - phase: 実装フェーズ（1-3）
// - properties: 属性の特性フラグ（相互作用判定に使用）
// - defaultDuration: デフォルトの持続時間（ms）
// - defaultIntensity: デフォルトの強度（1.0 = 標準）
// - visualEffect: 視覚効果設定
// - tickDamage: 継続ダメージ（/tick）
const ELEMENT_DEFINITIONS = {
  // ============================================
  // カテゴリA: エネルギー系（7種）
  // ============================================
  fire: {
    id: "fire",
    name: "火",
    category: "energy",
    phase: 1,
    accumulation: true,  // 蓄積システム対象
    properties: {
      damaging: true,
      spreading: true,
      heatsource: true
    },
    defaultDuration: 2000,
    defaultIntensity: 1.0,
    tickInterval: 400,
    tickDamage: 1,
    spreadRadius: 150,
    visualEffect: {
      color: 0xff5722,
      pulseColors: [0xff5722, 0xff9800],
      pulseInterval: 120
    }
  },

  electric: {
    id: "electric",
    name: "雷",
    category: "energy",
    phase: 1,
    accumulation: true,  // 蓄積システム対象
    properties: {
      damaging: true,
      conductive: true,
      instant: true
    },
    defaultDuration: 200,
    defaultIntensity: 1.0,
    tickDamage: 2,
    chainRadius: 200,
    maxChain: 5,
    chainDecay: 0.7,
    visualEffect: {
      color: 0xffeb3b,
      flashColor: 0xffffff,
      flashDuration: 50
    }
  },

  cold: {
    id: "cold",
    name: "冷却",
    category: "energy",
    phase: 1,
    accumulation: true,  // 蓄積システム対象
    properties: {
      damaging: false,
      slowing: true,
      coldsource: true
    },
    defaultDuration: 3000,
    defaultIntensity: 1.0,
    slowMultiplier: 0.5,
    freezeThreshold: 2.0,
    visualEffect: {
      color: 0x81d4fa,
      pulseColors: [0x81d4fa, 0xb3e5fc],
      pulseInterval: 200
    }
  },

  light: {
    id: "light",
    name: "光",
    category: "energy",
    phase: 3,
    properties: {
      illuminating: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    visualEffect: {
      color: 0xffffff,
      glow: true,
      glowRadius: 100
    }
  },

  darkness: {
    id: "darkness",
    name: "闇",
    category: "energy",
    phase: 3,
    properties: {
      obscuring: true,
      fearInducing: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    fearDuration: 5000,
    visualEffect: {
      color: 0x212121,
      alpha: 0.7
    }
  },

  sound: {
    id: "sound",
    name: "音波",
    category: "energy",
    phase: 3,
    properties: {
      penetrating: true,
      stunning: true
    },
    defaultDuration: 500,
    defaultIntensity: 1.0,
    stunDuration: 1000,
    visualEffect: {
      color: 0x9c27b0,
      waveEffect: true
    }
  },

  pressure: {
    id: "pressure",
    name: "圧力",
    category: "energy",
    phase: 3,
    properties: {
      pushing: true,
      damaging: true
    },
    defaultDuration: 100,
    defaultIntensity: 1.0,
    knockbackForce: 15,
    visualEffect: {
      color: 0x607d8b,
      shockwave: true
    }
  },

  // ============================================
  // カテゴリB: 物質系（固体）（7種）
  // ============================================
  flesh: {
    id: "flesh",
    name: "肉",
    category: "solid",
    phase: 1,
    properties: {
      organic: true,
      flammable: true,
      conductive: false
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    bleedChance: 0.2,
    bleedDamage: 0.3,
    bleedDuration: 5000,
    visualEffect: {
      color: 0xe57373
    }
  },

  bone: {
    id: "bone",
    name: "骨",
    category: "solid",
    phase: 3,
    properties: {
      organic: true,
      hard: true,
      piercing: true
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    pierceDamageBonus: 1.3,
    visualEffect: {
      color: 0xefebe9
    }
  },

  wood: {
    id: "wood",
    name: "木",
    category: "solid",
    phase: 1,
    properties: {
      organic: true,
      flammable: true,
      breakable: true
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    burnMultiplier: 2.5,
    smokeChance: 0.6,
    visualEffect: {
      color: 0x8d6e63
    }
  },

  metal: {
    id: "metal",
    name: "金属",
    category: "solid",
    phase: 1,
    properties: {
      conductive: true,
      hard: true,
      magnetic: true
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    conductRadius: 180,
    heatDuration: 8000,
    heatContactDamage: 1,
    visualEffect: {
      color: 0x9e9e9e,
      heatColor: 0xff5722
    }
  },

  rock: {
    id: "rock",
    name: "岩",
    category: "solid",
    phase: 1,
    properties: {
      hard: true,
      heavy: true,
      brittle_when_heated: true
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    brittleDuration: 15000,
    brittleDamageMultiplier: 1.8,
    visualEffect: {
      color: 0x757575
    }
  },

  vegetation: {
    id: "vegetation",
    name: "植生",
    category: "solid",
    phase: 2,
    properties: {
      organic: true,
      flammable: true,
      growing: true,
      restraining: true
    },
    defaultDuration: 0,
    defaultIntensity: 1.0,
    burnMultiplier: 3.0,
    growthRate: 1.5,
    restrainDuration: 3000,
    visualEffect: {
      color: 0x4caf50
    }
  },

  ice_solid: {
    id: "ice_solid",
    name: "氷（固体）",
    category: "special",  // 複合属性として分類（水×冷却）
    phase: 2,
    generatedBy: ["water", "cold"],  // 水 + 冷却 から生成
    properties: {
      coldsource: true,
      slippery: true,
      breakable: true,
      meltable: true
    },
    defaultDuration: 10000,
    defaultIntensity: 1.0,
    slipMultiplier: 1.3,
    controlMultiplier: 0.5,
    coldDamageBonus: 1.2,
    visualEffect: {
      color: 0x4fc3f7,
      alpha: 0.8
    }
  },

  // ============================================
  // カテゴリC: 物質系（液体・気体）（8種）
  // ============================================
  water: {
    id: "water",
    name: "水",
    category: "fluid",
    phase: 1,
    accumulation: true,  // 蓄積システム対象
    properties: {
      extinguishing: true,
      conductive: true,
      wetting: true,
      flowing: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    extinguishChance: 0.8,
    conductMultiplier: 1.5,
    visualEffect: {
      color: 0x2196f3,
      alpha: 0.6
    }
  },

  oil: {
    id: "oil",
    name: "油",
    category: "fluid",
    phase: 1,
    accumulation: true,  // 蓄積システム対象
    properties: {
      flammable: true,
      slippery: true,
      flowing: true,
      explosive: true
    },
    defaultDuration: 8000,
    defaultIntensity: 1.0,
    explosionDamage: 5,
    explosionRadius: 250,
    explosionKnockback: 20,
    slipMultiplier: 1.5,
    visualEffect: {
      color: 0x5d4037,
      alpha: 0.7
    }
  },

  acid: {
    id: "acid",
    name: "酸",
    category: "fluid",
    phase: 3,
    accumulation: true,  // 蓄積システム対象
    properties: {
      corrosive: true,
      damaging: true,
      flowing: true
    },
    defaultDuration: 6000,
    defaultIntensity: 1.0,
    tickInterval: 400,
    tickDamage: 2,
    metalCorrosionRate: 2.0,
    visualEffect: {
      color: 0x76ff03,
      bubbling: true
    }
  },

  poison: {
    id: "poison",
    name: "毒",
    category: "fluid",
    phase: 3,
    accumulation: true,  // 蓄積システム対象
    properties: {
      toxic: true,
      damaging: true
    },
    defaultDuration: 15000,
    defaultIntensity: 1.0,
    tickInterval: 500,
    tickDamage: 0.5,
    slowMultiplier: 0.8,
    healReduction: 0.5,
    visualEffect: {
      color: 0x9c27b0,
      pulseColors: [0x9c27b0, 0x7b1fa2]
    }
  },

  wind: {
    id: "wind",
    name: "風",
    category: "fluid",
    phase: 2,
    properties: {
      spreading: true,
      pushing: true,
      moving: true
    },
    defaultDuration: 3000,
    defaultIntensity: 1.0,
    pushForce: 5,
    spreadMultiplier: 2.0,
    visualEffect: {
      color: 0xeceff1,
      alpha: 0.3,
      windLines: true
    }
  },

  // poison_gas は削除済み（毒ガスは属性から削除）

  smoke: {
    id: "smoke",
    name: "煙",
    category: "fluid",
    phase: 2,
    properties: {
      obscuring: true,
      gaseous: true,
      spreading: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    visionReduction: 0.8,
    suffocationDamage: 0.3,
    spreadRadius: 250,
    visualEffect: {
      color: 0x616161,
      alpha: 0.6
    }
  },

  steam: {
    id: "steam",
    name: "蒸気",
    category: "fluid",
    phase: 2,
    properties: {
      obscuring: true,
      gaseous: true,
      hot: true,
      damaging: true
    },
    defaultDuration: 3000,
    defaultIntensity: 1.0,
    tickDamage: 0.5,
    visionReduction: 0.7,
    visualEffect: {
      color: 0xfafafa,
      alpha: 0.5
    }
  },

  // ============================================
  // カテゴリD: 複合・特殊系（7種）
  // ============================================
  plasma: {
    id: "plasma",
    name: "プラズマ",
    category: "special",
    phase: 3,
    properties: {
      damaging: true,
      melting: true,
      illuminating: true,
      unstable: true
    },
    generatedBy: ["fire", "electric"],
    defaultDuration: 1000,
    defaultIntensity: 1.0,
    tickDamage: 10,
    meltMetal: true,
    visualEffect: {
      color: 0xe040fb,
      glow: true,
      glowRadius: 80,
      flicker: true
    }
  },

  lava: {
    id: "lava",
    name: "溶岩",
    category: "special",
    phase: 3,
    properties: {
      damaging: true,
      heatsource: true,
      flowing: true,
      terraforming: true
    },
    generatedBy: ["rock", "fire"],
    defaultDuration: 20000,
    defaultIntensity: 1.0,
    tickInterval: 200,
    tickDamage: 8,
    flowSpeed: 0.3,
    visualEffect: {
      color: 0xff5722,
      pulseColors: [0xff5722, 0xff9100],
      glow: true
    }
  },

  mud: {
    id: "mud",
    name: "泥",
    category: "special",
    phase: 3,
    properties: {
      slowing: true,
      restraining: true
    },
    generatedBy: ["rock", "water"],
    defaultDuration: 15000,
    defaultIntensity: 1.0,
    slowMultiplier: 0.5,
    restrainChance: 0.3,
    visualEffect: {
      color: 0x795548,
      alpha: 0.8
    }
  },

  glass: {
    id: "glass",
    name: "ガラス",
    category: "special",
    phase: 3,
    properties: {
      breakable: true,
      transparent: true,
      sharp: true
    },
    generatedBy: ["sand", "fire"],
    defaultDuration: 0,
    defaultIntensity: 1.0,
    shardDamage: 2,
    soundVulnerable: true,
    visualEffect: {
      color: 0x80deea,
      alpha: 0.4
    }
  },

  sand: {
    id: "sand",
    name: "砂",
    category: "special",
    phase: 2,
    properties: {
      obscuring: true,
      flowing: true,
      abrasive: true
    },
    defaultDuration: 4000,
    defaultIntensity: 1.0,
    visionReduction: 0.5,
    abrasionDamage: 0.2,
    visualEffect: {
      color: 0xffcc80,
      alpha: 0.6
    }
  },

  magnetism: {
    id: "magnetism",
    name: "磁力",
    category: "special",
    phase: 3,
    accumulation: true,  // 蓄積システム対象
    properties: {
      attracting: true,
      repelling: true,
      metalAffecting: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    pullForce: 10,
    pushForce: 10,
    effectRadius: 150,
    visualEffect: {
      color: 0x3f51b5,
      fieldLines: true
    }
  },

  time: {
    id: "time",
    name: "時間",
    category: "special",
    phase: 3,
    accumulation: true,  // 蓄積システム対象
    properties: {
      timeManipulating: true
    },
    defaultDuration: 5000,
    defaultIntensity: 1.0,
    accelerateMultiplier: 2.0,
    decelerateMultiplier: 0.5,
    stopDuration: 3000,
    effectRadius: 200,
    visualEffect: {
      color: 0x00bcd4,
      distortion: true
    }
  }
};

// 属性IDの配列（検証用）
const ELEMENT_IDS = Object.keys(ELEMENT_DEFINITIONS);

// フェーズ別の属性リスト
const ELEMENTS_BY_PHASE = {
  1: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].phase === 1),
  2: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].phase === 2),
  3: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].phase === 3)
};

// カテゴリ別の属性リスト
const ELEMENTS_BY_CATEGORY = {
  energy: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].category === "energy"),
  solid: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].category === "solid"),
  fluid: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].category === "fluid"),
  special: ELEMENT_IDS.filter(id => ELEMENT_DEFINITIONS[id].category === "special")
};

// 属性の検証関数
function isValidElement(elementId) {
  return ELEMENT_IDS.includes(elementId);
}

// 属性の取得関数
function getElementDefinition(elementId) {
  return ELEMENT_DEFINITIONS[elementId] || null;
}

// 属性がプロパティを持つかチェック
function elementHasProperty(elementId, propertyName) {
  const def = ELEMENT_DEFINITIONS[elementId];
  return def && def.properties && def.properties[propertyName] === true;
}

// グローバル公開
window.ELEMENT_CATEGORIES = ELEMENT_CATEGORIES;
window.ELEMENT_DEFINITIONS = ELEMENT_DEFINITIONS;
window.ELEMENT_IDS = ELEMENT_IDS;
window.ELEMENTS_BY_PHASE = ELEMENTS_BY_PHASE;
window.ELEMENTS_BY_CATEGORY = ELEMENTS_BY_CATEGORY;
window.isValidElement = isValidElement;
window.getElementDefinition = getElementDefinition;
window.elementHasProperty = elementHasProperty;
