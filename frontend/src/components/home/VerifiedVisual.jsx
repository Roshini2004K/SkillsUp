import { useEffect, useRef } from 'react';
import './VerifiedVisual.css';

export default function VerifiedVisual() {
  const ref = useRef(null);
  useEffect(() => {
    const m = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (m.matches && ref.current?.pauseAnimations) ref.current.pauseAnimations();
  }, []);
  const D = '340,70 440,170 340,270 240,170';
  return (
    <svg ref={ref} className="spv" viewBox="0 0 680 340" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="spv-gd" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f7e08a" /><stop offset=".5" stopColor="#c9a227" /><stop offset="1" stopColor="#9c7714" />
        </linearGradient>
        <linearGradient id="spv-pd" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8a5ae0" /><stop offset="1" stopColor="#3f1a7a" />
        </linearGradient>
        <radialGradient id="spv-gl"><stop offset="0" stopColor="#c9a227" stopOpacity=".38" /><stop offset="1" stopColor="#c9a227" stopOpacity="0" /></radialGradient>
        <linearGradient id="spv-sh" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#fff" stopOpacity="0" /><stop offset=".5" stopColor="#fff" stopOpacity=".28" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <clipPath id="spv-cp"><polygon points="340,80 430,170 340,260 250,170" /></clipPath>
      </defs>

      <circle cx="340" cy="170" r="170" fill="url(#spv-gl)" className="spv-gb" />
      <polygon className="spv-rp" points={D} />
      <polygon className="spv-rp" points={D} style={{ animationDelay: '1.5s' }} />
      <polygon className="spv-rp" points={D} style={{ animationDelay: '3s' }} />

      <g className="spv-rot"><polygon points="340,30 480,170 340,310 200,170" fill="none" stroke="#c9a227" strokeWidth="1" strokeDasharray="3 7" opacity=".7" /></g>
      <g className="spv-rot2">
        <circle cx="340" cy="170" r="150" fill="none" stroke="#a78bfa" strokeWidth=".6" opacity=".35" />
        <circle cx="340" cy="20" r="4" fill="#f1d36b" />
        <circle cx="190" cy="170" r="2.5" fill="#a78bfa" />
        <circle cx="490" cy="170" r="2.5" fill="#a78bfa" />
      </g>
      <circle r="5" fill="#fff"><animateMotion dur="9s" repeatCount="indefinite" path="M340 30L480 170L340 310L200 170Z" /></circle>
      <circle r="10" fill="#f1d36b" opacity=".35"><animateMotion dur="9s" repeatCount="indefinite" path="M340 30L480 170L340 310L200 170Z" /></circle>

      <g className="spv-fl">
        <polygon points={D} fill="url(#spv-pd)" stroke="url(#spv-gd)" strokeWidth="2.5" />
        <polygon points="340,88 422,170 340,252 258,170" fill="none" stroke="#f1d36b" strokeWidth=".6" opacity=".45" />
        <g clipPath="url(#spv-cp)"><rect className="spv-sw" x="300" y="60" width="50" height="220" fill="url(#spv-sh)" transform="rotate(20 325 170)" /></g>
        <g transform="translate(0,-8)">
          <polygon points="321,176 339,182 331,212 316,203" fill="#a8821a" />
          <polygon points="359,176 341,182 349,212 364,203" fill="#c9a227" />
          <circle cx="340" cy="160" r="27" fill="url(#spv-gd)" stroke="#f7e08a" strokeWidth="1" />
          <circle cx="340" cy="160" r="20" fill="none" stroke="#7a5a0a" strokeWidth="1.2" opacity=".55" />
          <path d="M330 160L337 167L351 152" fill="none" stroke="#3b1a6b" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>

      <path className="spv-tw" d="M262 92l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#f1d36b" />
      <path className="spv-tw" style={{ animationDelay: '.9s' }} d="M432 238l2.5 6 6 2.5-6 2.5-2.5 6-2.5-6-6-2.5 6-2.5z" fill="#fff" />
      <path className="spv-tw" style={{ animationDelay: '1.7s' }} d="M452 96l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f1d36b" />
      <path className="spv-tw" style={{ animationDelay: '.4s' }} d="M214 250l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#a78bfa" />

      <g className="spv-fl2">
        <rect x="462" y="86" width="132" height="32" rx="16" fill="#fff" />
        <circle cx="480" cy="102" r="5" fill="#1d9e75" />
        <text x="492" y="106" fontSize="12" fontWeight="500" fill="#3b1a6b" fontFamily="inherit">Verified 100%</text>
      </g>
      <g className="spv-fl" style={{ animationDelay: '-2s' }}>
        <rect x="96" y="222" width="168" height="32" rx="16" fill="rgba(255,255,255,.1)" stroke="#e6c458" strokeWidth=".6" />
        <path d="M117 232l7 3v5c0 4-3 6-7 8-4-2-7-4-7-8v-5z" fill="none" stroke="#f1d36b" strokeWidth="1.3" />
        <text x="134" y="242" fontSize="12" fill="#fff" fontFamily="inherit">Instant authentication</text>
      </g>
    </svg>
  );
}
