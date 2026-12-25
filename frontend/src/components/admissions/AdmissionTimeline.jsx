import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

const CLOUDS = [
  { top: '3%', left: '6%', scale: 1, animationDelay: '-0s' },
  { top: '7%', right: '8%', scale: 0.7, animationDelay: '-5s' },
  { top: '34%', left: '2%', scale: 0.55, animationDelay: '-8s' },
  { top: '56%', right: '3%', scale: 0.6, animationDelay: '-2s' },
  { top: '80%', left: '5%', scale: 0.7, animationDelay: '-11s' },
  { top: '94%', right: '9%', scale: 0.9, animationDelay: '-6s' },
];

const STEPS = [
  {
    number: 1,
    small: 'Step 1 · Application',
    title: 'Application Submission',
    description:
      'Select an open university offering and submit your personal, academic, and contact details on /apply (with draft saving).',
    iconPath: 'M12 14h36v26H12z M5 46h50 M24 23h12 M24 31h12',
    sceneLabel: 'A form filling in and being sent',
    renderScene: () => (
      <>
        <rect x="90" y="60" width="220" height="280" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
        <circle cx="130" cy="102" r="18" fill="#6d28d9" />
        <rect style={{ '--d': '0s' }} x="160" y="97" width="110" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="120" y="150" width="160" height="10" rx="5" fill="#efeef8" />
        <rect className="type" style={{ '--d': '0.3s' }} x="120" y="150" width="140" height="10" rx="5" fill="#8b7cf6" />
        <rect style={{ '--d': '0s' }} x="120" y="190" width="160" height="10" rx="5" fill="#efeef8" />
        <rect className="type" style={{ '--d': '0.9s' }} x="120" y="190" width="110" height="10" rx="5" fill="#8b7cf6" />
        <rect style={{ '--d': '0s' }} x="120" y="230" width="160" height="10" rx="5" fill="#efeef8" />
        <rect className="type" style={{ '--d': '1.5s' }} x="120" y="230" width="150" height="10" rx="5" fill="#8b7cf6" />
        <g className="press">
          <rect x="140" y="275" width="120" height="38" rx="19" fill="#f97316" />
          <rect style={{ '--d': '0s' }} x="172" y="289" width="56" height="10" rx="5" fill="#fff" />
        </g>
        <g className="fly">
          <path d="M270 270l80-34-30 80-16-32z" fill="#6d28d9" />
          <path d="M304 284l46-48" stroke="#fff" strokeWidth="3" />
        </g>
      </>
    ),
  },
  {
    number: 2,
    small: 'Step 2 · Verification',
    title: 'Document & Eligibility Review',
    description:
      'Upload required PDF, JPG, or PNG documents on /apply for eligibility and document completeness checks.',
    iconPath: 'M18 42a11 11 0 0 1 0-22 14 14 0 0 1 26-1 11.5 11.5 0 0 1-2 23 M30 50V30 M22 37l8-8 8 8',
    sceneLabel: 'Documents being scanned',
    renderScene: () => (
      <>
        <g className="bob" style={{ '--d': '0s' }}>
          <rect x="45" y="110" width="90" height="120" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
          <rect x="61" y="128" width="40" height="14" rx="4" fill="#60a5fa" />
          <rect style={{ '--d': '0s' }} x="61" y="160" width="58" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="61" y="180" width="44" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="61" y="200" width="52" height="10" rx="5" fill="#d9d7ec" />
        </g>
        <g className="bob" style={{ '--d': '0.8s' }}>
          <rect x="265" y="95" width="90" height="120" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
          <rect x="281" y="113" width="40" height="14" rx="4" fill="#fb923c" />
          <rect style={{ '--d': '0s' }} x="281" y="145" width="58" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="281" y="165" width="44" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="281" y="185" width="52" height="10" rx="5" fill="#d9d7ec" />
        </g>
        <g className="bob" style={{ '--d': '1.4s' }}>
          <rect x="60" y="240" width="90" height="120" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
          <rect x="76" y="258" width="40" height="14" rx="4" fill="#34d399" />
          <rect style={{ '--d': '0s' }} x="76" y="290" width="58" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="76" y="310" width="44" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="76" y="330" width="52" height="10" rx="5" fill="#d9d7ec" />
        </g>
        <g className="bob" style={{ '--d': '0.4s' }}>
          <rect x="255" y="245" width="90" height="120" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
          <rect x="271" y="263" width="40" height="14" rx="4" fill="#f472b6" />
          <rect style={{ '--d': '0s' }} x="271" y="295" width="58" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="271" y="315" width="44" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="271" y="335" width="52" height="10" rx="5" fill="#d9d7ec" />
        </g>
        <rect x="125" y="90" width="150" height="210" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
        <rect style={{ '--d': '0s' }} x="145" y="125" width="110" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="145" y="155" width="90" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="145" y="185" width="105" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="145" y="215" width="70" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="145" y="245" width="100" height="10" rx="5" fill="#d9d7ec" />
        <g className="scan">
          <rect x="110" y="96" width="180" height="4" rx="2" fill="#6d28d9" />
          <rect x="110" y="100" width="180" height="28" fill="#6d28d9" opacity=".13" />
        </g>
        <g className="pop" style={{ '--d': '1.6s' }}>
          <circle cx="275" cy="295" r="16" fill="#10b981" />
          <path d="M268 295l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </>
    ),
  },
  {
    number: 3,
    small: 'Step 3 · Institution Review',
    title: 'Institution Admin Recommendation',
    description:
      'The assigned partner university reviews your verified documents and academic profile and submits an admission recommendation.',
    iconPath: 'M8 24L30 8l22 16z M13 24v22 M24 24v22 M36 24v22 M47 24v22 M7 52h46',
    sceneLabel: 'Reviewers ticking a checklist',
    renderScene: () => (
      <>
        <rect x="100" y="50" width="200" height="200" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
        <rect x="165" y="38" width="70" height="26" rx="9" fill="#6d28d9" />
        <circle cx="135" cy="100" r="16" fill="#efeef8" />
        <rect style={{ '--d': '0s' }} x="165" y="95" width="105" height="10" rx="5" fill="#d9d7ec" />
        <g className="pop" style={{ '--d': '0.5s' }}>
          <circle cx="135" cy="100" r="16" fill="#10b981" />
          <path d="M128 100l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx="135" cy="145" r="16" fill="#efeef8" />
        <rect style={{ '--d': '0s' }} x="165" y="140" width="105" height="10" rx="5" fill="#d9d7ec" />
        <g className="pop" style={{ '--d': '1.1s' }}>
          <circle cx="135" cy="145" r="16" fill="#10b981" />
          <path d="M128 145l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <circle cx="135" cy="190" r="16" fill="#efeef8" />
        <rect style={{ '--d': '0s' }} x="165" y="185" width="105" height="10" rx="5" fill="#d9d7ec" />
        <g className="pop" style={{ '--d': '1.7s' }}>
          <circle cx="135" cy="190" r="16" fill="#10b981" />
          <path d="M128 190l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <g className="bob" style={{ '--d': '0.0s' }}>
          <circle cx="95" cy="292" r="26" fill="#f97316" />
          <path d="M50 370a45 45 0 0 1 90 0z" fill="#f97316" opacity=".75" />
        </g>
        <g className="bob" style={{ '--d': '0.5s' }}>
          <circle cx="200" cy="292" r="26" fill="#2dd4bf" />
          <path d="M155 370a45 45 0 0 1 90 0z" fill="#2dd4bf" opacity=".75" />
        </g>
        <g className="bob" style={{ '--d': '1.0s' }}>
          <circle cx="305" cy="292" r="26" fill="#8b7cf6" />
          <path d="M260 370a45 45 0 0 1 90 0z" fill="#8b7cf6" opacity=".75" />
        </g>
      </>
    ),
  },
  {
    number: 4,
    small: 'Step 4 · Final Decision',
    title: 'SkillsPath Super Admin Final Approval',
    description:
      'SkillsPath Super Admin evaluates the institutional recommendation and issues the final admission approval or feedback.',
    iconPath: 'M30 6a18 18 0 1 1-.1 0z M21 24l7 7 12-13 M20 40l-5 15 9-4 5 7 3-17 M40 40l5 15-9-4-5 7-3-17',
    sceneLabel: 'A certificate being stamped',
    renderScene: () => (
      <>
        <rect x="65" y="85" width="270" height="200" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
        <rect x="80" y="100" width="240" height="170" rx="8" fill="none" stroke="#f6c453" strokeWidth="3" />
        <rect style={{ '--d': '0s' }} x="140" y="130" width="120" height="10" rx="5" fill="#6d28d9" />
        <rect style={{ '--d': '0s' }} x="115" y="165" width="170" height="10" rx="5" fill="#d9d7ec" />
        <rect style={{ '--d': '0s' }} x="130" y="190" width="140" height="10" rx="5" fill="#d9d7ec" />
        <path
          className="draw"
          d="M105 240c15-25 22 14 36-6s18-2 30 2 20-6 34-8"
          fill="none"
          stroke="#3b3a6e"
          strokeWidth="3"
          strokeLinecap="round"
          pathLength="1"
        />
        <g className="stamp">
          <circle cx="268" cy="232" r="46" fill="#fff" stroke="#e11d48" strokeWidth="6" />
          <path d="M248 232l14 14 27-29" fill="none" stroke="#e11d48" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
        </g>
        <path className="twinkle" style={{ '--d': '0s' }} d="M60 59l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f97316" />
        <path className="twinkle" style={{ '--d': '0.7s' }} d="M345 109l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f97316" />
        <path className="twinkle" style={{ '--d': '1.3s' }} d="M330 304l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f97316" />
      </>
    ),
  },
  {
    number: 5,
    small: 'Step 5 · Tuition & Receipt',
    title: 'Payment Verification',
    description:
      'Approved applicants submit tuition settlement in My Payments. SkillsPath Admin verifies payment and issues an official receipt.',
    iconPath: 'M7 14h46v32H7z M7 23h46 M14 37h14',
    sceneLabel: 'A card payment printing a receipt',
    renderScene: () => (
      <>
        <g className="print">
          <rect x="150" y="160" width="150" height="190" rx="14" fill="#fff" stroke="#e4e2f2" strokeWidth="2" />
          <rect style={{ '--d': '0s' }} x="170" y="235" width="110" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="170" y="260" width="80" height="10" rx="5" fill="#d9d7ec" />
          <rect style={{ '--d': '0s' }} x="170" y="285" width="100" height="10" rx="5" fill="#d9d7ec" />
          <g className="pop" style={{ '--d': '1.8s' }}>
            <circle cx="270" cy="320" r="16" fill="#10b981" />
            <path d="M263 320l5 5 9-10" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        </g>
        <g className="bob" style={{ '--d': '0s' }}>
          <rect x="70" y="70" width="220" height="135" rx="18" fill="#6d28d9" />
          <rect x="70" y="100" width="220" height="24" fill="#3b0f7a" />
          <rect x="92" y="145" width="44" height="30" rx="6" fill="#f6c453" />
          <rect style={{ '--d': '0s' }} x="92" y="183" width="100" height="10" rx="5" fill="#c4b5fd" />
        </g>
        <g className="bob" style={{ '--d': '0.0s' }}>
          <circle cx="325" cy="100" r="24" fill="#fbbf24" stroke="#f59e0b" strokeWidth="5" />
          <circle cx="325" cy="100" r="8" fill="#fde68a" />
        </g>
        <g className="bob" style={{ '--d': '0.6s' }}>
          <circle cx="345" cy="210" r="24" fill="#fbbf24" stroke="#f59e0b" strokeWidth="5" />
          <circle cx="345" cy="210" r="8" fill="#fde68a" />
        </g>
        <g className="bob" style={{ '--d': '1.2s' }}>
          <circle cx="75" cy="265" r="24" fill="#fbbf24" stroke="#f59e0b" strokeWidth="5" />
          <circle cx="75" cy="265" r="8" fill="#fde68a" />
        </g>
      </>
    ),
  },
  {
    number: 6,
    small: 'Step 6 · Enrolment',
    title: 'Confirmed Enrolment & Learner Access',
    description:
      'Once payment is verified, enrolment is confirmed and Smart Campus learner access is unlocked.',
    iconPath: 'M10 12h40v28H10z M4 48h52 M25 19l13 7-13 7z',
    sceneLabel: 'Campus doors opening',
    renderScene: () => (
      <>
        <path d="M95 340V180a105 105 0 0 1 210 0v160z" fill="#fde9c8" />
        <g className="glow">
          <circle cx="200" cy="215" r="62" fill="#fbbf24" opacity=".45" />
        </g>
        <path d="M200 160l72 30-72 30-72-30z" fill="#2e1065" />
        <path d="M160 208v32c20 18 60 18 80 0v-32l-40 17z" fill="#4c1d95" />
        <path d="M262 195v48" stroke="#f97316" strokeWidth="5" />
        <rect className="door-l" x="100" y="150" width="100" height="190" fill="#6d28d9" />
        <rect className="door-r" x="200" y="150" width="100" height="190" fill="#7c3aed" />
        <path d="M95 340V180a105 105 0 0 1 210 0v160" fill="none" stroke="#2e1065" strokeWidth="12" />
        <rect x="60" y="336" width="280" height="12" rx="6" fill="#2e1065" />
        <path className="twinkle" style={{ '--d': '0.0s' }} d="M60 99l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f97316" />
        <path className="twinkle" style={{ '--d': '0.35s' }} d="M340 79l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#10b981" />
        <path className="twinkle" style={{ '--d': '0.7s' }} d="M360 219l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#8b7cf6" />
        <path className="twinkle" style={{ '--d': '1.05s' }} d="M45 229l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f472b6" />
        <path className="twinkle" style={{ '--d': '1.4s' }} d="M200 34l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f97316" />
      </>
    ),
  },
];

export default function AdmissionTimeline() {
  const rootRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof window === 'undefined') return undefined;

    const map = root.querySelector('.rd-map');
    const svg = map?.querySelector('svg');
    const done = svg?.querySelector('.rd-done');
    const car = svg?.querySelector('.rd-car');
    const hud = root.querySelector('.rd-hud');
    if (!map || !svg || !done || !car || !hud) return undefined;

    const paths = svg.querySelectorAll(':scope > path');
    const steps = Array.from(root.querySelectorAll('.rd-step'));
    const pins = Array.from(root.querySelectorAll('.rd-pin'));
    const caps = root.querySelectorAll('.rd-cap');
    if (caps.length < 2 || steps.length === 0 || pins.length === 0) return undefined;

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const still = Boolean(motionQuery?.matches);
    if (!still) {
      root.classList.add('js');
    } else {
      root.classList.remove('js');
    }

    let total = 0;
    let ys = 0;
    let ye = 0;
    let pos = 0;
    let target = 0;
    let raf = 0;
    let confettiRaf = 0;
    let finished = false;
    let cancelled = false;

    const centre = (el) => {
      const r = el.getBoundingClientRect();
      const m = map.getBoundingClientRect();
      return [r.left - m.left + r.width / 2, r.top - m.top + r.height / 2];
    };

    const lengthAt = (y) => {
      let lo = 0;
      let hi = total;
      for (let i = 0; i < 22; i += 1) {
        const mid = (lo + hi) / 2;
        if (done.getPointAtLength(mid).y < y) lo = mid;
        else hi = mid;
      }
      return lo;
    };

    const confetti = () => {
      const cv = root.querySelector('.rd-confetti');
      const cx = cv?.getContext?.('2d');
      const capIcon = caps[1]?.firstElementChild;
      if (!cv || !cx || !capIcon) return;

      if (confettiRaf) {
        window.cancelAnimationFrame(confettiRaf);
        confettiRaf = 0;
      }

      const r = root.getBoundingClientRect();
      const W = (cv.width = root.clientWidth);
      const H = (cv.height = Math.min(root.clientHeight, 4000));
      const c = centre(capIcon);
      const m = map.getBoundingClientRect();
      const x = c[0] + m.left - r.left;
      const y = c[1] + m.top - r.top;
      const bits = [];
      let t = 0;
      const col = ['#6d28d9', '#f97316', '#10b981', '#f472b6', '#fbbf24'];

      for (let i = 0; i < 170; i += 1) {
        bits.push({
          x,
          y,
          vx: (Math.random() - 0.5) * 16,
          vy: -6 - Math.random() * 11,
          a: Math.random() * 6,
          c: col[i % 5],
        });
      }

      const draw = () => {
        if (cancelled) return;
        cx.clearRect(0, 0, W, H);
        t += 1;
        if (t > 150) {
          confettiRaf = 0;
          return;
        }
        bits.forEach((b) => {
          b.x += b.vx;
          b.y += b.vy;
          b.vy += 0.28;
          b.vx *= 0.98;
          b.a += 0.2;
          cx.save();
          cx.translate(b.x, b.y);
          cx.rotate(b.a);
          cx.globalAlpha = Math.min(1, (150 - t) / 40);
          cx.fillStyle = b.c;
          cx.fillRect(-5, -3, 10, 6);
          cx.restore();
        });
        confettiRaf = window.requestAnimationFrame(draw);
      };

      confettiRaf = window.requestAnimationFrame(draw);
    };

    const request = () => {
      if (!raf && !cancelled) {
        raf = window.requestAnimationFrame(frame);
      }
    };

    function frame() {
      raf = 0;
      if (cancelled) return;

      const box = map.getBoundingClientRect();
      const h = window.innerHeight;
      const extra = Math.max(0, h * 0.38 - Math.max(0, box.bottom - h));
      const y = Math.min(ye, Math.max(ys, h * 0.62 + extra - box.top));

      target = lengthAt(y);
      pos = still ? target : pos + (target - pos) * 0.14;
      if (Math.abs(target - pos) < 0.5) pos = target;

      if (total > 0) {
        const pt = done.getPointAtLength(pos);
        done.style.strokeDashoffset = String(total - pos);
        car.setAttribute('transform', `translate(${pt.x} ${pt.y})`);
        pins.forEach((p, i) => {
          steps[i].classList.toggle('on', centre(p)[1] <= pt.y + 4);
        });
      } else {
        pins.forEach((_, i) => {
          steps[i].classList.toggle('on', still);
        });
      }

      caps[0].classList.add('on');
      const n = steps.filter((x) => x.classList.contains('on')).length;
      steps.forEach((x, i) => {
        x.classList.toggle('now', i === n - 1);
      });

      hud.classList.toggle('show', n > 0 && pos < total - 6);
      if (n) {
        const hudSpan = hud.querySelector('span');
        const hudB = hud.querySelector('b');
        const stepHeading = steps[n - 1].querySelector('h3');
        if (hudSpan && stepHeading) hudSpan.textContent = stepHeading.textContent;
        if (hudB) hudB.textContent = `${n} / ${steps.length}`;
      }
      const hudBar = hud.querySelector('s');
      if (hudBar) {
        hudBar.style.transform = `scaleX(${total ? pos / total : 0})`;
      }

      const end = total > 0 && pos > total - 6;
      caps[1].classList.toggle('on', end);
      if (end && !finished && !still) confetti();
      finished = end;

      if (pos !== target) request();
    }

    const build = () => {
      if (cancelled) return;
      const startCap = caps[0]?.firstElementChild;
      const endCap = caps[1]?.firstElementChild;
      if (!startCap || !endCap) return;

      const pts = [centre(startCap)].concat(pins.map(centre), [centre(endCap)]);
      let d = `M${pts[0][0]} ${pts[0][1]}`;
      for (let i = 1; i < pts.length; i += 1) {
        const a = pts[i - 1];
        const b = pts[i];
        const h = (b[1] - a[1]) * 0.55;
        d += ` C${a[0]} ${a[1] + h} ${b[0]} ${b[1] - h} ${b[0]} ${b[1]}`;
      }
      paths.forEach((p) => {
        p.setAttribute('d', d);
      });
      total = done.getTotalLength();
      ys = pts[0][1];
      ye = pts[pts.length - 1][1];
      done.style.strokeDasharray = String(total);
      request();
    };

    document.addEventListener('scroll', request, { passive: true, capture: true });
    window.addEventListener('resize', build);

    let ro = null;
    if (window.ResizeObserver) {
      ro = new window.ResizeObserver(build);
      ro.observe(map);
    }

    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (!cancelled) build();
      });
    }

    build();

    return () => {
      cancelled = true;
      if (raf) window.cancelAnimationFrame(raf);
      if (confettiRaf) window.cancelAnimationFrame(confettiRaf);
      document.removeEventListener('scroll', request, { capture: true });
      window.removeEventListener('resize', build);
      if (ro) ro.disconnect();
      root.classList.remove('js');
    };
  }, []);

  return (
    <section
      ref={rootRef}
      className="rd"
      id="how-admission-works"
      aria-labelledby="how-admission-works-heading"
    >
      {CLOUDS.map((cloud, idx) => (
        <span
          key={idx}
          className="rd-cloud"
          aria-hidden="true"
          style={cloud}
        />
      ))}

      <canvas className="rd-confetti" aria-hidden="true" />

      <header className="rd-head">
        <em>Online &amp; Distance Education</em>
        <h2 id="how-admission-works-heading">Your Pathway to Online Admission</h2>
        <p>A clear process from programme selection to confirmed enrolment.</p>
      </header>

      <div className="rd-map">
        <svg aria-hidden="true">
          <defs>
            <linearGradient id="rd-g" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="1600">
              <stop stopColor="#6d28d9" />
              <stop offset=".6" stopColor="#a855f7" />
              <stop offset="1" stopColor="#f97316" />
            </linearGradient>
          </defs>
          <path className="rd-edge" />
          <path className="rd-tar" />
          <path className="rd-done" />
          <path className="rd-lane" />
          <g className="rd-car">
            <circle r="27" fill="#fff" stroke="#f97316" strokeWidth="4" />
            <path d="M-17 -4L0 -12 17 -4 0 4z" fill="#2e1065" />
            <path d="M-10 0v9c6 5 14 5 20 0V0L0 5z" fill="#4c1d95" />
            <path d="M14 -3v13" stroke="#f97316" strokeWidth="2.5" strokeLinecap="round" />
          </g>
        </svg>

        <div className="rd-cap rd-start">
          <span>
            <svg viewBox="0 0 60 60" aria-hidden="true">
              <path d="M12 14h36v26H12z M5 46h50 M24 23h12 M24 31h12" />
            </svg>
          </span>
          <b>Start here</b>
        </div>

        <ol className="rd-list">
          {STEPS.map((step) => (
            <li key={step.number} className="rd-step">
              <article className="rd-card">
                <span className="rd-icon">
                  <svg viewBox="0 0 60 60" aria-hidden="true">
                    <path d={step.iconPath} />
                  </svg>
                </span>
                <small>{step.small}</small>
                <h3>{step.title}</h3>
                <p>{step.description}</p>
              </article>
              <div className="rd-scene">
                <svg viewBox="0 0 400 400" role="img" aria-label={step.sceneLabel}>
                  {step.renderScene()}
                </svg>
              </div>
              <span className="rd-pin" aria-hidden="true">
                {step.number}
                <i />
              </span>
            </li>
          ))}
        </ol>

        <div className="rd-cap rd-end">
          <span>
            <svg viewBox="0 0 60 60" aria-hidden="true">
              <path d="M3 22l27-12 27 12-27 12z M15 29v13c9 8 21 8 30 0V29 M52 25v18" />
            </svg>
          </span>
          <b>Start learning</b>
        </div>
      </div>

      <Link className="rd-cta" to="/apply">
        Start your application →
      </Link>

      <div className="rd-hud" aria-hidden="true">
        <div>
          <p>
            <span />
            <b />
          </p>
          <i>
            <s />
          </i>
        </div>
      </div>
    </section>
  );
}
