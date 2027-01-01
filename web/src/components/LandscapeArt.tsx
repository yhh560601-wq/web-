import type { Scene } from "@shared/types";

interface LandscapeArtProps {
  scene: Scene;
}

/**
 * 首页“每日一诗”的三幅原创水墨插图。
 * 全部由 SVG 路径与渐变绘制，颜色由 CSS 变量提供，随日读 / 夜读主题切换。
 */
export function LandscapeArt({ scene }: LandscapeArtProps) {
  if (scene === "water") return <WaterScene />;
  if (scene === "frontier") return <FrontierScene />;
  return <MountainScene />;
}

const svgProps = {
  viewBox: "0 0 720 640",
  preserveAspectRatio: "xMidYMid slice",
  width: "100%",
  height: "100%",
  focusable: "false",
  "aria-hidden": "true",
} as const;

function MountainScene() {
  return (
    <svg {...svgProps} data-scene="mountain">
      <defs>
        <linearGradient
          id="art-m-sky"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-m-sky-1)" />
          <stop offset="0.62" stopColor="var(--art-m-sky-2)" />
          <stop offset="1" stopColor="var(--art-m-sky-3)" />
        </linearGradient>
        <radialGradient id="art-m-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--art-glow)" />
          <stop offset="0.55" stopColor="var(--art-glow-soft)" />
          <stop offset="1" stopColor="var(--art-glow-soft)" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="art-m-far-1"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="250"
          x2="0"
          y2="470"
        >
          <stop offset="0" stopColor="var(--art-m-far-1)" />
          <stop offset="1" stopColor="var(--art-m-far-2)" />
        </linearGradient>
        <linearGradient
          id="art-m-far-2"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="300"
          x2="0"
          y2="460"
        >
          <stop offset="0" stopColor="var(--art-m-far-2)" />
          <stop offset="1" stopColor="var(--art-m-mid-1)" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient
          id="art-m-mid"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="268"
          x2="0"
          y2="620"
        >
          <stop offset="0" stopColor="var(--art-m-mid-1)" />
          <stop offset="1" stopColor="var(--art-m-mid-2)" />
        </linearGradient>
        <linearGradient
          id="art-m-near"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="500"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-m-near-1)" />
          <stop offset="1" stopColor="var(--art-m-near-2)" />
        </linearGradient>
        <linearGradient
          id="art-m-fall"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="316"
          x2="0"
          y2="530"
        >
          <stop offset="0" stopColor="var(--art-mist)" stopOpacity="0.18" />
          <stop offset="0.3" stopColor="var(--art-mist)" stopOpacity="0.9" />
          <stop offset="0.8" stopColor="var(--art-mist)" stopOpacity="0.7" />
          <stop offset="1" stopColor="var(--art-mist)" stopOpacity="0.15" />
        </linearGradient>
        <filter
          id="art-m-blur"
          filterUnits="userSpaceOnUse"
          x="-120"
          y="-80"
          width="960"
          height="900"
        >
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <filter
          id="art-m-blur-sm"
          filterUnits="userSpaceOnUse"
          x="-40"
          y="380"
          width="740"
          height="320"
        >
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <g id="art-m-tuft" fill="currentColor">
          <path d="M0 0 C-10 -10 -24 -12 -38 -8 C-26 -5 -14 1 0 0 Z" />
          <path d="M0 0 C-8 -16 -20 -24 -35 -25 C-24 -15 -13 -5 0 0 Z" />
          <path d="M0 0 C-2 -18 -3 -34 -10 -44 C-2 -32 2 -20 0 0 Z" />
          <path d="M0 0 C10 -16 22 -25 37 -25 C25 -14 14 -5 0 0 Z" />
          <path d="M0 0 C15 -10 27 -11 40 -6 C27 -5 13 1 0 0 Z" />
          <path d="M0 0 C-6 3 -19 7 -28 17 C-14 12 -5 6 0 0 Z" />
          <path d="M0 0 C6 3 18 8 28 18 C14 12 5 6 0 0 Z" />
        </g>
      </defs>

      <rect width="720" height="640" fill="url(#art-m-sky)" />
      <circle cx="348" cy="174" r="194" fill="url(#art-m-glow)" />
      <circle cx="348" cy="174" r="54" fill="var(--art-sun)" />
      <circle
        cx="348"
        cy="174"
        r="54"
        fill="none"
        stroke="var(--art-sun-ring)"
        strokeWidth="1.3"
        opacity="0.4"
      />

      <g fill="var(--art-cloud)" opacity="0.54">
        <path d="M42 178 C108 162 178 173 236 160 C266 153 290 158 313 164 C246 172 152 180 42 178 Z" />
        <path d="M430 116 C484 105 542 112 596 101 C628 96 650 98 680 109 C604 118 512 126 430 116 Z" opacity="0.65" />
        <path d="M242 240 C300 231 357 235 416 225 C382 238 302 247 242 240 Z" opacity="0.5" />
        <path d="M488 276 C532 268 575 271 614 264 C585 275 540 280 488 276 Z" opacity="0.42" />
      </g>

      <g
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.42"
      >
        <path d="M406 216 q8 -8 16 0 q8 -8 16 0" />
        <path d="M448 194 q6 -6 12 0 q6 -6 12 0" />
        <path d="M474 230 q5 -5 10 0 q5 -5 10 0" opacity="0.7" />
        <path d="M512 181 q4 -4 8 0 q4 -4 8 0" opacity="0.6" />
      </g>

      <path
        d="M0 376 C52 347 92 322 128 333 C163 291 198 254 232 262 C274 280 300 321 342 308 C393 272 430 289 472 321 C512 302 557 308 597 331 C646 316 685 309 720 320 L720 640 L0 640 Z"
        fill="url(#art-m-far-1)"
      />
      <path
        d="M330 384 C400 360 454 323 503 329 C549 299 600 310 651 342 C679 333 702 325 720 326 L720 434 L330 434 Z"
        fill="url(#art-m-far-2)"
        opacity="0.8"
      />
      <ellipse
        cx="350"
        cy="355"
        rx="360"
        ry="34"
        fill="var(--art-mist)"
        opacity="0.62"
        filter="url(#art-m-blur)"
      />

      <path
        d="M0 474 C48 441 83 405 121 401 C159 357 190 288 232 270 C269 291 288 353 322 380 C361 408 401 388 438 416 C475 442 518 431 557 456 C605 486 664 472 720 446 L720 640 L0 640 Z"
        fill="url(#art-m-mid)"
      />

      <g
        fill="none"
        stroke="var(--art-highlight)"
        strokeWidth="1.3"
        strokeLinecap="round"
        opacity="0.25"
      >
        <path d="M232 274 C226 314 241 349 229 390 C222 417 227 431 235 444" />
        <path d="M161 392 C176 364 198 327 226 299" />
        <path d="M443 429 C456 450 452 480 469 499" />
        <path d="M558 463 C590 473 620 482 655 475" />
        <path d="M298 390 C308 405 310 424 305 440" opacity="0.6" />
      </g>

      <path
        d="M250 314 C255 350 246 386 252 428 C257 465 249 493 244 529 L268 529 C271 499 263 465 267 431 C274 388 266 354 268 316 Z"
        fill="url(#art-m-fall)"
        opacity="0.9"
      />
      <path
        d="M256 331 C259 367 253 403 258 440 C260 468 256 492 253 518"
        fill="none"
        stroke="var(--art-mist)"
        strokeWidth="2"
        opacity="0.46"
        strokeLinecap="round"
      />
      <ellipse
        cx="256"
        cy="529"
        rx="38"
        ry="11"
        fill="var(--art-mist)"
        opacity="0.45"
        filter="url(#art-m-blur-sm)"
      />

      <g transform="translate(484 410) scale(.92)" fill="var(--art-pine)" opacity="0.84">
        <path d="M-20 3 Q0 -14 20 3 L13 3 L13 18 L-13 18 L-13 3 Z" />
        <path d="M-25 4 Q-8 -1 0 -10 Q8 -1 25 4 L21 7 L-21 7 Z" />
        <rect x="-9" y="9" width="4" height="7" fill="var(--art-mist)" opacity="0.5" />
        <rect x="6" y="9" width="4" height="7" fill="var(--art-mist)" opacity="0.5" />
      </g>

      <ellipse
        cx="398"
        cy="451"
        rx="332"
        ry="26"
        fill="var(--art-mist)"
        opacity="0.42"
        filter="url(#art-m-blur)"
      />

      <path
        d="M0 506 C54 489 117 496 171 524 C222 550 271 583 322 640 L0 640 Z"
        fill="url(#art-m-near)"
      />
      <path
        d="M720 516 C670 524 633 544 590 562 C547 582 511 612 462 640 L720 640 Z"
        fill="url(#art-m-near)"
      />

      <path
        d="M266 528 C275 548 304 555 329 571 C357 590 370 611 400 625 C425 637 443 641 456 643 L499 643 C462 617 432 597 397 582 C357 565 342 549 322 536 C300 526 283 523 268 524 Z"
        fill="var(--art-water)"
        opacity="0.62"
      />
      <g
        fill="none"
        stroke="var(--art-mist)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.5"
      >
        <path d="M302 556 q18 -4 34 4" />
        <path d="M348 588 q15 -5 29 2" />
        <path d="M382 616 q12 -4 24 1" />
      </g>

      {/* 松树整体略向下移，给右上方的竖排题诗留出清朗的天空。 */}
      <g transform="translate(10 96)">
        <g
          fill="none"
          stroke="var(--art-pine)"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path
            d="M612 576 C600 540 612 496 601 456 C594 430 602 404 595 370"
            strokeWidth="10"
          />
          <path d="M596 382 C572 368 549 363 524 368" strokeWidth="5" />
          <path d="M600 409 C624 400 647 396 667 396" strokeWidth="4.5" />
          <path d="M600 438 C576 428 555 427 535 432" strokeWidth="4" />
          <path d="M601 470 C624 463 646 460 665 463" strokeWidth="4" />
          <path d="M602 498 C582 490 565 491 549 497" strokeWidth="3.5" />
          <path d="M595 370 C592 358 595 347 598 338" strokeWidth="3.5" />
        </g>
        <g style={{ color: "var(--art-pine)" }}>
          <use href="#art-m-tuft" transform="translate(593 377) scale(.9) rotate(-4)" />
          <use href="#art-m-tuft" transform="translate(562 376) scale(.68) rotate(-12)" />
          <use href="#art-m-tuft" transform="translate(530 372) scale(.62) rotate(-18)" />
          <use href="#art-m-tuft" transform="translate(608 349) scale(.72) rotate(2)" />
          <use href="#art-m-tuft" transform="translate(648 397) scale(.68) rotate(10)" />
          <use href="#art-m-tuft" transform="translate(621 404) scale(.54) rotate(5)" />
          <use href="#art-m-tuft" transform="translate(574 432) scale(.6) rotate(-12)" />
          <use href="#art-m-tuft" transform="translate(540 434) scale(.58) rotate(-20)" />
          <use href="#art-m-tuft" transform="translate(649 463) scale(.58) rotate(12)" />
          <use href="#art-m-tuft" transform="translate(618 468) scale(.5) rotate(5)" />
          <use href="#art-m-tuft" transform="translate(554 498) scale(.55) rotate(-12)" />
        </g>
      </g>

      <g
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.42"
      >
        <path d="M66 612 C70 592 66 576 58 561 M74 614 C79 594 85 582 92 570 M82 615 C86 602 90 596 96 590" />
        <path d="M120 620 C117 604 112 594 106 584 M128 621 C132 604 140 594 146 586" />
        <path d="M184 624 C188 611 198 603 208 598" />
      </g>
      <ellipse cx="104" cy="622" rx="34" ry="8" fill="var(--art-ink)" opacity="0.18" />
      <ellipse cx="170" cy="630" rx="46" ry="10" fill="var(--art-ink)" opacity="0.18" />
    </svg>
  );
}

function WaterScene() {
  return (
    <svg {...svgProps} data-scene="water">
      <defs>
        <linearGradient
          id="art-w-sky"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="420"
        >
          <stop offset="0" stopColor="var(--art-w-sky-1)" />
          <stop offset="0.66" stopColor="var(--art-w-sky-2)" />
          <stop offset="1" stopColor="var(--art-w-sky-3)" />
        </linearGradient>
        <radialGradient id="art-w-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--art-w-glow)" />
          <stop offset="0.55" stopColor="var(--art-w-glow)" stopOpacity="0.38" />
          <stop offset="1" stopColor="var(--art-w-glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="art-w-far"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="280"
          x2="0"
          y2="390"
        >
          <stop offset="0" stopColor="var(--art-w-far-1)" />
          <stop offset="1" stopColor="var(--art-w-far-2)" />
        </linearGradient>
        <linearGradient
          id="art-w-water"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="360"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-w-water-1)" />
          <stop offset="0.45" stopColor="var(--art-w-water-2)" />
          <stop offset="1" stopColor="var(--art-w-water-3)" />
        </linearGradient>
        <linearGradient
          id="art-w-bank"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="500"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-w-bank-1)" />
          <stop offset="1" stopColor="var(--art-w-bank-2)" />
        </linearGradient>
        <filter
          id="art-w-blur"
          filterUnits="userSpaceOnUse"
          x="-120"
          y="200"
          width="960"
          height="360"
        >
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <g id="art-w-reed" fill="none" stroke="currentColor" strokeLinecap="round">
          <path d="M0 0 C-4 -37 3 -72 16 -110" strokeWidth="2.1" />
          <path d="M2 -76 C-10 -90 -17 -106 -18 -125 C-4 -112 1 -98 2 -76 Z" fill="currentColor" stroke="none" />
          <path d="M12 0 C16 -33 20 -60 34 -84" strokeWidth="1.8" />
          <path d="M22 -58 C34 -68 44 -82 48 -98 C34 -89 25 -76 22 -58 Z" fill="currentColor" stroke="none" />
          <path d="M-12 4 C-19 -26 -24 -45 -39 -63" strokeWidth="1.6" />
        </g>
      </defs>

      <rect width="720" height="640" fill="url(#art-w-sky)" />
      <circle cx="340" cy="174" r="196" fill="url(#art-w-glow)" />
      <circle cx="340" cy="174" r="57" fill="var(--art-sun)" />
      <circle
        cx="340"
        cy="174"
        r="57"
        fill="none"
        stroke="var(--art-sun-ring)"
        strokeWidth="1.3"
        opacity="0.4"
      />

      <g fill="var(--art-cloud)" opacity="0.52">
        <path d="M32 166 C96 152 163 161 219 149 C247 144 270 149 294 154 C229 162 138 168 32 166 Z" />
        <path d="M438 108 C489 97 548 104 600 94 C634 89 655 92 682 102 C605 111 514 117 438 108 Z" opacity="0.66" />
        <path d="M240 243 C300 235 358 238 414 229 C381 242 303 250 240 243 Z" opacity="0.5" />
      </g>

      <g
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="1.8"
        strokeLinecap="round"
        opacity="0.4"
      >
        <path d="M408 208 q8 -8 16 0 q8 -8 16 0" />
        <path d="M453 187 q6 -6 12 0 q6 -6 12 0" />
        <path d="M478 224 q5 -5 10 0 q5 -5 10 0" opacity="0.68" />
      </g>

      <path
        d="M0 353 C58 329 104 300 159 311 C208 279 255 287 296 322 C330 304 368 314 404 337 C459 316 514 315 562 331 C621 309 674 303 720 318 L720 402 L0 402 Z"
        fill="url(#art-w-far)"
      />
      <rect y="364" width="720" height="276" fill="url(#art-w-water)" />
      <ellipse
        cx="350"
        cy="365"
        rx="356"
        ry="17"
        fill="var(--art-mist)"
        opacity="0.6"
        filter="url(#art-w-blur)"
      />

      <g fill="var(--art-sun)" opacity="0.38">
        <ellipse cx="340" cy="389" rx="64" ry="5" />
        <ellipse cx="340" cy="407" rx="46" ry="4" />
        <ellipse cx="340" cy="428" rx="66" ry="4" />
        <ellipse cx="340" cy="452" rx="41" ry="3.5" />
        <ellipse cx="340" cy="478" rx="73" ry="3.5" />
        <ellipse cx="340" cy="509" rx="39" ry="3" />
        <ellipse cx="340" cy="544" rx="58" ry="2.8" />
      </g>

      <g
        fill="none"
        stroke="var(--art-w-ripple)"
        strokeWidth="1.6"
        strokeLinecap="round"
      >
        <path d="M70 407 q38 -5 74 2" opacity="0.45" />
        <path d="M520 416 q28 -4 55 1" opacity="0.5" />
        <path d="M152 444 q30 -4 61 1" opacity="0.35" />
        <path d="M470 451 q46 -5 90 1" opacity="0.4" />
        <path d="M88 478 q38 -4 75 2" opacity="0.32" />
        <path d="M540 496 q38 -4 74 1" opacity="0.35" />
        <path d="M226 514 q26 -4 52 1" opacity="0.35" />
        <path d="M542 557 q46 -4 90 1" opacity="0.3" />
        <path d="M126 581 q45 -5 91 1" opacity="0.28" />
        <path d="M500 604 q41 -4 80 1" opacity="0.28" />
      </g>

      <path
        d="M0 508 C62 517 113 539 164 574 C199 598 238 618 276 640 L0 640 Z"
        fill="url(#art-w-bank)"
      />
      <path
        d="M720 560 C678 572 650 590 622 613 C609 624 596 633 584 640 L720 640 Z"
        fill="url(#art-w-bank)"
      />

      <g fill="var(--art-w-lotus)" opacity="0.7">
        <ellipse cx="131" cy="563" rx="24" ry="6.5" transform="rotate(-8 131 563)" />
        <ellipse cx="172" cy="586" rx="19" ry="5.5" transform="rotate(5 172 586)" />
        <ellipse cx="95" cy="592" rx="22" ry="6" transform="rotate(6 95 592)" />
        <ellipse cx="590" cy="615" rx="17" ry="4.5" />
      </g>
      <g fill="var(--art-accent)" opacity="0.8">
        <path d="M117 540 C109 532 112 522 121 517 C125 527 125 533 117 540 Z" />
        <path d="M117 540 C123 530 132 528 139 532 C131 538 125 541 117 540 Z" />
        <path d="M117 540 C109 543 102 539 98 533 C107 532 113 535 117 540 Z" />
        <circle cx="117" cy="540" r="3.5" fill="var(--art-gold)" />
      </g>

      <g style={{ color: "var(--art-pine)" }}>
        <use href="#art-w-reed" transform="translate(42 544) scale(1.06) rotate(3)" />
        <use href="#art-w-reed" transform="translate(82 555) scale(.83) rotate(10)" />
        <use href="#art-w-reed" transform="translate(116 572) scale(.7) rotate(-6)" />
        <use href="#art-w-reed" transform="translate(666 626) scale(.86) rotate(172)" opacity=".8" />
        <use href="#art-w-reed" transform="translate(700 617) scale(.7) rotate(160)" opacity=".8" />
      </g>

      <g transform="translate(454 482) scale(1.05)">
        <ellipse cx="0" cy="24" rx="70" ry="7" fill="var(--art-pine)" opacity="0.16" />
        <path
          d="M-72 0 C-38 12 32 12 76 -4 C66 11 52 18 34 21 L-40 21 C-58 17 -68 10 -72 0 Z"
          fill="var(--art-pine)"
        />
        <path
          d="M-66 2 C-30 9 30 9 68 -2"
          fill="none"
          stroke="var(--art-mist)"
          strokeWidth="1.2"
          opacity="0.24"
        />
        <path
          d="M-34 0 C-34 -24 -6 -28 10 -24 C26 -20 32 -9 34 0 Z"
          fill="var(--art-pine)"
        />
        <path
          d="M-26 -7 C-18 -20 2 -22 16 -17"
          fill="none"
          stroke="var(--art-mist)"
          strokeWidth="1.1"
          opacity="0.25"
        />
        <circle cx="52" cy="-25" r="5.5" fill="var(--art-pine)" />
        <path d="M38 -26 L66 -26 L58 -37 Z" fill="var(--art-pine)" />
        <path
          d="M49 -20 C47 -12 48 -4 52 0 L60 0 C61 -9 60 -16 57 -20 Z"
          fill="var(--art-pine)"
        />
        <path
          d="M44 -18 L2 24"
          fill="none"
          stroke="var(--art-pine)"
          strokeWidth="2.2"
          strokeLinecap="round"
        />
        <line x1="-46" y1="0" x2="-46" y2="-20" stroke="var(--art-pine)" strokeWidth="1.6" />
        <circle cx="-46" cy="-24" r="21" fill="var(--art-accent)" opacity="0.08" />
        <circle cx="-46" cy="-24" r="12" fill="var(--art-accent)" opacity="0.22" />
        <circle cx="-46" cy="-24" r="6.5" fill="var(--art-accent)" />
      </g>
    </svg>
  );
}

function FrontierScene() {
  return (
    <svg {...svgProps} data-scene="frontier">
      <defs>
        <linearGradient
          id="art-f-sky"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="0"
          x2="0"
          y2="450"
        >
          <stop offset="0" stopColor="var(--art-f-sky-1)" />
          <stop offset="0.57" stopColor="var(--art-f-sky-2)" />
          <stop offset="1" stopColor="var(--art-f-sky-3)" />
        </linearGradient>
        <radialGradient id="art-f-glow" cx="50%" cy="50%" r="50%">
          <stop offset="0" stopColor="var(--art-f-glow)" />
          <stop offset="0.5" stopColor="var(--art-f-glow)" stopOpacity="0.36" />
          <stop offset="1" stopColor="var(--art-f-glow)" stopOpacity="0" />
        </radialGradient>
        <linearGradient
          id="art-f-dunes-far"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="408"
          x2="0"
          y2="520"
        >
          <stop offset="0" stopColor="var(--art-f-dune-far-1)" />
          <stop offset="1" stopColor="var(--art-f-dune-far-2)" />
        </linearGradient>
        <linearGradient
          id="art-f-dunes-near"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="480"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-f-dune-near-1)" />
          <stop offset="1" stopColor="var(--art-f-dune-near-2)" />
        </linearGradient>
        <linearGradient
          id="art-f-river"
          gradientUnits="userSpaceOnUse"
          x1="0"
          y1="410"
          x2="0"
          y2="640"
        >
          <stop offset="0" stopColor="var(--art-f-river-1)" />
          <stop offset="1" stopColor="var(--art-f-river-2)" />
        </linearGradient>
        <filter
          id="art-f-blur"
          filterUnits="userSpaceOnUse"
          x="-120"
          y="80"
          width="960"
          height="500"
        >
          <feGaussianBlur stdDeviation="13" />
        </filter>
      </defs>

      <rect width="720" height="640" fill="url(#art-f-sky)" />
      <circle cx="412" cy="318" r="220" fill="url(#art-f-glow)" />
      <circle cx="412" cy="318" r="73" fill="var(--art-f-sun)" />

      <g fill="var(--art-cloud)" opacity="0.42">
        <path d="M26 180 C118 168 196 173 272 160 C301 156 321 158 344 164 C260 174 144 183 26 180 Z" />
        <path d="M478 222 C536 211 594 216 646 204 C667 201 685 202 704 208 C633 219 557 226 478 222 Z" opacity="0.7" />
        <path d="M64 288 C138 279 199 282 261 273 C226 286 143 293 64 288 Z" opacity="0.6" />
      </g>

      <g
        fill="none"
        stroke="var(--art-ink)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.42"
      >
        <path d="M332 214 q10 -9 20 0 q10 -9 20 0" />
        <path d="M374 193 q7 -6 14 0 q7 -6 14 0" />
        <path d="M300 244 q6 -5 12 0 q6 -5 12 0" opacity="0.65" />
        <path d="M399 246 q5 -5 10 0 q5 -5 10 0" opacity="0.6" />
      </g>

      <path
        d="M0 416 L50 395 L94 403 L138 378 L182 398 L226 413 L279 424 L326 427 L0 442 Z"
        fill="var(--art-f-mountain)"
        opacity="0.55"
      />
      <path
        d="M410 422 L468 402 L511 410 L560 388 L607 404 L652 390 L700 403 L720 399 L720 444 L410 442 Z"
        fill="var(--art-f-mountain)"
        opacity="0.46"
      />

      <g fill="var(--art-fort)" opacity="0.86">
        <path d="M145 437 C177 438 211 446 247 458 L247 468 C207 454 176 448 145 447 Z" />
        <rect x="143" y="389" width="37" height="49" />
        <path d="M137 389 L137 381 L147 381 L147 387 L155 387 L155 381 L165 381 L165 387 L173 387 L173 381 L183 381 L183 389 Z" />
      </g>
      <rect
        x="156"
        y="402"
        width="9"
        height="13"
        rx="4"
        fill="var(--art-f-sky-2)"
        opacity="0.7"
      />
      <g
        fill="none"
        stroke="var(--art-fort)"
        strokeLinecap="round"
      >
        <path
          d="M161 379 C161 328 152 281 172 234 C181 212 180 187 175 162"
          strokeWidth="3.4"
          opacity="0.56"
        />
        <path
          d="M161 379 C161 328 152 281 172 234 C181 212 180 187 175 162"
          strokeWidth="9"
          opacity="0.22"
          filter="url(#art-f-blur)"
        />
      </g>

      <path
        d="M0 440 C82 420 152 425 220 444 C307 420 400 422 478 444 C562 430 654 418 720 432 L720 640 L0 640 Z"
        fill="url(#art-f-dunes-far)"
      />
      <path
        d="M0 469 C90 447 170 459 236 481 C302 464 367 475 408 495 C546 472 639 460 720 478 L720 640 L0 640 Z"
        fill="var(--art-f-dune-mid)"
        opacity="0.55"
      />

      <path
        d="M424 413 C438 417 447 425 444 440 C436 463 412 480 390 503 C365 531 371 560 397 586 C417 606 440 623 459 642 L344 642 C332 618 314 597 306 570 C297 540 318 509 346 485 C376 459 404 446 406 429 C408 421 414 416 424 413 Z"
        fill="url(#art-f-river)"
        opacity="0.86"
      />
      <g fill="var(--art-f-sun)" opacity="0.55">
        <ellipse cx="425" cy="437" rx="20" ry="3.6" />
        <ellipse cx="413" cy="460" rx="16" ry="3.2" />
        <ellipse cx="393" cy="490" rx="20" ry="3.5" />
        <ellipse cx="374" cy="527" rx="25" ry="4" />
        <ellipse cx="375" cy="565" rx="21" ry="3.6" />
      </g>
      <g
        fill="none"
        stroke="var(--art-f-river-line)"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.4"
      >
        <path d="M341 517 q21 -5 42 0" />
        <path d="M327 548 q25 -5 50 1" />
        <path d="M327 596 q30 -5 59 1" />
        <path d="M356 624 q24 -4 48 1" />
      </g>

      <path
        d="M0 511 C88 487 176 500 252 532 C323 562 377 588 428 640 L0 640 Z"
        fill="url(#art-f-dunes-near)"
      />
      <path
        d="M720 498 C651 515 597 552 551 578 C516 602 493 618 473 640 L720 640 Z"
        fill="url(#art-f-dunes-near)"
      />
      <g
        fill="none"
        stroke="var(--art-f-highlight)"
        strokeWidth="2"
        strokeLinecap="round"
        opacity="0.36"
      >
        <path d="M0 511 C88 487 176 500 252 532 C290 548 326 564 356 586" />
        <path d="M720 498 C651 515 597 552 551 578 C533 590 518 603 505 617" />
        <path d="M0 435 C82 418 150 423 218 442" opacity="0.5" />
      </g>

      <g
        fill="none"
        stroke="var(--art-fort)"
        strokeWidth="2.2"
        strokeLinecap="round"
        opacity="0.6"
      >
        <path d="M66 611 C70 587 61 569 48 556 M76 613 C78 592 86 577 98 564 M86 615 C92 600 101 591 113 584" />
        <path d="M134 619 C132 605 125 594 117 584" />
        <path d="M624 620 C630 598 641 585 655 575 M634 623 C634 608 628 596 620 586" />
        <path d="M500 590 C504 576 514 568 524 563 M510 593 C510 581 505 571 498 563" />
      </g>
      <ellipse cx="118" cy="622" rx="58" ry="9" fill="var(--art-fort)" opacity="0.14" />
      <ellipse cx="655" cy="634" rx="42" ry="7" fill="var(--art-fort)" opacity="0.16" />
    </svg>
  );
}
