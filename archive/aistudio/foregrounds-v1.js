// Archived from www/js/main.js on 2026-11-01: the AI Studio inline foreground items,
// replaced by the layered scenery modules (meadow-scenery.js, ocean-scenery.js, chapter-scenery.js).
const CHAPTER_FOREGROUNDS = [
  // 0: Meadow (rendered by MeadowScenery, meadow-scenery.js)
  '',
  // 1: Ocean (rendered by OceanScenery, ocean-scenery.js)
  '',
  // 2: Frost (Snowman, Snow-covered Evergreens, Frosted Icicles & Drifting Snowflakes)
  `
    <!-- Hanging Frosted Icicles across top -->
    <div class="fg-item" style="top: 0; left: 0; right: 0; height: 32px; opacity: 0.9;">
      <svg viewBox="0 0 400 32" preserveAspectRatio="none" style="width:100%;height:100%;">
        <polygon points="0,0 12,18 24,0 42,26 60,0 85,22 110,0 145,30 180,0 215,20 250,0 285,28 320,0 355,18 390,0 400,0 400,0 0,0" fill="#bae6fd" opacity="0.6"/>
        <polygon points="20,0 35,16 50,0 95,20 140,0 200,22 260,0 305,20 350,0" fill="#ffffff" opacity="0.85"/>
      </svg>
    </div>
    <!-- Detailed Snowman Bottom Right -->
    <div class="fg-item" style="bottom: 8px; right: 12px; width: 56px; height: 72px; opacity: 0.95; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg viewBox="0 0 60 76" style="width:100%;height:100%;">
        <circle cx="30" cy="54" r="19" fill="#e0f2fe" stroke="#bae6fd" stroke-width="1.5"/>
        <circle cx="30" cy="27" r="14" fill="#f0f9ff" stroke="#bae6fd" stroke-width="1.5"/>
        <circle cx="25" cy="24" r="1.6" fill="#1e293b"/><circle cx="35" cy="24" r="1.6" fill="#1e293b"/>
        <polygon points="30,27 20,30 30,31" fill="#ea580c"/>
        <path d="M20,36 Q30,40 40,36 L43,45 L37,44 L37,38 Q30,41 23,38 Z" fill="#0284c7"/>
        <rect x="22" y="10" width="16" height="6" fill="#334155" rx="1"/>
        <rect x="25" y="2" width="10" height="9" fill="#1e293b" rx="1"/>
        <circle cx="30" cy="46" r="1.5" fill="#334155"/>
        <circle cx="30" cy="53" r="1.5" fill="#334155"/>
      </svg>
    </div>
    <!-- Frosted Pine Tree Bottom Left -->
    <div class="fg-item" style="bottom: 6px; left: 10px; width: 48px; height: 60px; opacity: 0.85; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.3));">
      <svg viewBox="0 0 44 56" fill="none">
        <polygon points="22,6 36,22 8,22" fill="#0284c7" opacity="0.6"/>
        <polygon points="22,4 34,16 10,16" fill="#ffffff" opacity="0.9"/>
        <polygon points="22,18 40,36 4,36" fill="#0369a1" opacity="0.6"/>
        <polygon points="22,16 38,28 6,28" fill="#ffffff" opacity="0.9"/>
        <rect x="19" y="36" width="6" height="16" fill="#78350f" rx="1"/>
      </svg>
    </div>
    <!-- Drifting crystalline snowflakes -->
    <div class="fg-item" style="top: 20%; left: 20%; animation: fgSnowFall 7s linear infinite; font-size: 16px; color: #e0f2fe;">${ic('snow', 'fx-ic')}</div>
    <div class="fg-item" style="top: 10%; right: 28%; animation: fgSnowFall 8.5s linear 2.5s infinite; font-size: 14px; color: #e0f2fe;">${ic('snow', 'fx-ic')}</div>
    <div class="fg-item" style="top: 35%; left: 45%; animation: fgSnowFall 6.5s linear 4s infinite; font-size: 12px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
  `,
  // 3: Canyon (Multi-arm Saguaro Cactus, Mesa Arch, Tumbleweed & Desert Glow)
  `
    <!-- Multi-arm Saguaro Cactus with Blossom (Bottom Left) -->
    <div class="fg-item" style="bottom: 4px; left: 10px; width: 48px; height: 72px; opacity: 0.88; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.4));">
      <svg viewBox="0 0 48 72" fill="none">
        <path d="M24,72 L24,14 Q24,7 28,7 Q32,7 32,14 L32,72" fill="#c2410c"/>
        <path d="M14,42 L14,28 Q14,22 20,22 L24,22" stroke="#ea580c" stroke-width="5" stroke-linecap="round"/>
        <path d="M32,34 L36,34 Q42,34 42,28 L42,18" stroke="#ea580c" stroke-width="5" stroke-linecap="round"/>
        <!-- Desert flower on arm -->
        <circle cx="42" cy="16" r="3.5" fill="#f43f5e"/>
        <circle cx="42" cy="16" r="1.5" fill="#fef08a"/>
      </svg>
    </div>
    <!-- Red Rock Mesa Arch (Bottom Right) -->
    <div class="fg-item" style="bottom: 2px; right: 12px; width: 64px; height: 50px; opacity: 0.8; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
      <svg viewBox="0 0 64 50" fill="none">
        <path d="M6,50 L14,18 L32,12 L50,18 L58,50 Z" fill="#9a3412"/>
        <path d="M22,50 Q32,24 42,50 Z" fill="rgba(0,0,0,0.4)"/>
      </svg>
    </div>
    <!-- Rolling Desert Tumbleweed -->
    <div class="fg-item" style="bottom: 6px; animation: tumbleRoll 14s linear infinite; width: 26px; height: 26px; opacity: 0.7;">
      <svg viewBox="0 0 30 30" fill="none">
        <circle cx="15" cy="15" r="12" stroke="#d97706" stroke-width="1.8" stroke-dasharray="3 3"/>
        <path d="M5,15 Q15,5 25,15 Q15,25 5,15" stroke="#b45309" stroke-width="1.4"/>
        <path d="M15,5 Q25,15 15,25 Q5,15 15,5" stroke="#92400e" stroke-width="1.4"/>
      </svg>
    </div>
  `,
  // 4: Candy (Swirled Lollipop, Glossy Striped Candy Cane, Wrapped Bonbon, Gumdrops & Sweet Heart)
  `
    <!-- Giant Swirled Lollipop on Stick (Top Left) -->
    <div class="fg-item" style="top: 14%; left: 8%; animation: candyBob 3.8s ease-in-out infinite alternate; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.35));">
      <svg width="42" height="66" viewBox="0 0 42 66" fill="none">
        <line x1="21" y1="36" x2="21" y2="66" stroke="#f1f5f9" stroke-width="3.5" stroke-linecap="round"/>
        <circle cx="21" cy="21" r="19" fill="#ec4899"/>
        <path d="M21,5 C29,5 37,13 37,21 C37,29 29,37 21,37 C13,37 5,29 5,21" stroke="#fef08a" stroke-width="4.5" fill="none" stroke-linecap="round"/>
        <path d="M21,10 C26,10 32,15 32,21 C32,27 26,32 21,32 C16,32 10,27 10,21" stroke="#38bdf8" stroke-width="3.5" fill="none" stroke-linecap="round"/>
        <circle cx="21" cy="21" r="4.5" fill="#f43f5e"/>
        <circle cx="15" cy="14" r="2" fill="#ffffff" opacity="0.8"/>
      </svg>
    </div>

    <!-- Glossy Peppermint Candy Cane with Bow (Bottom Right) -->
    <div class="fg-item" style="bottom: 4px; right: 10px; width: 44px; height: 72px; opacity: 0.95; filter: drop-shadow(0 4px 8px rgba(0,0,0,0.4));">
      <svg viewBox="0 0 44 72" fill="none">
        <path d="M16,72 L16,24 Q16,8 28,8 Q40,8 40,24 L40,32" stroke="#e11d48" stroke-width="7" stroke-linecap="round"/>
        <path d="M16,72 L16,24 Q16,8 28,8 Q40,8 40,24 L40,32" stroke="#ffffff" stroke-width="7" stroke-linecap="round" stroke-dasharray="9 9"/>
        <path d="M14,68 L14,24 Q14,10 28,10 Q38,10 38,24" stroke="rgba(255,255,255,0.6)" stroke-width="1.8" fill="none"/>
        <circle cx="16" cy="42" r="3.5" fill="#f472b6"/>
        <ellipse cx="11" cy="40" rx="4.5" ry="2.5" fill="#fb7185" transform="rotate(-20 11 40)"/>
        <ellipse cx="21" cy="40" rx="4.5" ry="2.5" fill="#fb7185" transform="rotate(20 21 40)"/>
      </svg>
    </div>

    <!-- Wrapped Strawberry Bonbon (Mid Right) -->
    <div class="fg-item" style="top: 38%; right: 8%; animation: fgFloatSway 4.5s ease-in-out infinite alternate; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg width="46" height="28" viewBox="0 0 46 28" fill="none">
        <polygon points="12,14 2,4 5,14 2,24" fill="#fb7185" opacity="0.85"/>
        <polygon points="12,14 4,7 6,14 4,21" fill="#fbcfe8" opacity="0.9"/>
        <polygon points="34,14 44,4 41,14 44,24" fill="#fb7185" opacity="0.85"/>
        <polygon points="34,14 42,7 40,14 42,21" fill="#fbcfe8" opacity="0.9"/>
        <ellipse cx="23" cy="14" rx="12" ry="9" fill="#f43f5e"/>
        <ellipse cx="23" cy="14" rx="10" ry="7" fill="#fb7185"/>
        <path d="M16,11 Q23,7 30,11" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.8"/>
      </svg>
    </div>

    <!-- Sugar Gumdrops Cluster (Bottom Left) -->
    <div class="fg-item" style="bottom: 4px; left: 10px; width: 56px; height: 42px; opacity: 0.92; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg viewBox="0 0 56 42" fill="none">
        <path d="M6,42 C6,24 18,20 20,20 C22,20 34,24 34,42 Z" fill="#2dd4bf"/>
        <circle cx="16" cy="28" r="1.1" fill="#ffffff" opacity="0.9"/>
        <circle cx="24" cy="32" r="1.2" fill="#ffffff" opacity="0.9"/>
        <circle cx="14" cy="36" r="0.9" fill="#ffffff" opacity="0.8"/>
        <path d="M26,42 C26,22 38,18 40,18 C42,18 54,22 54,42 Z" fill="#f472b6"/>
        <circle cx="36" cy="27" r="1.1" fill="#ffffff" opacity="0.95"/>
        <circle cx="44" cy="31" r="1.2" fill="#ffffff" opacity="0.95"/>
        <circle cx="34" cy="35" r="0.9" fill="#ffffff" opacity="0.8"/>
        <ellipse cx="27" cy="37" rx="9" ry="5" fill="#facc15"/>
        <path d="M21,36 Q27,34 33,36" stroke="#ffffff" stroke-width="1.2" stroke-linecap="round" opacity="0.85"/>
      </svg>
    </div>

    <!-- Sweet Conversation Candy Heart (Top Right) -->
    <div class="fg-item" style="top: 18%; right: 10%; animation: fgFloatSway 4.2s ease-in-out 1s infinite alternate; filter: drop-shadow(0 3px 6px rgba(0,0,0,0.35));">
      <svg width="28" height="26" viewBox="0 0 28 26">
        <path d="M14,24 C14,24 2,16 2,8 C2,3 6,0 10,0 C12,0 14,2 14,4 C14,2 16,0 18,0 C22,0 26,3 26,8 C26,16 14,24 14,24 Z" fill="#f472b6"/>
        <path d="M14,22 C14,22 4,15 4,8 C4,4 7,2 10,2 C12,2 14,3 14,5 C14,3 16,2 18,2 C21,2 24,4 24,8 C24,15 14,22 14,22 Z" fill="#fbcfe8"/>
        <circle cx="8" cy="6" r="1.5" fill="#ffffff" opacity="0.8"/>
      </svg>
    </div>
  `,
  // 5: Jungle (Cascading Orchid Vines, Split-leaf Monstera, Perched Toucan & Glowing Spores)
  `
    <!-- Cascading jungle vines from top left -->
    <div class="fg-item" style="top: 0; left: 16px; width: 48px; height: 86px; opacity: 0.9; filter: drop-shadow(0 2px 5px rgba(0,0,0,0.4));">
      <svg viewBox="0 0 48 86" fill="none">
        <path d="M15,0 Q10,38 28,52 Q38,68 22,86" stroke="#16a34a" stroke-width="2.6"/>
        <ellipse cx="23" cy="30" rx="8" ry="4.5" fill="#22c55e" transform="rotate(-25 23 30)"/>
        <ellipse cx="27" cy="58" rx="9" ry="5" fill="#4ade80" transform="rotate(30 27 58)"/>
        <!-- Pink tropical orchid blossom -->
        <circle cx="28" cy="52" r="5" fill="#f43f5e"/>
        <circle cx="28" cy="52" r="2.5" fill="#fef08a"/>
      </svg>
    </div>
    <!-- Cascading vines top right -->
    <div class="fg-item" style="top: 0; right: 20px; width: 44px; height: 70px; opacity: 0.85;">
      <svg viewBox="0 0 44 70" fill="none">
        <path d="M26,0 Q32,28 16,48 Q6,58 20,70" stroke="#15803d" stroke-width="2.6"/>
        <ellipse cx="24" cy="26" rx="8" ry="4.5" fill="#22c55e" transform="rotate(20 24 26)"/>
      </svg>
    </div>
    <!-- Split-leaf Monstera bottom right -->
    <div class="fg-item" style="bottom: 0; right: 10px; width: 56px; height: 50px; opacity: 0.85; filter: drop-shadow(0 2px 4px rgba(0,0,0,0.35));">
      <svg viewBox="0 0 56 50" fill="none">
        <path d="M12,50 C12,25 35,10 46,14 C52,24 50,42 46,50 Z" fill="#15803d"/>
        <line x1="12" y1="50" x2="46" y2="14" stroke="#4ade80" stroke-width="1.8"/>
      </svg>
    </div>
    <!-- Floating jungle spores -->
    <div class="fg-item" style="top: 35%; right: 26%; animation: fireflyPulse 3.8s ease-in-out infinite; font-size: 14px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
  `,
  // 6: Volcano (Molten Basalt Lava Crags, Rising Embers & Glowing Ash)
  `
    <div class="fg-item" style="bottom: 0; left: 0; right: 0; height: 28px; opacity: 0.95;">
      <svg viewBox="0 0 400 28" preserveAspectRatio="none" style="width:100%;height:100%;">
        <polygon points="0,28 0,16 60,22 130,12 210,24 290,14 360,20 400,10 400,28" fill="#180404"/>
        <path d="M0,22 Q80,14 160,20 Q270,12 400,18" stroke="#ef4444" stroke-width="2.5" fill="none" opacity="0.95"/>
        <circle cx="130" cy="18" r="3.5" fill="#ff7849" filter="drop-shadow(0 0 6px #ff4500)"/>
        <circle cx="290" cy="20" r="3" fill="#ffb703" filter="drop-shadow(0 0 6px #ff4500)"/>
      </svg>
    </div>
    <div class="fg-item" style="bottom: 18px; left: 22%; animation: fgEmberRise 3.5s ease-in-out infinite; font-size: 15px; color: #ff7849;">${ic('flame', 'fx-ic')}</div>
    <div class="fg-item" style="bottom: 16px; right: 26%; animation: fgEmberRise 4.2s ease-in-out 1.2s infinite; font-size: 13px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
    <div class="fg-item" style="bottom: 22px; left: 52%; animation: fgEmberRise 4.8s ease-in-out 2.4s infinite; font-size: 14px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
  `,
  // 7: Night (Hanging Amber Lantern with Candle Glow, Pine Boughs & Pulsing Fireflies)
  `
    <div class="fg-item" style="top: 0; right: 18px; width: 38px; height: 60px; opacity: 0.95; filter: drop-shadow(0 0 12px rgba(245,158,11,0.6));">
      <svg viewBox="0 0 38 60" fill="none">
        <line x1="19" y1="0" x2="19" y2="22" stroke="#64748b" stroke-width="1.8"/>
        <rect x="9" y="22" width="20" height="26" rx="4" fill="#fbbf24" stroke="#d97706" stroke-width="2"/>
        <ellipse cx="19" cy="35" rx="4.5" ry="6" fill="#fef08a"/>
        <circle cx="19" cy="35" r="2" fill="#ffffff"/>
      </svg>
    </div>
    <!-- Pine branch top left -->
    <div class="fg-item" style="top: 0; left: 10px; width: 48px; height: 42px; opacity: 0.8;">
      <svg viewBox="0 0 48 42" fill="none">
        <path d="M0,8 Q24,14 46,18" stroke="#334155" stroke-width="2"/>
        <polygon points="12,11 8,24 16,24" fill="#1e293b"/>
        <polygon points="24,14 20,28 28,28" fill="#1e293b"/>
        <polygon points="36,17 32,32 40,32" fill="#1e293b"/>
      </svg>
    </div>
    <!-- Floating pulsing fireflies -->
    <div class="fg-item" style="top: 40%; left: 18%; animation: fireflyPulse 2.8s ease-in-out infinite; font-size: 14px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
    <div class="fg-item" style="top: 58%; right: 22%; animation: fireflyPulse 3.5s ease-in-out 1.2s infinite; font-size: 12px; color: #fde68a;">${ic('star', 'fx-ic')}</div>
    <div class="fg-item" style="top: 26%; right: 42%; animation: fireflyPulse 3.2s ease-in-out 2s infinite; font-size: 13px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
  `,
  // 8: Neon (Cyberpunk Circuit Traces & Floating Holographic Diamond)
  `
    <div class="fg-item" style="top: 8px; left: 8px; width: 50px; height: 50px; opacity: 0.85;">
      <svg viewBox="0 0 50 50" fill="none">
        <path d="M0,15 L28,15 L38,25 L38,50" stroke="#2ef0c6" stroke-width="2.4" filter="drop-shadow(0 0 4px #2ef0c6)"/>
        <circle cx="38" cy="46" r="3" fill="#ff2a85" filter="drop-shadow(0 0 6px #ff2a85)"/>
        <circle cx="28" cy="15" r="2.5" fill="#00ffff"/>
      </svg>
    </div>
    <!-- Floating Hologram Diamond Prism -->
    <div class="fg-item" style="top: 35%; right: 12%; animation: fgFloatSway 4s ease-in-out infinite alternate; opacity: 0.85;">
      <svg width="26" height="26" viewBox="0 0 26 26" fill="none">
        <polygon points="13,2 24,13 13,24 2,13" stroke="#ff2a85" stroke-width="2" fill="rgba(255,42,133,0.18)" filter="drop-shadow(0 0 8px #ff2a85)"/>
        <circle cx="13" cy="13" r="2.5" fill="#2ef0c6"/>
      </svg>
    </div>
  `,
  // 9: Galaxy (Saturn-like Ringed Planet, Space Satellite & Cosmic Shooting Star)
  `
    <!-- Detailed Saturn Planet Top Right -->
    <div class="fg-item" style="top: 14px; right: 14px; width: 54px; height: 38px; opacity: 0.85; filter: drop-shadow(0 0 10px rgba(255,209,102,0.5));">
      <svg viewBox="0 0 54 38" fill="none">
        <circle cx="27" cy="19" r="10" fill="#ffd166"/>
        <ellipse cx="27" cy="19" rx="24" ry="6" stroke="#f59e0b" stroke-width="2.5" transform="rotate(-20 27 19)"/>
        <ellipse cx="27" cy="19" rx="21" ry="4.5" stroke="#fef08a" stroke-width="1.2" transform="rotate(-20 27 19)"/>
      </svg>
    </div>
    <!-- Orbiting Satellite -->
    <div class="fg-item" style="top: 42%; left: 12%; animation: fgFloatSway 5s ease-in-out infinite alternate; opacity: 0.8;">
      <svg width="28" height="24" viewBox="0 0 28 24" fill="none">
        <rect x="11" y="9" width="6" height="6" fill="#e2e8f0" stroke="#94a3b8" stroke-width="1"/>
        <line x1="3" y1="12" x2="11" y2="12" stroke="#38bdf8" stroke-width="2.5"/>
        <line x1="17" y1="12" x2="25" y2="12" stroke="#38bdf8" stroke-width="2.5"/>
        <circle cx="14" cy="9" r="1.5" fill="#ef4444"/>
      </svg>
    </div>
    <!-- Shooting Star Spark -->
    <div class="fg-item" style="top: 28%; right: 38%; animation: fireflyPulse 4s ease-in-out 1.5s infinite; font-size: 14px; color: #fde68a;">${ic('sparkle', 'fx-ic')}</div>
  `,
];
