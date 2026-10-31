export const RAW = {
  goldfish: String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 500 500" width="100%" height="100%">
  <defs>
    <!-- Body Gradients -->
    <radialGradient id="bodyBase" cx="58%" cy="42%" r="58%">
      <stop offset="0%" stop-color="#ffdc73" />
      <stop offset="35%" stop-color="#ff9924" />
      <stop offset="75%" stop-color="#e05300" />
      <stop offset="100%" stop-color="#9e2000" />
    </radialGradient>

    <radialGradient id="bellyGlow" cx="62%" cy="65%" r="48%">
      <stop offset="0%" stop-color="#fff5dc" />
      <stop offset="45%" stop-color="#ffd599" />
      <stop offset="80%" stop-color="#fca0a6" />
      <stop offset="100%" stop-color="#d4619d" />
    </radialGradient>

    <!-- Translucent Fin Gradients -->
    <linearGradient id="tailGrad" x1="100%" y1="50%" x2="0%" y2="50%">
      <stop offset="0%" stop-color="#c9387a" />
      <stop offset="30%" stop-color="#f05a36" />
      <stop offset="70%" stop-color="#ffaa3b" />
      <stop offset="100%" stop-color="#ffea9f" />
    </linearGradient>

    <linearGradient id="finDorsalGrad" x1="30%" y1="100%" x2="50%" y2="0%">
      <stop offset="0%" stop-color="#cf3075" stop-opacity="0.85" />
      <stop offset="45%" stop-color="#f57627" stop-opacity="0.9" />
      <stop offset="85%" stop-color="#ffca61" stop-opacity="0.95" />
      <stop offset="100%" stop-color="#fff5cc" />
    </linearGradient>

    <linearGradient id="pectoralGrad" x1="20%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#ff9d2b" />
      <stop offset="50%" stop-color="#f25549" />
      <stop offset="85%" stop-color="#c94489" />
      <stop offset="100%" stop-color="#ffe3eb" />
    </linearGradient>

    <!-- Eye Gradients -->
    <radialGradient id="eyeSclera" cx="45%" cy="40%" r="50%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="75%" stop-color="#eef2f7" />
      <stop offset="100%" stop-color="#c5d0dc" />
    </radialGradient>

    <radialGradient id="eyeIris" cx="42%" cy="38%" r="52%">
      <stop offset="0%" stop-color="#a67051" />
      <stop offset="40%" stop-color="#542e1b" />
      <stop offset="75%" stop-color="#241108" />
      <stop offset="100%" stop-color="#0a0300" />
    </radialGradient>

    <!-- Soft Ambient Shadow -->
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>

    <style>
      /* Smooth organic idle swimming motions */
      #fish-group {
        animation: swimFloat 3.8s ease-in-out infinite;
        transform-origin: 290px 240px;
      }
      #tail-group {
        animation: tailWiggle 1.9s ease-in-out infinite;
        transform-origin: 200px 250px;
      }
      #dorsal-fin {
        animation: dorsalWave 2.8s ease-in-out infinite;
        transform-origin: 260px 180px;
      }
      #pectoral-fin {
        animation: pectoralFlutter 1.9s ease-in-out infinite;
        transform-origin: 300px 300px;
      }
      #pelvic-fin {
        animation: pelvicSway 2.5s ease-in-out infinite;
        transform-origin: 310px 350px;
      }
      #eye-pupil {
        animation: eyeLook 5.5s ease-in-out infinite;
        transform-origin: 375px 235px;
      }
      .bubble {
        animation: riseBubble 4s linear infinite;
      }
      .b2 { animation-delay: 1.4s; }
      .b3 { animation-delay: 2.7s; }

      @keyframes swimFloat {
        0%, 100% {
          transform: translate(0px, 0px) rotate(0deg);
        }
        25% {
          transform: translate(-6px, -12px) rotate(-2deg);
        }
        50% {
          transform: translate(-10px, 3px) rotate(1.5deg);
        }
        75% {
          transform: translate(-4px, -8px) rotate(-1deg);
        }
      }

      @keyframes tailWiggle {
        0%, 100% {
          transform: rotate(0deg) skewY(0deg) scaleX(1);
        }
        30% {
          transform: rotate(8deg) skewY(5deg) scaleX(0.93);
        }
        70% {
          transform: rotate(-9deg) skewY(-6deg) scaleX(0.91);
        }
      }

      @keyframes dorsalWave {
        0%, 100% {
          transform: rotate(0deg) skewX(0deg);
        }
        50% {
          transform: rotate(-4deg) skewX(4deg) scaleY(1.04);
        }
      }

      @keyframes pectoralFlutter {
        0%, 100% {
          transform: rotate(0deg) scale(1);
        }
        35% {
          transform: rotate(-14deg) scale(0.96, 1.05);
        }
        70% {
          transform: rotate(8deg) scale(1.02, 0.97);
        }
      }

      @keyframes pelvicSway {
        0%, 100% {
          transform: rotate(0deg);
        }
        50% {
          transform: rotate(7deg) skewX(-4deg);
        }
      }

      @keyframes eyeLook {
        0%, 35%, 100% {
          transform: translate(0px, 0px);
        }
        40%, 60% {
          transform: translate(-3px, 2px);
        }
        65%, 85% {
          transform: translate(2px, -1px);
        }
      }

      @keyframes riseBubble {
        0% {
          opacity: 0;
          transform: translate(0, 0) scale(0.3);
        }
        20% {
          opacity: 0.7;
        }
        80% {
          opacity: 0.7;
        }
        100% {
          opacity: 0;
          transform: translate(35px, -180px) scale(1.2);
        }
      }
    </style>
  </defs>

  <!-- Animated Bubbles near the mouth -->
  <g id="bubbles">
    <circle class="bubble" cx="445" cy="265" r="7" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.6" />
    <circle class="bubble b2" cx="440" cy="270" r="5" fill="none" stroke="#ffffff" stroke-width="1.5" opacity="0.6" />
    <circle class="bubble b3" cx="448" cy="262" r="9" fill="none" stroke="#ffffff" stroke-width="2" opacity="0.6" />
  </g>

  <!-- Complete Fish Rig -->
  <g id="fish-group">
    
    <!-- DORSAL FIN (TOP) -->
    <g id="dorsal-fin">
      <path d="M 205,210 C 190,165 210,95 260,80 C 295,70 330,105 355,145 C 330,135 290,130 250,150 C 225,162 212,185 205,210 Z" fill="url(#finDorsalGrad)" opacity="0.92" />
      <!-- Soft ruffled edges -->
      <path d="M 230,120 C 245,100 270,95 290,105 C 315,115 340,130 355,145" fill="none" stroke="#ffe8c7" stroke-width="3" stroke-linecap="round" opacity="0.75" />
      <path d="M 235,145 C 265,130 295,130 325,150" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.5" />
    </g>

    <!-- PELVIC FIN (BOTTOM BACK) -->
    <g id="pelvic-fin">
      <path d="M 315,355 C 310,385 320,410 345,405 C 365,400 370,380 365,350 C 350,358 330,360 315,355 Z" fill="url(#pectoralGrad)" opacity="0.8" />
      <path d="M 330,370 C 340,390 355,395 365,375" fill="none" stroke="#ffdeed" stroke-width="2" stroke-linecap="round" opacity="0.7" />
    </g>

    <!-- TAIL (LARGE LAYERED RUFFLED FINS) -->
    <g id="tail-group">
      <!-- Upper tail plume -->
      <path d="M 205,250 C 170,220 115,150 75,120 C 50,100 45,130 65,160 C 90,200 130,225 155,250 C 120,250 80,265 65,300 C 50,335 60,395 90,400 C 125,405 160,330 205,265 Z" fill="url(#tailGrad)" opacity="0.9" />
      
      <!-- Translucent wavy tail glow and frills -->
      <path d="M 75,120 C 60,150 70,185 85,215 C 105,250 145,260 175,255" fill="none" stroke="#ffe599" stroke-width="4.5" stroke-linecap="round" opacity="0.75" />
      <path d="M 65,160 C 95,190 125,230 195,252" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.6" />
      
      <!-- Lower tail plume accent -->
      <path d="M 65,300 C 75,340 100,375 125,365 C 150,355 170,315 185,280" fill="none" stroke="#ffc0dc" stroke-width="3.5" stroke-linecap="round" opacity="0.7" />
      <path d="M 90,400 C 115,390 145,340 175,290" fill="none" stroke="#ffd9a6" stroke-width="2" stroke-linecap="round" opacity="0.65" />
    </g>

    <!-- MAIN CHUBBY GOLDFISH BODY -->
    <g id="body">
      <!-- Base shape -->
      <path d="M 195,255 C 180,185 240,115 330,115 C 410,115 455,175 455,245 C 455,315 405,375 325,375 C 235,375 195,305 195,255 Z" fill="url(#bodyBase)" />
      
      <!-- Cute plump belly gradient overlay -->
      <path d="M 235,275 C 220,335 270,375 335,375 C 405,375 450,330 455,260 C 420,295 385,310 330,305 C 280,300 250,285 235,275 Z" fill="url(#bellyGlow)" opacity="0.95" />

      <!-- Cream / Rosy Cheek Bulge -->
      <ellipse cx="370" cy="290" rx="45" ry="32" fill="#ffd199" opacity="0.6" filter="url(#softGlow)" />
      <circle cx="395" cy="295" r="15" fill="#ff7698" opacity="0.35" filter="url(#softGlow)" />

      <!-- Friendly Smile -->
      <path d="M 425,268 C 435,275 448,272 452,266" fill="none" stroke="#7a2500" stroke-width="3" stroke-linecap="round" />

      <!-- Body Highlights (Candy 3D shine) -->
      <path d="M 260,135 C 305,120 355,130 380,145 C 350,135 300,132 265,145 C 255,148 253,138 260,135 Z" fill="#ffffff" opacity="0.65" />
      <ellipse cx="330" cy="140" rx="30" ry="10" transform="rotate(-10 330 140)" fill="#ffffff" opacity="0.45" />
    </g>

    <!-- BIG CUTE ANIME-STYLE EYE -->
    <g id="eye">
      <!-- Sclera base -->
      <ellipse cx="375" cy="235" rx="36" ry="42" fill="url(#eyeSclera)" />
      <!-- Soft ambient shadow around socket -->
      <path d="M 345,215 C 360,195 400,198 412,225" fill="none" stroke="#bd5817" stroke-width="4.5" stroke-linecap="round" opacity="0.6" />

      <!-- Pupil & Highlights (animated) -->
      <g id="eye-pupil">
        <ellipse cx="377" cy="236" rx="31" ry="36" fill="url(#eyeIris)" />
        <!-- Big Top-Right Highlight -->
        <ellipse cx="388" cy="220" rx="13" ry="16" transform="rotate(-15 388 220)" fill="#ffffff" />
        <!-- Soft Secondary Catchlights -->
        <circle cx="363" cy="254" r="7" fill="#ffffff" opacity="0.85" />
        <circle cx="394" cy="250" r="4" fill="#ffffff" opacity="0.7" />
      </g>
    </g>

    <!-- PECTORAL FIN (FOREGROUND FLUTTERING FIN) -->
    <g id="pectoral-fin">
      <path d="M 300,285 C 300,285 270,340 245,395 C 275,415 305,375 320,340 C 335,305 325,285 300,285 Z" fill="url(#pectoralGrad)" opacity="0.95" />
      <!-- Glossy rib and ridge edge -->
      <path d="M 300,285 C 285,325 260,375 250,395 C 265,405 285,385 305,350 C 320,320 322,295 300,285 Z" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.6" />
      <path d="M 280,335 C 270,365 260,385 255,395" fill="none" stroke="#ffe3f0" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
    </g>

  </g>
</svg>`,
  clownfish: String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="100%" height="100%">
  <defs>
    <!-- Animations -->
    <style>
      #whole-fish {
        animation: fishFloat 3.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 55% 50%;
      }
      #tail {
        animation: tailWiggle 1.7s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 94% 50%;
      }
      #dorsal-fin {
        animation: dorsalWave 2.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 40% 90%;
      }
      #pectoral-fin {
        animation: pectoralFlutter 1.7s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 30% 25%;
      }
      #pelvic-fins {
        animation: pelvicIdle 2.5s ease-in-out infinite alternate;
        transform-box: fill-box;
        transform-origin: 50% 10%;
      }

      @keyframes fishFloat {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        35% { transform: translateY(-12px) rotate(-1.5deg); }
        70% { transform: translateY(9px) rotate(1.2deg); }
      }

      @keyframes tailWiggle {
        0%, 100% { transform: rotate(0deg) skewY(0deg) scaleX(1); }
        32% { transform: rotate(7deg) skewY(4deg) scaleX(0.96); }
        68% { transform: rotate(-7deg) skewY(-4deg) scaleX(0.96); }
      }

      @keyframes dorsalWave {
        0%, 100% { transform: rotate(0deg) skewX(0deg); }
        50% { transform: rotate(-4.5deg) skewX(3deg); }
      }

      @keyframes pectoralFlutter {
        0%, 100% { transform: rotate(0deg) scale(1); }
        35% { transform: rotate(-12deg) scale(0.95, 1.05); }
        70% { transform: rotate(8deg) scale(1.03, 0.97); }
      }

      @keyframes pelvicIdle {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(5deg) skewX(-2deg); }
      }
    </style>

    <!-- Filters for Glow & Gloss -->
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="4" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>
    <filter id="cheekGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3.5" />
    </filter>

    <!-- Elongated Oval Body Shading Gradients -->
    <radialGradient id="bodyGrad" cx="70%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#ffb342" />
      <stop offset="28%" stop-color="#ff7f16" />
      <stop offset="68%" stop-color="#f54b14" />
      <stop offset="90%" stop-color="#c92a10" />
      <stop offset="100%" stop-color="#8a140f" />
    </radialGradient>

    <radialGradient id="bodyRimDark" cx="50%" cy="50%" r="50%">
      <stop offset="78%" stop-color="#851610" stop-opacity="0" />
      <stop offset="94%" stop-color="#881510" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#540808" stop-opacity="0.95" />
    </radialGradient>

    <!-- White Stripe Gradient -->
    <linearGradient id="stripeGrad" x1="0%" y1="0%" x2="70%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="75%" stop-color="#f8fafc" />
      <stop offset="90%" stop-color="#e2e8f0" />
      <stop offset="100%" stop-color="#cbd5e1" />
    </linearGradient>

    <!-- Jelly / Candy Fin Gradients -->
    <linearGradient id="finPinkGrad" x1="0%" y1="100%" x2="60%" y2="0%">
      <stop offset="0%" stop-color="#d63f68" />
      <stop offset="30%" stop-color="#f2667d" />
      <stop offset="70%" stop-color="#ff9999" />
      <stop offset="90%" stop-color="#ffc2be" />
      <stop offset="100%" stop-color="#fff0ea" />
    </linearGradient>

    <linearGradient id="tailGrad" x1="100%" y1="50%" x2="0%" y2="50%">
      <stop offset="0%" stop-color="#c93863" />
      <stop offset="25%" stop-color="#ea576f" />
      <stop offset="65%" stop-color="#ff898b" />
      <stop offset="88%" stop-color="#ffb7a8" />
      <stop offset="100%" stop-color="#ffe6d9" />
    </linearGradient>

    <linearGradient id="pectoralGrad" x1="10%" y1="10%" x2="90%" y2="90%">
      <stop offset="0%" stop-color="#ffb5b0" />
      <stop offset="45%" stop-color="#f7778b" />
      <stop offset="85%" stop-color="#d94165" />
      <stop offset="100%" stop-color="#a81f44" />
    </linearGradient>

    <!-- Big Anime Eye Gradients -->
    <radialGradient id="eyeSclera" cx="45%" cy="38%" r="55%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="75%" stop-color="#f1f5f9" />
      <stop offset="100%" stop-color="#cbd5e1" />
    </radialGradient>

    <radialGradient id="eyeIris" cx="42%" cy="36%" r="56%">
      <stop offset="0%" stop-color="#5b7fff" />
      <stop offset="35%" stop-color="#2d3f9f" />
      <stop offset="70%" stop-color="#141757" />
      <stop offset="92%" stop-color="#0a0b2e" />
      <stop offset="100%" stop-color="#030414" />
    </radialGradient>

    <radialGradient id="eyeLavenderCrescent" cx="50%" cy="85%" r="50%">
      <stop offset="0%" stop-color="#c4b5fd" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#818cf8" stop-opacity="0.65" />
      <stop offset="100%" stop-color="#312e81" stop-opacity="0" />
    </radialGradient>

    <!-- Oval Body Clip for Stripes -->
    <clipPath id="bodyClip">
      <path d="M 188,315 C 188,212 278,145 400,145 C 516,145 568,215 568,320 C 568,422 510,482 400,482 C 278,482 188,418 188,315 Z" />
    </clipPath>
  </defs>

  <!-- Animated Character Root -->
  <g id="whole-fish">

    <!-- ============================================================ -->
    <!-- 1. TAIL FIN                                                  -->
    <!-- ============================================================ -->
    <g id="tail">
      <path d="M 215,310 C 190,270 150,225 108,220 C 68,215 58,260 78,295 C 52,305 52,350 78,365 C 58,398 68,445 108,440 C 150,435 190,385 215,340 Z" fill="url(#tailGrad)" opacity="0.95" />
      
      <!-- Outer Glossy Rim Glow -->
      <path d="M 200,285 C 170,245 138,225 108,220 C 68,215 58,260 78,295 C 52,305 52,350 78,365 C 58,398 68,445 108,440 C 138,435 170,410 200,365" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.85" />
      <path d="M 200,285 C 170,245 138,225 108,220 C 68,215 58,260 78,295 C 52,305 52,350 78,365 C 58,398 68,445 108,440 C 138,435 170,410 200,365" fill="none" stroke="#ffa3b8" stroke-width="7" stroke-linecap="round" opacity="0.4" />

      <!-- Interior Radiating Jelly Ruffle Ripples -->
      <path d="M 205,305 C 168,275 130,260 98,255" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.55" />
      <path d="M 208,322 C 162,320 124,325 88,330" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.6" />
      <path d="M 205,340 C 168,370 130,385 98,400" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.55" />

      <!-- Specular Gloss Drops on Lobes -->
      <ellipse cx="85" cy="255" rx="14" ry="9" transform="rotate(-20 85 255)" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
      <ellipse cx="74" cy="330" rx="12" ry="7" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
      <ellipse cx="88" cy="405" rx="14" ry="9" transform="rotate(20 88 405)" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
    </g>

    <!-- ============================================================ -->
    <!-- 2. DORSAL FIN                                                -->
    <!-- ============================================================ -->
    <g id="dorsal-fin">
      <path d="M 225,268 C 218,212 250,158 298,146 C 326,140 348,150 365,138 C 392,118 440,126 456,168 C 466,192 462,218 450,235 C 378,190 298,215 225,268 Z" fill="url(#finPinkGrad)" opacity="0.95" />
      
      <!-- Luminous Top Edge -->
      <path d="M 235,236 C 235,190 268,155 304,150 C 330,146 348,152 368,142 C 394,126 440,134 452,172 C 458,190 454,210 445,228" fill="none" stroke="#ffffff" stroke-width="3.5" stroke-linecap="round" opacity="0.9" />
      
      <!-- Internal Soft Rib Glow -->
      <path d="M 288,195 C 310,165 342,162 374,168" fill="none" stroke="#fff0f5" stroke-width="2.5" stroke-linecap="round" opacity="0.7" />
      <ellipse cx="330" cy="162" rx="16" ry="7" transform="rotate(-10 330 162)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      <ellipse cx="414" cy="152" rx="20" ry="8" transform="rotate(12 414 152)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
    </g>

    <!-- ============================================================ -->
    <!-- 3. PELVIC & ANAL FINS                                        -->
    <!-- ============================================================ -->
    <g id="pelvic-fins">
      <!-- Anal Fin (Rear Bottom) -->
      <path d="M 235,395 C 230,438 260,480 312,485 C 340,488 360,470 360,446 C 318,442 276,422 235,395 Z" fill="url(#finPinkGrad)" opacity="0.9" />
      <path d="M 242,415 C 246,452 278,478 318,480 C 336,482 350,474 354,456" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.8" />

      <!-- Pelvic Fin (Forward Bottom Droplet) -->
      <path d="M 390,465 C 390,515 422,545 458,540 C 484,535 494,506 486,470 C 452,484 416,480 390,465 Z" fill="url(#finPinkGrad)" opacity="0.95" />
      <path d="M 406,484 C 412,520 436,538 460,534 C 478,530 484,510 480,486" fill="none" stroke="#ffffff" stroke-width="3" stroke-linecap="round" opacity="0.85" />
      <ellipse cx="448" cy="520" rx="16" ry="8" transform="rotate(-15 448 520)" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
    </g>

    <!-- ============================================================ -->
    <!-- 4. ELONGATED OVAL ORANGE BODY & CLIPPED WHITE STRIPES        -->
    <!-- ============================================================ -->
    <g id="body-group">
      <!-- Outer Darker Outline/Bevel Base Shape (Elongated horizontally) -->
      <path d="M 188,315 C 188,212 278,145 400,145 C 516,145 568,215 568,320 C 568,422 510,482 400,482 C 278,482 188,418 188,315 Z" fill="#7a140d" />

      <!-- Inner Glowing Orange Body -->
      <path d="M 191,315 C 191,216 280,150 400,150 C 514,150 563,218 563,320 C 563,418 506,478 400,478 C 280,478 191,414 191,315 Z" fill="url(#bodyGrad)" />

      <!-- STRIPES CLIPPED TO OVAL BODY -->
      <g clip-path="url(#bodyClip)">
        <!-- STRIPE 1: Rear / Tail Base Stripe -->
        <g id="stripe-rear">
          <path d="M 226,220 C 248,248 256,318 234,402 L 272,422 C 298,332 288,248 262,200 Z" fill="#881510" opacity="0.65" />
          <path d="M 230,225 C 250,252 258,318 238,398 L 268,415 C 292,332 284,252 258,206 Z" fill="url(#stripeGrad)" />
        </g>

        <!-- STRIPE 2: Middle Body Stripe (Signature Nemo Bulge) -->
        <g id="stripe-mid">
          <path d="M 326,145 C 382,220 388,358 332,476 L 386,486 C 448,370 440,228 384,145 Z" fill="#881510" opacity="0.65" />
          <path d="M 330,148 C 385,222 390,358 336,472 L 380,482 C 440,370 432,230 378,148 Z" fill="url(#stripeGrad)" />
        </g>

        <!-- STRIPE 3: Head / Eye Front Stripe -->
        <g id="stripe-front">
          <path d="M 454,160 C 496,222 502,345 458,468 L 508,458 C 560,352 552,235 504,170 Z" fill="#881510" opacity="0.65" />
          <path d="M 458,164 C 499,226 504,345 462,464 L 502,454 C 552,352 544,236 500,174 Z" fill="url(#stripeGrad)" />
        </g>
      </g>

      <!-- Oval Inner Shadow / Rim Depth Overlay -->
      <path d="M 191,315 C 191,216 280,150 400,150 C 514,150 563,218 563,320 C 563,418 506,478 400,478 C 280,478 191,414 191,315 Z" fill="url(#bodyRimDark)" />

      <!-- Candy Gloss Highlights on Spine/Forehead -->
      <ellipse cx="452" cy="172" rx="36" ry="10" transform="rotate(-15 452 172)" fill="#ffffff" opacity="0.65" filter="url(#softGlow)" />
      <path d="M 382,158 C 418,150 460,158 486,176 C 460,166 418,160 382,166 Z" fill="#ffffff" opacity="0.8" />
    </g>

    <!-- ============================================================ -->
    <!-- 5. CHEEK & SNOUT DETAILS                                     -->
    <!-- ============================================================ -->
    <g id="cheek-and-face">
      <!-- Cute Glossy Oval Cheek Blush -->
      <ellipse cx="490" cy="385" rx="22" ry="14" fill="#ff7f50" opacity="0.85" filter="url(#cheekGlow)" />
      <ellipse cx="488" cy="383" rx="14" ry="7" fill="#ffffff" opacity="0.45" />

      <!-- Tiny Smiling Mouth -->
      <path d="M 540,368 C 550,376 560,373 566,366" fill="none" stroke="#75130b" stroke-width="4.5" stroke-linecap="round" />
    </g>

    <!-- ============================================================ -->
    <!-- 6. BIG ANIME-STYLE EYE                                       -->
    <!-- ============================================================ -->
    <g id="eye">
      <!-- Sclera / Eye Base -->
      <ellipse cx="498" cy="285" rx="46" ry="52" transform="rotate(4 498 285)" fill="url(#eyeSclera)" />
      
      <!-- Outer Socket Shadow Line -->
      <path d="M 460,265 C 478,235 525,240 544,275" fill="none" stroke="#a32a12" stroke-width="4" stroke-linecap="round" opacity="0.6" />

      <!-- Iris Group -->
      <ellipse cx="502" cy="288" rx="41" ry="46" transform="rotate(4 502 288)" fill="url(#eyeIris)" />
      
      <!-- Bottom Luminous Lavender / Violet Crescent Reflection -->
      <path d="M 472,298 C 478,322 500,332 532,328 C 515,312 490,305 472,298 Z" fill="url(#eyeLavenderCrescent)" />

      <!-- Deep Inner Pupil -->
      <ellipse cx="503" cy="286" rx="30" ry="34" transform="rotate(4 503 286)" fill="#030414" />

      <!-- Big Glossy Catchlight (Top-Left) -->
      <ellipse cx="518" cy="265" rx="14" ry="16" transform="rotate(-15 518 265)" fill="#ffffff" />

      <!-- Secondary Catchlights -->
      <circle cx="485" cy="305" r="7.5" fill="#ffffff" opacity="0.95" />
      <circle cx="528" cy="300" r="4.5" fill="#ffffff" opacity="0.85" />
    </g>

    <!-- ============================================================ -->
    <!-- 7. PECTORAL FIN                                              -->
    <!-- ============================================================ -->
    <g id="pectoral-fin">
      <path d="M 345,335 C 335,330 310,345 305,380 C 300,418 322,458 350,465 C 378,472 405,445 408,410 C 410,368 375,340 345,335 Z" fill="url(#pectoralGrad)" opacity="0.96" />

      <!-- Luminous Rim Stroke -->
      <path d="M 335,335 C 312,345 302,382 305,418 C 310,448 330,465 352,465 C 375,465 402,442 406,410 C 408,375 385,345 355,336" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.85" />
      <path d="M 335,335 C 312,345 302,382 305,418 C 310,448 330,465 352,465 C 375,465 402,442 406,410 C 408,375 385,345 355,336" fill="none" stroke="#ffa3b8" stroke-width="6" stroke-linecap="round" opacity="0.35" />

      <!-- Jelly Shell Flutes -->
      <path d="M 352,352 C 340,385 335,420 338,448" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.55" />
      <path d="M 362,355 C 360,390 365,425 372,448" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.55" />

      <!-- Front Specular Gloss Bubble -->
      <ellipse cx="338" cy="365" rx="16" ry="10" transform="rotate(-15 338 365)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
    </g>

  </g>
</svg>`,
  bluetang: String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 340 240" width="100%" height="100%">
  <defs>
    <!-- Animation Styles -->
    <style>
      #whole-fish {
        animation: tangSwim 4s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 55% 50%;
      }
      #tail {
        animation: tailWiggle 1.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 94% 50%;
      }
      #dorsal-fin {
        animation: dorsalSway 2.6s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 45% 95%;
      }
      #anal-fin {
        animation: analSway 2.6s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 45% 5%;
      }
      #pelvic-fin {
        animation: pelvicSway 2.4s ease-in-out infinite alternate;
        transform-box: fill-box;
        transform-origin: 50% 10%;
      }
      #pectoral-fin {
        animation: pectoralFlutter 1.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 20% 20%;
      }

      @keyframes tangSwim {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        35% { transform: translateY(-10px) rotate(-1.5deg); }
        70% { transform: translateY(7px) rotate(1.2deg); }
      }

      @keyframes tailWiggle {
        0%, 100% { transform: rotate(0deg) skewY(0deg) scaleX(1); }
        32% { transform: rotate(8deg) skewY(5deg) scaleX(0.96); }
        68% { transform: rotate(-8deg) skewY(-5deg) scaleX(0.96); }
      }

      @keyframes dorsalSway {
        0%, 100% { transform: rotate(0deg) skewX(0deg); }
        50% { transform: rotate(-4deg) skewX(3deg); }
      }

      @keyframes analSway {
        0%, 100% { transform: rotate(0deg) skewX(0deg); }
        50% { transform: rotate(3.5deg) skewX(-2.5deg); }
      }

      @keyframes pelvicSway {
        0% { transform: rotate(0deg); }
        100% { transform: rotate(7deg) skewX(-2deg); }
      }

      @keyframes pectoralFlutter {
        0%, 100% { transform: rotate(0deg) scale(1); }
        35% { transform: rotate(-14deg) scale(0.95, 1.05); }
        70% { transform: rotate(9deg) scale(1.03, 0.97); }
      }
    </style>

    <!-- Filters for Glow & Volume -->
    <filter id="softGlow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>

    <!-- Body Gradients -->
    <radialGradient id="tangBodyGrad" cx="62%" cy="38%" r="65%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="42%" stop-color="#2563eb" />
      <stop offset="100%" stop-color="#111c44" />
    </radialGradient>

    <radialGradient id="bodyInnerShadow" cx="50%" cy="50%" r="52%">
      <stop offset="68%" stop-color="#0a1029" stop-opacity="0" />
      <stop offset="90%" stop-color="#0a1029" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#050818" stop-opacity="0.85" />
    </radialGradient>

    <linearGradient id="swooshGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#1e1b4b" />
      <stop offset="50%" stop-color="#0f172a" />
      <stop offset="100%" stop-color="#020617" />
    </linearGradient>

    <!-- Tail & Fin Gradients -->
    <linearGradient id="tailGrad" x1="0%" y1="50%" x2="100%" y2="50%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="50%" stop-color="#ffd23f" />
      <stop offset="100%" stop-color="#fffbeb" />
    </linearGradient>

    <!-- Extended Tall Sail-fin Gradients -->
    <linearGradient id="dorsalFinGrad" x1="0%" y1="100%" x2="30%" y2="0%">
      <stop offset="0%" stop-color="#1e3a8a" />
      <stop offset="45%" stop-color="#2563eb" />
      <stop offset="80%" stop-color="#60a5fa" />
      <stop offset="100%" stop-color="#bae6fd" />
    </linearGradient>

    <linearGradient id="analFinGrad" x1="0%" y1="0%" x2="30%" y2="100%">
      <stop offset="0%" stop-color="#1e3a8a" />
      <stop offset="45%" stop-color="#2563eb" />
      <stop offset="80%" stop-color="#60a5fa" />
      <stop offset="100%" stop-color="#bae6fd" />
    </linearGradient>

    <linearGradient id="pelvicFinGrad" x1="10%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#fde047" />
      <stop offset="55%" stop-color="#f59e0b" />
      <stop offset="100%" stop-color="#b45309" />
    </linearGradient>

    <linearGradient id="pectoralFinGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fef08a" />
      <stop offset="60%" stop-color="#fbbf24" />
      <stop offset="100%" stop-color="#d97706" />
    </linearGradient>

    <!-- Eye Gradients -->
    <radialGradient id="eyeSclera" cx="42%" cy="36%" r="56%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="72%" stop-color="#f1f5f9" />
      <stop offset="100%" stop-color="#94a3b8" />
    </radialGradient>

    <radialGradient id="eyeIris" cx="42%" cy="36%" r="58%">
      <stop offset="0%" stop-color="#38bdf8" />
      <stop offset="45%" stop-color="#0369a1" />
      <stop offset="100%" stop-color="#081026" />
    </radialGradient>

    <radialGradient id="eyeLowerGlow" cx="50%" cy="86%" r="48%">
      <stop offset="0%" stop-color="#7dd3fc" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#0284c7" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#0c4a6e" stop-opacity="0" />
    </radialGradient>

    <!-- Body Clip Path for Tail Wedge & Swoosh -->
    <clipPath id="bodyClip">
      <path d="M 92,118 C 92,68 136,40 196,40 C 258,40 284,78 284,120 C 284,164 250,192 196,192 C 136,192 92,164 92,118 Z" />
    </clipPath>
  </defs>

  <!-- Complete Character Root -->
  <g id="whole-fish">

    <!-- ========================================== -->
    <!-- 1. TAIL                                    -->
    <!-- ========================================== -->
    <g id="tail">
      <path d="M 108,118 L 48,60 C 34,80 30,102 31,118 C 30,134 34,156 48,176 Z" fill="url(#tailGrad)" />

      <path d="M 48,60 C 34,80 30,102 31,118 C 30,134 34,156 48,176" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />

      <path d="M 104,113 L 48,82" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.55" />
      <path d="M 106,118 L 38,118" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />
      <path d="M 104,123 L 48,154" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.55" />

      <ellipse cx="50" cy="82" rx="4" ry="2.2" transform="rotate(-30 50 82)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      <ellipse cx="50" cy="154" rx="4" ry="2.2" transform="rotate(30 50 154)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
    </g>

    <!-- ========================================== -->
    <!-- 2. EXPANDED FINS SET                       -->
    <!-- ========================================== -->
    <g id="fins">
      <!-- Dorsal Fin (Full Crest Sail) -->
      <g id="dorsal-fin">
        <path d="M 112,68 C 110,38 138,12 182,10 C 224,8 248,28 252,58 C 226,50 156,52 112,68 Z" fill="url(#dorsalFinGrad)" opacity="0.96" />
        <!-- Soft top rim highlight -->
        <path d="M 116,56 C 122,32 144,14 182,12 C 220,10 242,26 248,52" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
        <!-- Rays -->
        <path d="M 148,46 C 158,26 172,16 186,14" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <path d="M 188,44 C 196,28 210,20 224,22" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
      </g>

      <!-- Anal Fin (Full Ventral Sail) -->
      <g id="anal-fin">
        <path d="M 118,170 C 114,200 142,228 184,230 C 224,232 246,210 250,180 C 226,188 158,186 118,170 Z" fill="url(#analFinGrad)" opacity="0.96" />
        <!-- Soft bottom rim highlight -->
        <path d="M 122,182 C 126,206 148,226 184,228 C 220,230 240,212 246,188" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
        <!-- Rays -->
        <path d="M 152,192 C 160,212 174,222 188,224" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <path d="M 190,194 C 198,210 212,218 226,216" fill="none" stroke="#93c5fd" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
      </g>

      <!-- Pelvic Fin (Ventral Spatula Fin) -->
      <g id="pelvic-fin">
        <path d="M 190,184 C 182,196 176,212 186,218 C 196,222 208,214 212,198 C 214,188 206,184 190,184 Z" fill="url(#pelvicFinGrad)" opacity="0.95" />
        <path d="M 188,194 C 182,204 180,214 188,218 C 196,220 204,212 208,200" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.85" />
      </g>

      <!-- Pectoral Fin (Foreground Fluttering Leaf) -->
      <g id="pectoral-fin">
        <path d="M 176,122 C 172,120 156,128 152,146 C 148,164 160,182 176,186 C 190,188 206,174 208,156 C 210,138 190,124 176,122 Z" fill="url(#pectoralFinGrad)" opacity="0.96" />
        
        <path d="M 172,122 C 158,128 152,146 154,162 C 156,174 166,184 176,184 C 190,184 204,172 206,156 C 208,140 194,128 180,123" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85" />
        
        <path d="M 178,134 C 172,148 170,166 172,178" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.6" />
        <ellipse cx="172" cy="138" rx="6" ry="3.5" transform="rotate(-15 172 138)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      </g>
    </g>

    <!-- ========================================== -->
    <!-- 3. BODY                                    -->
    <!-- ========================================== -->
    <g id="body">
      <path d="M 92,118 C 92,68 136,40 196,40 C 258,40 284,78 284,120 C 284,164 250,192 196,192 C 136,192 92,164 92,118 Z" fill="url(#tangBodyGrad)" />

      <g clip-path="url(#bodyClip)">
        <!-- Yellow tail insert -->
        <polygon points="86,118 156,68 156,168" fill="url(#tailGrad)" />

        <!-- Iconic Dark Tang Swoosh Loop -->
        <path d="M 98,118 C 112,78 154,56 208,56 C 252,56 266,86 260,106 C 254,124 230,128 205,118 C 178,108 162,114 154,124 C 144,138 154,152 175,156 C 198,160 215,154 238,138 C 254,158 236,178 195,178 C 142,178 108,152 98,118 Z" fill="url(#swooshGrad)" />
      </g>

      <!-- Soft 3D Inner Volume Shadow -->
      <path d="M 92,118 C 92,68 136,40 196,40 C 258,40 284,78 284,120 C 284,164 250,192 196,192 C 136,192 92,164 92,118 Z" fill="url(#bodyInnerShadow)" />

      <!-- Gloss Sheens -->
      <ellipse cx="216" cy="52" rx="18" ry="5" transform="rotate(-15 216 52)" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
      <path d="M 182,46 C 202,42 226,46 240,56 C 224,50 202,47 182,50 Z" fill="#ffffff" opacity="0.85" />

      <!-- Rosy Pink Cheek Blush -->
      <ellipse cx="242" cy="148" rx="10" ry="6.5" fill="#f472b6" opacity="0.5" filter="url(#softGlow)" />

      <!-- Mouth Smile Line -->
      <path d="M 268,140 C 275,144 281,142 283,138" fill="none" stroke="#081026" stroke-width="2.5" stroke-linecap="round" />
    </g>

    <!-- ========================================== -->
    <!-- 4. EYE                                     -->
    <!-- ========================================== -->
    <g id="eye">
      <ellipse cx="246" cy="104" rx="21" ry="24" transform="rotate(4 246 104)" fill="url(#eyeSclera)" />

      <path d="M 228,94 C 236,80 258,82 268,96" fill="none" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round" opacity="0.55" />

      <ellipse cx="248" cy="105" rx="18" ry="21" transform="rotate(4 248 105)" fill="url(#eyeIris)" />

      <path d="M 234,109 C 238,121 248,126 262,124 C 254,115 242,112 234,109 Z" fill="url(#eyeLowerGlow)" />

      <ellipse cx="248" cy="104" rx="13.5" ry="16" transform="rotate(4 248 104)" fill="#020617" />

      <ellipse cx="255" cy="95" rx="7" ry="8" transform="rotate(-15 255 95)" fill="#ffffff" />

      <circle cx="240" cy="114" r="3.6" fill="#ffffff" opacity="0.95" />
      <circle cx="259" cy="111" r="2.2" fill="#ffffff" opacity="0.85" />
    </g>

  </g>
</svg>`,
  pinkfish: String.raw`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 220" width="100%" height="100%">
  <defs>
    <!-- Animation Styles -->
    <style>
      #tropical-pink-fish {
        animation: pinkFishBob 4s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 55% 50%;
      }
      #tail {
        animation: pinkTailWiggle 1.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 94% 50%;
      }
      #dorsal-fin {
        animation: pinkDorsalSway 2.6s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 40% 90%;
      }
      #ventral-fin {
        animation: pinkVentralSway 2.6s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 40% 10%;
      }
      #pectoral-fin {
        animation: pinkPectoralFlutter 1.8s ease-in-out infinite;
        transform-box: fill-box;
        transform-origin: 20% 20%;
      }
      .sparkle-pulse {
        animation: sparkleShimmer 2.4s ease-in-out infinite alternate;
      }
      .sparkle-delay {
        animation-delay: 1.2s;
      }

      @keyframes pinkFishBob {
        0%, 100% { transform: translateY(0px) rotate(0deg); }
        35% { transform: translateY(-9px) rotate(-1.5deg); }
        70% { transform: translateY(7px) rotate(1.2deg); }
      }

      @keyframes pinkTailWiggle {
        0%, 100% { transform: rotate(0deg) skewY(0deg) scaleX(1); }
        32% { transform: rotate(8deg) skewY(5deg) scaleX(0.96); }
        68% { transform: rotate(-8deg) skewY(-5deg) scaleX(0.96); }
      }

      @keyframes pinkDorsalSway {
        0%, 100% { transform: rotate(0deg) skewX(0deg); }
        50% { transform: rotate(-4deg) skewX(3deg); }
      }

      @keyframes pinkVentralSway {
        0%, 100% { transform: rotate(0deg) skewX(0deg); }
        50% { transform: rotate(3.5deg) skewX(-2.5deg); }
      }

      @keyframes pinkPectoralFlutter {
        0%, 100% { transform: rotate(0deg) scale(1); }
        35% { transform: rotate(-13deg) scale(0.95, 1.05); }
        70% { transform: rotate(8deg) scale(1.03, 0.97); }
      }

      @keyframes sparkleShimmer {
        0% { transform: scale(0.7); opacity: 0.4; }
        100% { transform: scale(1.25); opacity: 1; }
      }
    </style>

    <!-- Filters for Glow & Gloss -->
    <filter id="softGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="3" result="blur" />
      <feComposite in="SourceGraphic" in2="blur" operator="over" />
    </filter>

    <filter id="sparkleGlow" x="-40%" y="-40%" width="180%" height="180%">
      <feGaussianBlur stdDeviation="2.5" result="blur" />
      <feMerge>
        <feMergeNode in="blur" />
        <feMergeNode in="SourceGraphic" />
      </feMerge>
    </filter>

    <!-- Pink Candy Body Gradients -->
    <radialGradient id="pinkBodyGrad" cx="64%" cy="36%" r="65%">
      <stop offset="0%" stop-color="#ffb8e0" />
      <stop offset="45%" stop-color="#ff5fa2" />
      <stop offset="100%" stop-color="#991552" />
    </radialGradient>

    <radialGradient id="bodyInnerShadow" cx="50%" cy="50%" r="52%">
      <stop offset="70%" stop-color="#520729" stop-opacity="0" />
      <stop offset="90%" stop-color="#690934" stop-opacity="0.45" />
      <stop offset="100%" stop-color="#42031f" stop-opacity="0.85" />
    </radialGradient>

    <!-- Soft Sunny Belly Glow -->
    <radialGradient id="bellySunnyGlow" cx="50%" cy="65%" r="52%">
      <stop offset="0%" stop-color="#fffbeb" />
      <stop offset="42%" stop-color="#ffd55c" />
      <stop offset="85%" stop-color="#ff7eb6" stop-opacity="0.6" />
      <stop offset="100%" stop-color="#ff5fa2" stop-opacity="0" />
    </radialGradient>

    <!-- Yellow Candy Fins & Tail Gradients -->
    <linearGradient id="yellowTailGrad" x1="0%" y1="50%" x2="100%" y2="50%">
      <stop offset="0%" stop-color="#f59e0b" />
      <stop offset="50%" stop-color="#ffd23f" />
      <stop offset="100%" stop-color="#fff8db" />
    </linearGradient>

    <linearGradient id="dorsalYellowGrad" x1="10%" y1="100%" x2="40%" y2="0%">
      <stop offset="0%" stop-color="#ea580c" />
      <stop offset="45%" stop-color="#f59e0b" />
      <stop offset="85%" stop-color="#ffd23f" />
      <stop offset="100%" stop-color="#fffbeb" />
    </linearGradient>

    <linearGradient id="ventralYellowGrad" x1="10%" y1="0%" x2="40%" y2="100%">
      <stop offset="0%" stop-color="#ea580c" />
      <stop offset="45%" stop-color="#f59e0b" />
      <stop offset="85%" stop-color="#ffd23f" />
      <stop offset="100%" stop-color="#fffbeb" />
    </linearGradient>

    <linearGradient id="pectoralYellowGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#fff5cc" />
      <stop offset="55%" stop-color="#ffd23f" />
      <stop offset="100%" stop-color="#f59e0b" />
    </linearGradient>

    <!-- Big Shiny Eye Gradients -->
    <radialGradient id="eyeSclera" cx="42%" cy="36%" r="56%">
      <stop offset="0%" stop-color="#ffffff" />
      <stop offset="72%" stop-color="#fdf2f8" />
      <stop offset="100%" stop-color="#cbd5e1" />
    </radialGradient>

    <radialGradient id="eyeIris" cx="42%" cy="36%" r="58%">
      <stop offset="0%" stop-color="#a855f7" />
      <stop offset="45%" stop-color="#6b21a8" />
      <stop offset="100%" stop-color="#240738" />
    </radialGradient>

    <radialGradient id="eyeLowerGlow" cx="50%" cy="86%" r="48%">
      <stop offset="0%" stop-color="#f472b6" stop-opacity="0.95" />
      <stop offset="50%" stop-color="#c084fc" stop-opacity="0.5" />
      <stop offset="100%" stop-color="#581c87" stop-opacity="0" />
    </radialGradient>
  </defs>

  <!-- Complete Character Rig -->
  <g id="tropical-pink-fish">

    <!-- ========================================== -->
    <!-- 1. TAIL                                    -->
    <!-- ========================================== -->
    <g id="tail">
      <!-- 2-Lobe Fan Tail -->
      <path d="M 94,110 C 78,85 48,58 28,54 C 14,52 10,74 18,92 C 8,102 8,118 18,128 C 10,146 14,168 28,166 C 48,162 78,135 94,110 Z" fill="url(#yellowTailGrad)" />

      <!-- Translucent Outer Glow Rim -->
      <path d="M 82,92 C 64,74 46,58 28,54 C 14,52 10,74 18,92 C 8,102 8,118 18,128 C 10,146 14,168 28,166 C 46,162 64,146 82,128" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" opacity="0.9" />

      <!-- Delicate Caudal Rib Streaks -->
      <path d="M 88,104 C 64,88 44,78 28,74" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />
      <path d="M 90,110 L 22,110" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.65" />
      <path d="M 88,116 C 64,132 44,142 28,146" fill="none" stroke="#ffffff" stroke-width="1.8" stroke-linecap="round" opacity="0.6" />

      <!-- Specular Gloss Accents -->
      <ellipse cx="26" cy="74" rx="4.5" ry="2.5" transform="rotate(-25 26 74)" fill="#ffffff" opacity="0.85" filter="url(#softGlow)" />
      <ellipse cx="26" cy="146" rx="4.5" ry="2.5" transform="rotate(25 26 146)" fill="#ffffff" opacity="0.85" filter="url(#softGlow)" />
    </g>

    <!-- ========================================== -->
    <!-- 2. FINS                                    -->
    <!-- ========================================== -->
    <g id="fins">
      <!-- Dorsal Fin (Top Soft Scalloped Crest) -->
      <g id="dorsal-fin">
        <path d="M 106,66 C 102,36 128,14 168,12 C 206,10 228,26 232,54 C 208,46 148,50 106,66 Z" fill="url(#dorsalYellowGrad)" opacity="0.96" />
        <!-- Soft White Luminous Edge -->
        <path d="M 110,54 C 114,32 134,16 168,14 C 202,12 222,25 228,48" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
        <!-- Rays -->
        <path d="M 138,44 C 148,26 160,18 172,16" fill="none" stroke="#fffbeb" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <path d="M 174,42 C 182,28 194,22 206,24" fill="none" stroke="#fffbeb" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <ellipse cx="178" cy="22" rx="9" ry="3.5" transform="rotate(-8 178 22)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      </g>

      <!-- Ventral Fin (Bottom Crest) -->
      <g id="ventral-fin">
        <path d="M 112,154 C 108,184 134,208 172,210 C 208,212 228,194 232,166 C 210,172 148,170 112,154 Z" fill="url(#ventralYellowGrad)" opacity="0.96" />
        <path d="M 116,166 C 120,188 140,206 172,208 C 204,210 222,194 228,174" fill="none" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9" />
        <path d="M 142,176 C 150,194 162,202 174,204" fill="none" stroke="#fffbeb" stroke-width="1.8" stroke-linecap="round" opacity="0.7" />
        <ellipse cx="180" cy="198" rx="8" ry="3" transform="rotate(10 180 198)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      </g>

      <!-- Pectoral Fin (Foreground Fluttering Yellow Petal) -->
      <g id="pectoral-fin">
        <path d="M 160,110 C 156,108 142,116 138,132 C 134,148 144,166 158,170 C 172,172 186,160 188,144 C 190,126 172,112 160,110 Z" fill="url(#pectoralYellowGrad)" opacity="0.98" />
        <!-- Highlight Border -->
        <path d="M 156,110 C 144,116 138,132 140,146 C 142,158 150,168 158,168 C 170,168 182,158 184,144 C 186,128 174,116 162,111" fill="none" stroke="#ffffff" stroke-width="2" stroke-linecap="round" opacity="0.85" />
        <path d="M 162,122 C 158,134 156,150 158,162" fill="none" stroke="#ffffff" stroke-width="1.6" stroke-linecap="round" opacity="0.6" />
        <ellipse cx="156" cy="126" rx="6" ry="3.5" transform="rotate(-15 156 126)" fill="#ffffff" opacity="0.8" filter="url(#softGlow)" />
      </g>
    </g>

    <!-- ========================================== -->
    <!-- 3. BODY                                    -->
    <!-- ========================================== -->
    <g id="body">
      <!-- Chubby Round Pink Body Base -->
      <path d="M 80,110 C 80,62 122,34 178,34 C 236,34 262,70 262,110 C 262,152 230,178 178,178 C 122,178 80,152 80,110 Z" fill="url(#pinkBodyGrad)" />

      <!-- Warm Sunny Belly Highlight Gradient -->
      <path d="M 98,124 C 104,152 136,176 178,176 C 224,176 254,152 258,124 C 234,148 196,158 162,154 C 132,150 110,138 98,124 Z" fill="url(#bellySunnyGlow)" />

      <!-- Soft 3D Inner Volume Shadow -->
      <path d="M 80,110 C 80,62 122,34 178,34 C 236,34 262,70 262,110 C 262,152 230,178 178,178 C 122,178 80,152 80,110 Z" fill="url(#bodyInnerShadow)" />

      <!-- Glossy Candy Highlights (Top Spine / Forehead) -->
      <ellipse cx="196" cy="46" rx="18" ry="5.5" transform="rotate(-15 196 46)" fill="#ffffff" opacity="0.75" filter="url(#softGlow)" />
      <path d="M 166,42 C 184,38 206,42 220,50 C 204,45 184,43 166,45 Z" fill="#ffffff" opacity="0.85" />

      <!-- Cute Peach-Pink Cheek Glow -->
      <ellipse cx="224" cy="138" rx="11" ry="7" fill="#ff70a6" opacity="0.75" filter="url(#softGlow)" />
      <ellipse cx="222" cy="136" rx="5.5" ry="3" fill="#ffffff" opacity="0.45" />

      <!-- Gentle Smiling Mouth -->
      <path d="M 246,130 C 252,134 257,132 260,128" fill="none" stroke="#6b0e37" stroke-width="2.5" stroke-linecap="round" />

      <!-- Tiny Magical Sparkles on the Body -->
      <g id="sparkles">
        <!-- Sparkle 1 (Upper flank) -->
        <g class="sparkle-pulse" transform="translate(136, 70)" filter="url(#sparkleGlow)">
          <path d="M 0,-6 Q 0,0 6,0 Q 0,0 0,6 Q 0,0 -6,0 Q 0,0 0,-6 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="1.5" fill="#fef08a" />
        </g>

        <!-- Sparkle 2 (Mid back) -->
        <g class="sparkle-pulse sparkle-delay" transform="translate(112, 92)" filter="url(#sparkleGlow)">
          <path d="M 0,-4.5 Q 0,0 4.5,0 Q 0,0 0,4.5 Q 0,0 -4.5,0 Q 0,0 0,-4.5 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="1.2" fill="#fef08a" />
        </g>

        <!-- Sparkle 3 (Lower belly) -->
        <g class="sparkle-pulse" transform="translate(148, 140)" filter="url(#sparkleGlow)">
          <path d="M 0,-5 Q 0,0 5,0 Q 0,0 0,5 Q 0,0 -5,0 Q 0,0 0,-5 Z" fill="#ffffff" />
          <circle cx="0" cy="0" r="1.4" fill="#fef08a" />
        </g>

        <!-- Tiny Glimmer Dots -->
        <circle cx="124" cy="120" r="1.6" fill="#ffffff" opacity="0.85" />
        <circle cx="168" cy="80" r="1.8" fill="#ffffff" opacity="0.9" />
        <circle cx="186" cy="150" r="1.4" fill="#ffffff" opacity="0.8" />
      </g>
    </g>

    <!-- ========================================== -->
    <!-- 4. EYE                                     -->
    <!-- ========================================== -->
    <g id="eye">
      <!-- White Ring / Sclera Base -->
      <ellipse cx="226" cy="95" rx="19.5" ry="22.5" transform="rotate(4 226 95)" fill="url(#eyeSclera)" />

      <!-- Socket Contour Crease -->
      <path d="M 210,85 C 218,72 238,74 246,87" fill="none" stroke="#831843" stroke-width="2.2" stroke-linecap="round" opacity="0.55" />

      <!-- Shiny Violet-Purple Iris -->
      <ellipse cx="228" cy="96" rx="16.5" ry="19.5" transform="rotate(4 228 96)" fill="url(#eyeIris)" />

      <!-- Bottom Luminous Pink/Magenta Crescent Glow -->
      <path d="M 216,100 C 220,111 230,116 242,114 C 234,106 224,103 216,100 Z" fill="url(#eyeLowerGlow)" />

      <!-- Deep Dark Pupil -->
      <ellipse cx="228" cy="95" rx="12.5" ry="14.5" transform="rotate(4 228 95)" fill="#1e052c" />

      <!-- Primary Glossy Catchlight (Top-Left) -->
      <ellipse cx="234" cy="87" rx="6.5" ry="7.5" transform="rotate(-15 234 87)" fill="#ffffff" />

      <!-- Secondary Soft White Catchlights -->
      <circle cx="220" cy="104" r="3.4" fill="#ffffff" opacity="0.95" />
      <circle cx="238" cy="101" r="2" fill="#ffffff" opacity="0.85" />
    </g>

  </g>
</svg>`,
};

// Cropped viewBoxes (removes empty margins, keeps room for the bobbing animation)
const VIEWBOX: Record<keyof typeof RAW, string> = {
  goldfish: '30 50 440 380',
  clownfish: '40 100 540 460',
  bluetang: '20 0 280 240',
  pinkfish: '0 -2 270 226',
};

const toUri = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg.trim())}`;

const build = (key: keyof typeof RAW) => {
  const vb = VIEWBOX[key];
  const [, , w, h] = vb.split(' ').map(Number);
  const svg = RAW[key].replace(/viewBox="[^"]*"/, `viewBox="${vb}"`);
  return { uri: toUri(svg), ratio: w / h };
};

export const ASSETS = {
  goldfish: build('goldfish'),
  clownfish: build('clownfish'),
  bluetang: build('bluetang'),
  pinkfish: build('pinkfish'),
};

// Single bubble (extracted from the sprite sheet)
const BUBBLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-104 -104 208 208">
<defs>
<filter id="g" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="2.5" result="b"/><feComposite in="SourceGraphic" in2="b" operator="over"/></filter>
<radialGradient id="s" cx="38%" cy="32%" r="68%"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".4" stop-color="#e0f2fe" stop-opacity=".1"/><stop offset=".75" stop-color="#38bdf8" stop-opacity=".14"/><stop offset=".9" stop-color="#c084fc" stop-opacity=".18"/><stop offset="1" stop-color="#2dd4bf" stop-opacity=".22"/></radialGradient>
<radialGradient id="r" cx="50%" cy="50%" r="50%"><stop offset=".7" stop-color="#fff" stop-opacity="0"/><stop offset=".88" stop-color="#2dd4bf" stop-opacity=".45"/><stop offset=".96" stop-color="#e0f2fe" stop-opacity=".85"/><stop offset="1" stop-color="#fff" stop-opacity=".95"/></radialGradient>
<radialGradient id="i" cx="35%" cy="35%" r="65%"><stop offset=".72" stop-color="#1e1035" stop-opacity="0"/><stop offset=".92" stop-color="#3b1f6e" stop-opacity=".22"/><stop offset="1" stop-color="#1a0b2e" stop-opacity=".45"/></radialGradient>
<linearGradient id="b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ff8fc7" stop-opacity="0"/><stop offset=".6" stop-color="#ff8fc7" stop-opacity=".35"/><stop offset="1" stop-color="#fff" stop-opacity=".75"/></linearGradient>
</defs>
<circle r="100" fill="url(#s)"/><circle r="100" fill="url(#i)"/><circle r="100" fill="url(#r)"/>
<circle r="99" fill="none" stroke="#e0f7fa" stroke-width="1.8" opacity=".6"/>
<path d="M25,68C45,62 68,42 75,20C72,48 50,75 25,78Z" fill="url(#b)" opacity=".85"/>
<ellipse cx="48" cy="48" rx="20" ry="6" transform="rotate(-40 48 48)" fill="#fff" opacity=".4" filter="url(#g)"/>
<path d="M-72,-20C-72,-58 -45,-78 -10,-82C-40,-78 -64,-50 -58,-12C-56,-4 -68,-6 -72,-20Z" fill="#fff" opacity=".95" filter="url(#g)"/>
<ellipse cx="-44" cy="-56" rx="22" ry="9" transform="rotate(-42 -44 -56)" fill="#fff" opacity=".85"/>
<circle cx="-16" cy="-68" r="5" fill="#fff" opacity=".9"/><circle cx="-62" cy="-24" r="3.5" fill="#fff" opacity=".75"/>
</svg>`;
export const BUBBLE_URI = toUri(BUBBLE_SVG);
