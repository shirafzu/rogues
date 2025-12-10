/**
 * ElementInteractions.js
 * 属性間の相互作用ルール定義
 *
 * 新しい相互作用を追加する場合：
 * 1. ELEMENT_INTERACTIONS 配列に新しいオブジェクトを追加
 * 2. 必要に応じて REACTION_TYPES にリアクションタイプを追加
 * 3. ElementSystem.js の reactionHandlers に対応するハンドラを追加
 *
 * 優先度レベル:
 * - 100-90: 戦闘の核となる相互作用（最優先で処理）
 * - 89-70: 戦略的に重要な相互作用
 * - 69-50: 環境や状況に応じた相互作用
 * - 49-30: 細かい演出や追加効果
 */

// リアクションタイプ定義
const REACTION_TYPES = {
  explosion: "explosion",
  transform: "transform",
  damage: "damage",
  statusEffect: "statusEffect",
  spawn: "spawn",
  chain: "chain",
  neutralize: "neutralize",
  multiply: "multiply",
  spread: "spread",
  physical: "physical"
};

// 相互作用定義
// 各相互作用は以下のプロパティを持つ:
// - id: 一意識別子（必須）
// - name: 表示名（必須）
// - priority: 優先度（100が最高）
// - phase: 実装フェーズ（1-3）
// - trigger: トリガー条件
//   - elements: [elementA, elementB] 両方の属性が必要
//   - type: "contact" | "proximity" | "attack" | "any"
//   - requiresBoth: true | false（両方の属性が必要かどうか）
// - reaction: 反応内容
//   - type: リアクションタイプ
//   - その他タイプ固有のプロパティ
const ELEMENT_INTERACTIONS = [
  // ============================================
  // Phase 1: 基本相互作用（優先度90-100）
  // ============================================

  // 1. 火 × 油 → 大爆発
  {
    id: "fire_oil_explosion",
    name: "火×油 → 大爆発",
    priority: 100,
    phase: 1,
    trigger: {
      elements: ["fire", "oil"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.explosion,
      removeElements: ["fire", "oil"],
      createElements: [
        { element: "fire", radius: 250, duration: 4000, intensity: 1.5 }
      ],
      damage: 5,
      knockback: 20,
      screenShake: { intensity: 10, duration: 200 },
      sound: "explosion_large",
      particle: "fire_explosion"
    }
  },

  // 2. 火 × 水 → 消火・蒸気・風生成
  {
    id: "fire_water_steam_wind",
    name: "火×水 → 蒸気・風",
    priority: 95,
    phase: 1,
    trigger: {
      elements: ["fire", "water"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["fire"],
      removeChance: { fire: 0.8 },
      createElements: [
        { element: "steam", radius: 150, duration: 3000 },
        { element: "wind", radius: 100, duration: 2000, direction: "radial", force: 5 }
      ],
      sound: "steam_hiss",
      particle: "steam_burst"
    }
  },

  // 3. 金属 × 肉 → 斬撃ダメージ増幅
  {
    id: "metal_flesh_slash",
    name: "金属×肉 → 斬撃",
    priority: 95,
    phase: 1,
    trigger: {
      elements: ["metal", "flesh"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 1.5,
      critBonus: 0.2,
      statusEffect: {
        type: "bleeding",
        damage: 0.3,
        duration: 5000,
        tickInterval: 500
      },
      sound: "slash",
      particle: "blood_spray"
    }
  },

  // 4. 雷 × 水 → 感電連鎖
  {
    id: "electric_water_chain",
    name: "雷×水 → 感電連鎖",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["electric", "water"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.chain,
      damageMultiplier: 1.5,
      chainRadius: 200,
      maxChain: 5,
      chainDecay: 0.7,
      chainCondition: { hasElement: "water" },
      sound: "electric_arc",
      particle: "lightning_chain"
    }
  },

  // 5. 火 × 冷却 → 強い風生成
  {
    id: "fire_cold_strong_wind",
    name: "火×冷却 → 強い風",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["fire", "cold"],
      type: "proximity",
      proximityRadius: 200,
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      reduceIntensity: { fire: 0.5, cold: 0.5 },
      createElements: [
        {
          element: "wind",
          radius: 200,
          duration: 3000,
          direction: "toward_fire",
          force: 15
        }
      ],
      sound: "wind_gust",
      particle: "convection_current"
    }
  },

  // 6. 雷 × 金属 → 伝導拡散・加熱
  {
    id: "electric_metal_conduct",
    name: "雷×金属 → 伝導・加熱",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["electric", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.chain,
      damageMultiplier: 1.2,
      chainRadius: 180,
      chainCondition: { hasElement: "metal" },
      statusEffect: {
        type: "heated",
        duration: 5000,
        contactDamage: 0.5
      },
      sound: "electric_conduct",
      particle: "arc_discharge"
    }
  },

  // 7. 木 × 肉 → 打撃ダメージ
  {
    id: "wood_flesh_strike",
    name: "木×肉 → 打撃",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["wood", "flesh"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 1.2,
      knockbackMultiplier: 1.3,
      stunChance: 0.1,
      stunDuration: 500,
      sound: "wood_hit",
      particle: "impact"
    }
  },

  // 8. 岩 × 肉 → 鈍器ダメージ
  {
    id: "rock_flesh_blunt",
    name: "岩×肉 → 鈍器",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["rock", "flesh"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 1.4,
      knockbackMultiplier: 2.0,
      stunChance: 0.2,
      stunDuration: 800,
      statusEffect: {
        type: "fracture",
        speedReduction: 0.3,
        duration: 10000
      },
      sound: "bone_crack",
      particle: "impact_heavy"
    }
  },

  // 9. 凍結状態 × 物理攻撃 → 砕け散る
  {
    id: "frozen_physical_shatter",
    name: "凍結×物理 → 砕け散る",
    priority: 90,
    phase: 1,
    trigger: {
      elements: ["cold"],
      type: "attack",
      requiresStatus: "frozen",
      attackElements: ["flesh", "wood", "rock", "metal", "bone", "ice_solid"]
    },
    reaction: {
      type: REACTION_TYPES.damage,
      damageMultiplier: 2.0,
      instantKillChance: 0.3,
      removeStatus: ["frozen"],
      sound: "ice_shatter",
      particle: "ice_shards"
    }
  },

  // 10. 火 × 木 → 燃焼・煙・上昇気流
  {
    id: "fire_wood_burn",
    name: "火×木 → 燃焼・煙",
    priority: 85,
    phase: 1,
    trigger: {
      elements: ["fire", "wood"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.multiply,
      intensifyElement: { fire: 2.0, duration: 2.5 },
      createElements: [
        { element: "smoke", radius: 200, duration: 5000, chance: 0.6 },
        { element: "wind", radius: 100, duration: 2000, direction: "up", force: 3 }
      ],
      consumeElement: "wood",
      consumeTime: 5000,
      sound: "fire_crackle",
      particle: "wood_burn"
    }
  },

  // 11. 冷却 × 水 → 凍結地形
  {
    id: "cold_water_freeze",
    name: "冷却×水 → 凍結",
    priority: 85,
    phase: 1,
    trigger: {
      elements: ["cold", "water"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["water"],
      createElements: [
        { element: "ice_solid", duration: 10000 }
      ],
      terrainEffect: {
        type: "ice_floor",
        slipMultiplier: 1.3,
        controlMultiplier: 0.5
      },
      sound: "freeze",
      particle: "ice_form"
    }
  },

  // 12. 火 × 岩 → 脆化・熱気
  {
    id: "fire_rock_brittle",
    name: "火×岩 → 脆化・熱気",
    priority: 75,
    phase: 1,
    trigger: {
      elements: ["fire", "rock"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "brittle",
        duration: 15000,
        damageMultiplier: 1.8,
        crackChance: 0.3
      },
      createElements: [
        { element: "wind", radius: 50, duration: 1000, direction: "up", force: 2 }
      ],
      sound: "rock_heat",
      particle: "heat_shimmer"
    }
  },

  // 13. 火 × 金属 → 加熱・熱気
  {
    id: "fire_metal_heat",
    name: "火×金属 → 加熱",
    priority: 75,
    phase: 1,
    trigger: {
      elements: ["fire", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "heated",
        duration: 8000,
        contactDamage: 1,
        visualColor: 0xff5722
      },
      createElements: [
        { element: "wind", radius: 50, duration: 1000, direction: "up", force: 2 }
      ],
      sound: "metal_heat",
      particle: "heat_shimmer"
    }
  },

  // 14. 水 × 金属 → 錆び
  {
    id: "water_metal_rust",
    name: "水×金属 → 錆び",
    priority: 70,
    phase: 1,
    trigger: {
      elements: ["water", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "rusted",
        duration: 20000,
        structureReduction: 0.3,
        conductivityReduction: 0.2,
        tickDamage: 0.1,
        tickInterval: 1000
      },
      sound: "rust_form",
      particle: "rust_particles"
    }
  },

  // 15. 金属 × 岩 → 火花
  {
    id: "metal_rock_spark",
    name: "金属×岩 → 火花",
    priority: 70,
    phase: 1,
    trigger: {
      elements: ["metal", "rock"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.spawn,
      damageMultiplier: 1.1,
      createElements: [
        { element: "fire", radius: 30, duration: 500, chance: 0.2, intensity: 0.3 }
      ],
      sound: "metal_clang",
      particle: "sparks"
    }
  },

  // 16. 金属 × 金属 → 激突
  {
    id: "metal_metal_clash",
    name: "金属×金属 → 激突",
    priority: 70,
    phase: 1,
    trigger: {
      elements: ["metal", "metal"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.neutralize,
      damageMultiplier: 1.0,
      knockbackNullify: true,
      createElements: [
        { element: "fire", radius: 20, duration: 300, chance: 0.1, intensity: 0.2 }
      ],
      sound: "metal_clash",
      particle: "sparks"
    }
  },

  // 17. 金属 × 木 → 破壊
  {
    id: "metal_wood_destroy",
    name: "金属×木 → 破壊",
    priority: 75,
    phase: 1,
    trigger: {
      elements: ["metal", "wood"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 2.0,
      destroyTarget: true,
      sound: "wood_chop",
      particle: "wood_chips"
    }
  },

  // 18. 水 × 油 → 希釈
  {
    id: "water_oil_dilute",
    name: "水×油 → 希釈",
    priority: 65,
    phase: 1,
    trigger: {
      elements: ["water", "oil"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      reduceIntensity: { oil: 0.5 },
      reduceDuration: { oil: 0.6 },
      separationTime: 2000,
      sound: "liquid_mix"
    }
  },

  // 19. 冷却 × 木 → 凍結
  {
    id: "cold_wood_freeze",
    name: "冷却×木 → 凍結",
    priority: 65,
    phase: 1,
    trigger: {
      elements: ["cold", "wood"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "frozen",
        duration: 8000,
        damageMultiplier: 1.8,
        flammabilityReduction: 0.5
      },
      sound: "freeze",
      particle: "frost"
    }
  },

  // 20. 油 × 金属 → 潤滑
  {
    id: "oil_metal_lubricate",
    name: "油×金属 → 潤滑",
    priority: 55,
    phase: 1,
    trigger: {
      elements: ["oil", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "lubricated",
        duration: 15000,
        rustProtection: 0.7,
        slipMultiplier: 1.5,
        frictionReduction: 0.5
      }
    }
  },

  // 21. 水 × 岩 → 侵食
  {
    id: "water_rock_erode",
    name: "水×岩 → 侵食",
    priority: 50,
    phase: 1,
    trigger: {
      elements: ["water", "rock"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "wet",
        duration: 10000,
        slipChance: 0.3
      },
      longTermEffect: {
        type: "erosion",
        mossChance: 0.05
      }
    }
  },

  // ============================================
  // Phase 2: 環境系相互作用
  // ============================================

  // 22. 火 × 風 → 延焼拡大
  {
    id: "fire_wind_spread",
    name: "火×風 → 延焼拡大",
    priority: 80,
    phase: 2,
    trigger: {
      elements: ["fire", "wind"],
      type: "proximity",
      proximityRadius: 150,
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.spread,
      spreadMultiplier: { fire: 2.0 },
      spreadDirection: "wind",
      spreadSpeed: 1.5,
      particle: "fire_wind"
    }
  },

  // 23. 火 × 植生 → 急速燃焼・強い上昇気流
  {
    id: "fire_vegetation_burn",
    name: "火×植生 → 急速燃焼",
    priority: 80,
    phase: 2,
    trigger: {
      elements: ["fire", "vegetation"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.multiply,
      intensifyElement: { fire: 3.0, duration: 1.0 },
      damageMultiplier: 2.0,
      createElements: [
        { element: "smoke", radius: 250, duration: 6000 },
        { element: "wind", radius: 150, duration: 2000, direction: "up", force: 8 }
      ],
      consumeElement: "vegetation",
      consumeTime: 3000,
      particle: "vegetation_burn"
    }
  },

  // 24. 氷（固体） × 肉 → 冷却打撃
  {
    id: "ice_flesh_strike",
    name: "氷×肉 → 冷却打撃",
    priority: 80,
    phase: 2,
    trigger: {
      elements: ["ice_solid", "flesh"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 1.2,
      statusEffect: {
        type: "chilled",
        duration: 5000,
        speedReduction: 0.2,
        tickDamage: 0.1,
        tickInterval: 1000
      },
      sound: "ice_hit",
      particle: "frost_impact"
    }
  },

  // 25. 冷却 × 蒸気 → 霧・微風
  {
    id: "cold_steam_fog",
    name: "冷却×蒸気 → 霧",
    priority: 70,
    phase: 2,
    trigger: {
      elements: ["cold", "steam"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["steam"],
      createElements: [
        { element: "smoke", duration: 8000, visionReduction: 0.5 },
        { element: "wind", radius: 80, duration: 3000, force: 2 }
      ],
      particle: "fog_form"
    }
  },

  // 26. 風 × 煙 → 拡散
  {
    id: "wind_smoke_spread",
    name: "風×煙 → 拡散",
    priority: 65,
    phase: 2,
    trigger: {
      elements: ["wind", "smoke"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.spread,
      spreadMultiplier: { smoke: 2.0 },
      spreadDirection: "wind",
      reduceIntensity: { smoke: 0.5 },
      extendDuration: { smoke: 3000 }
    }
  },

  // 27. 植生 × 水 → 成長
  {
    id: "vegetation_water_grow",
    name: "植生×水 → 成長",
    priority: 65,
    phase: 2,
    trigger: {
      elements: ["vegetation", "water"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "growing",
        duration: 10000,
        growthRate: 1.5,
        fireResistance: 0.8,
        healthBonus: 1.2
      },
      particle: "growth"
    }
  },

  // 28. 火 × 氷（固体） → 溶解
  {
    id: "fire_ice_melt",
    name: "火×氷 → 溶解",
    priority: 65,
    phase: 2,
    trigger: {
      elements: ["fire", "ice_solid"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["ice_solid"],
      reduceIntensity: { fire: 0.5 },
      createElements: [
        { element: "water", duration: 5000 },
        { element: "steam", radius: 50, duration: 1000, chance: 0.3 }
      ],
      particle: "ice_melt"
    }
  },

  // 29. 冷却 × 植生 → 枯死
  {
    id: "cold_vegetation_wither",
    name: "冷却×植生 → 枯死",
    priority: 60,
    phase: 2,
    trigger: {
      elements: ["cold", "vegetation"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "withered",
        duration: 20000,
        damageMultiplier: 2.0,
        growthStop: true,
        witherChance: 0.7
      },
      particle: "frost_wither"
    }
  },

  // ============================================
  // Phase 3: 特殊系相互作用
  // ============================================

  // 30. 時間 × 任意 → 時間制御
  {
    id: "time_any_control",
    name: "時間×任意 → 時間制御",
    priority: 95,
    phase: 3,
    trigger: {
      elements: ["time"],
      type: "proximity",
      proximityRadius: 200,
      requiresBoth: false
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      areaEffect: true,
      timeControl: {
        accelerate: 2.0,
        decelerate: 0.5,
        stop: true,
        duration: 5000
      },
      particle: "time_distortion"
    }
  },

  // 31. 火 × 雷 → プラズマ
  {
    id: "fire_electric_plasma",
    name: "火×雷 → プラズマ",
    priority: 85,
    phase: 3,
    trigger: {
      elements: ["fire", "electric"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["fire", "electric"],
      createElements: [
        { element: "plasma", radius: 100, duration: 1000 }
      ],
      damage: 10,
      meltMetal: true,
      particle: "plasma_form"
    }
  },

  // 32. 毒 × 肉 → 中毒
  {
    id: "poison_flesh_intoxicate",
    name: "毒×肉 → 中毒",
    priority: 85,
    phase: 3,
    trigger: {
      elements: ["poison", "flesh"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "poisoned",
        duration: 15000,
        tickDamage: 0.5,
        tickInterval: 500,
        speedReduction: 0.2,
        healReduction: 0.5
      },
      particle: "poison_aura"
    }
  },

  // 33. 光 × 闇 → 相殺
  {
    id: "light_darkness_cancel",
    name: "光×闇 → 相殺",
    priority: 85,
    phase: 3,
    trigger: {
      elements: ["light", "darkness"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.neutralize,
      removeElements: ["light", "darkness"],
      restoreVision: true,
      particle: "light_flash"
    }
  },

  // 34. 骨 × 肉 → 刺突ダメージ
  {
    id: "bone_flesh_pierce",
    name: "骨×肉 → 刺突",
    priority: 85,
    phase: 3,
    trigger: {
      elements: ["bone", "flesh"],
      type: "attack",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.physical,
      damageMultiplier: 1.3,
      piercing: true,
      critBonus: 0.15,
      statusEffect: {
        type: "bleeding",
        damage: 0.2,
        duration: 7000,
        tickInterval: 500
      },
      particle: "pierce"
    }
  },

  // 35. 岩 × 火（高温） → 溶岩
  {
    id: "rock_fire_lava",
    name: "岩×火 → 溶岩",
    priority: 80,
    phase: 3,
    trigger: {
      elements: ["rock", "fire"],
      type: "contact",
      requiresBoth: true,
      intensityThreshold: { fire: 1.5 }
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["rock", "fire"],
      createElements: [
        { element: "lava", duration: 20000 }
      ],
      terrainEffect: {
        type: "lava_pool",
        damage: 8
      },
      particle: "lava_form"
    }
  },

  // 36. 酸 × 金属 → 腐食
  {
    id: "acid_metal_corrode",
    name: "酸×金属 → 腐食",
    priority: 80,
    phase: 3,
    trigger: {
      elements: ["acid", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "corroding",
        tickDamage: 2,
        tickInterval: 400,
        structureReduction: 0.5,
        destroyOnComplete: true
      },
      particle: "acid_bubble"
    }
  },

  // 37. 音波 × ガラス → 共鳴破壊
  {
    id: "sound_glass_shatter",
    name: "音波×ガラス → 破壊",
    priority: 80,
    phase: 3,
    trigger: {
      elements: ["sound", "glass"],
      type: "proximity",
      proximityRadius: 100,
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.damage,
      instantDestroy: true,
      createElements: [
        { element: "glass", type: "shards", damage: 2, radius: 80 }
      ],
      areaEffect: true,
      sound: "glass_shatter",
      particle: "glass_shards"
    }
  },

  // 38. (poison_gas関連は削除済み)

  // 39. 磁力 × 金属 → 操作
  {
    id: "magnetism_metal_control",
    name: "磁力×金属 → 操作",
    priority: 75,
    phase: 3,
    trigger: {
      elements: ["magnetism", "metal"],
      type: "proximity",
      proximityRadius: 150,
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      forceEffect: {
        type: "magnetic",
        pullForce: 10,
        pushForce: 10,
        weaponNullify: true,
        restrainDuration: 3000
      },
      particle: "magnetic_field"
    }
  },

  // 40-41. (poison_gas関連は削除済み)

  // 42. 岩 × 水 → 泥
  {
    id: "rock_water_mud",
    name: "岩×水 → 泥",
    priority: 70,
    phase: 3,
    trigger: {
      elements: ["rock", "water"],
      type: "contact",
      requiresBoth: true,
      groundOnly: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      createElements: [
        { element: "mud", duration: 15000 }
      ],
      terrainEffect: {
        type: "mud_pool",
        slowMultiplier: 0.5,
        restrainChance: 0.3
      },
      particle: "mud_form"
    }
  },

  // 43. 酸 × 岩 → 侵食
  {
    id: "acid_rock_erode",
    name: "酸×岩 → 侵食",
    priority: 70,
    phase: 3,
    trigger: {
      elements: ["acid", "rock"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "corroding",
        tickDamage: 1,
        tickInterval: 400,
        shrinkRate: 0.1
      },
      particle: "acid_bubble"
    }
  },

  // 44. 圧力 × 風 → 爆風
  {
    id: "pressure_wind_blast",
    name: "圧力×風 → 爆風",
    priority: 70,
    phase: 3,
    trigger: {
      elements: ["pressure", "wind"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      createElements: [
        { element: "wind", radius: 200, duration: 500, force: 25 }
      ],
      damage: 2,
      knockbackMultiplier: 3.0,
      particle: "shockwave"
    }
  },

  // 45. 砂 × 火 → ガラス化
  {
    id: "sand_fire_glass",
    name: "砂×火 → ガラス",
    priority: 65,
    phase: 3,
    trigger: {
      elements: ["sand", "fire"],
      type: "contact",
      requiresBoth: true,
      intensityThreshold: { fire: 1.2 }
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["sand", "fire"],
      createElements: [
        { element: "glass", duration: 0 }
      ],
      particle: "glass_form"
    }
  },

  // 46. 光 × 氷 → レンズ効果
  {
    id: "light_ice_lens",
    name: "光×氷 → レンズ",
    priority: 65,
    phase: 3,
    trigger: {
      elements: ["light", "ice_solid"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.spawn,
      createElements: [
        { element: "fire", radius: 50, duration: 1000, atFocusPoint: true }
      ],
      damage: 3,
      particle: "rainbow_refract"
    }
  },

  // 47. 闇 × 肉 → 恐怖
  {
    id: "darkness_flesh_fear",
    name: "闇×肉 → 恐怖",
    priority: 60,
    phase: 3,
    trigger: {
      elements: ["darkness", "flesh"],
      type: "proximity",
      proximityRadius: 100,
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.statusEffect,
      applyStatus: {
        type: "feared",
        duration: 5000,
        speedReduction: 0.3,
        attackReduction: 0.2,
        visionReduction: 0.5
      },
      particle: "fear_aura"
    }
  },

  // 48. 音波 × 水 → 伝達増幅
  {
    id: "sound_water_amplify",
    name: "音波×水 → 増幅",
    priority: 60,
    phase: 3,
    trigger: {
      elements: ["sound", "water"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.multiply,
      intensifyElement: { sound: 1.5 },
      rangeMultiplier: 2.0,
      particle: "water_ripple"
    }
  },

  // 49. 冷却 × 蒸気 → 水（凝縮）
  {
    id: "cold_steam_condense",
    name: "冷却×蒸気 → 水",
    priority: 60,
    phase: 2,
    trigger: {
      elements: ["cold", "steam"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.transform,
      removeElements: ["steam"],
      createElements: [
        { element: "water", duration: 5000, onGround: true }
      ],
      restoreVision: true,
      particle: "condense"
    }
  },

  // 50. プラズマ × 金属 → 溶解
  {
    id: "plasma_metal_melt",
    name: "プラズマ×金属 → 溶解",
    priority: 85,
    phase: 3,
    trigger: {
      elements: ["plasma", "metal"],
      type: "contact",
      requiresBoth: true
    },
    reaction: {
      type: REACTION_TYPES.damage,
      instantDestroy: true,
      damage: 15,
      createElements: [
        { element: "lava", duration: 5000, radius: 30 }
      ],
      particle: "metal_melt"
    }
  }
];

// 相互作用の検索用インデックス
const INTERACTION_INDEX = {};

function buildInteractionIndex() {
  ELEMENT_INTERACTIONS.forEach(interaction => {
    const elements = interaction.trigger.elements;
    elements.forEach(element => {
      if (!INTERACTION_INDEX[element]) {
        INTERACTION_INDEX[element] = [];
      }
      INTERACTION_INDEX[element].push(interaction);
    });
  });

  // 優先度でソート
  Object.keys(INTERACTION_INDEX).forEach(element => {
    INTERACTION_INDEX[element].sort((a, b) => b.priority - a.priority);
  });
}

buildInteractionIndex();

// 2つの属性間の相互作用を取得
function getInteractions(elementA, elementB) {
  const candidatesA = INTERACTION_INDEX[elementA] || [];
  const candidatesB = INTERACTION_INDEX[elementB] || [];

  const allCandidates = [...new Set([...candidatesA, ...candidatesB])];

  return allCandidates.filter(interaction => {
    const triggerElements = interaction.trigger.elements;
    if (interaction.trigger.requiresBoth) {
      return triggerElements.includes(elementA) && triggerElements.includes(elementB);
    }
    return triggerElements.includes(elementA) || triggerElements.includes(elementB);
  }).sort((a, b) => b.priority - a.priority);
}

// 単一属性の相互作用を取得（攻撃時など）
function getInteractionsForElement(element) {
  return INTERACTION_INDEX[element] || [];
}

// フェーズ別の相互作用を取得
function getInteractionsByPhase(phase) {
  return ELEMENT_INTERACTIONS.filter(i => i.phase === phase);
}

// グローバル公開
window.REACTION_TYPES = REACTION_TYPES;
window.ELEMENT_INTERACTIONS = ELEMENT_INTERACTIONS;
window.INTERACTION_INDEX = INTERACTION_INDEX;
window.getInteractions = getInteractions;
window.getInteractionsForElement = getInteractionsForElement;
window.getInteractionsByPhase = getInteractionsByPhase;
