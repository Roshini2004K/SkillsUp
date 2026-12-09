import { useCallback, useEffect, useRef, useState } from 'react';
import { usePlatform } from '../../context/PlatformContext';
import { formatCurrencyAmount } from '../../services/countryCurrencyService';
import { coursesService } from '../../services/domainServices';
import { useReducedMotion } from '../../hooks/useReducedMotion';

const AUTOPLAY_MS = 5800;

function SlideArtwork({ field }) {
  switch (field) {
    case 'Analytics & AI':
      return (
        <svg
          className="cp-car-svg"
          viewBox="0 0 480 400"
          preserveAspectRatio="xMidYMid slice"
          width="100%"
          height="100%"
          fill="none"
          aria-hidden="true"
        >
          <rect width="480" height="400" fill="#14122B" />
          <circle cx="400" cy="68" r="96" fill="rgba(193,91,224,0.2)" />
          <circle cx="80" cy="310" r="88" fill="rgba(91,53,240,0.22)" />
          <g className="cp-art-float">
            <rect x="64" y="54" width="352" height="218" rx="20" fill="#1F1C3D" stroke="#5B35F0" strokeWidth="2.5" />
            <rect x="64" y="54" width="352" height="34" rx="20" fill="#2A2652" />
            <circle cx="88" cy="71" r="5" fill="#F25C86" />
            <circle cx="106" cy="71" r="5" fill="#FFE9B8" />
            <circle cx="124" cy="71" r="5" fill="#22C1AE" />
            {/* Growing bars */}
            <rect className="cp-art-bar cp-art-bar--1" x="92" y="168" width="26" height="78" rx="6" fill="#5B35F0" />
            <rect className="cp-art-bar cp-art-bar--2" x="132" y="138" width="26" height="108" rx="6" fill="#8E3FD0" />
            <rect className="cp-art-bar cp-art-bar--3" x="172" y="114" width="26" height="132" rx="6" fill="#C15BE0" />
            <rect className="cp-art-bar cp-art-bar--4" x="212" y="152" width="26" height="94" rx="6" fill="#22C1AE" />
            {/* Trend line */}
            <path
              d="M96 154 L145 126 L185 102 L232 132 L274 98"
              stroke="#FFE9B8"
              strokeWidth="3.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="274" cy="98" r="6" fill="#FFE9B8" />
            {/* Donut chart */}
            <circle cx="342" cy="176" r="44" stroke="#2D2959" strokeWidth="14" />
            <circle
              cx="342"
              cy="176"
              r="44"
              stroke="#C15BE0"
              strokeWidth="14"
              strokeDasharray="175 276"
              strokeLinecap="round"
              transform="rotate(-90 342 176)"
            />
            <circle cx="342" cy="176" r="18" fill="#1F1C3D" />
          </g>
        </svg>
      );

    case 'Technology':
      return (
        <svg
          className="cp-car-svg"
          viewBox="0 0 480 400"
          preserveAspectRatio="xMidYMid slice"
          width="100%"
          height="100%"
          fill="none"
          aria-hidden="true"
        >
          <rect width="480" height="400" fill="#E9E3FF" />
          <circle cx="96" cy="74" r="76" fill="rgba(34,193,174,0.16)" />
          <circle cx="390" cy="118" r="88" fill="rgba(91,53,240,0.12)" />
          {/* Connected network */}
          <path d="M108 134 L190 96 L288 104 L374 146" stroke="#5B35F0" strokeWidth="2.5" strokeDasharray="6 6" />
          <circle cx="108" cy="134" r="12" fill="#FFFFFF" stroke="#14122B" strokeWidth="2.5" />
          <circle cx="374" cy="146" r="12" fill="#22C1AE" stroke="#14122B" strokeWidth="2.5" />
          {/* Cloud + server racks */}
          <g className="cp-art-float">
            <path
              d="M158 158h166a42 42 0 0 0 8-83A58 58 0 0 0 218 62a48 48 0 0 0-60 96z"
              fill="#FFFFFF"
              stroke="#14122B"
              strokeWidth="2.5"
            />
            <rect x="136" y="176" width="208" height="44" rx="12" fill="#14122B" />
            <circle cx="160" cy="198" r="6" fill="#22C1AE" />
            <circle cx="180" cy="198" r="6" fill="#B7A3FF" />
            <rect x="208" y="193" width="110" height="10" rx="5" fill="rgba(255,255,255,0.22)" />
            <rect x="136" y="230" width="208" height="44" rx="12" fill="#5B35F0" stroke="#14122B" strokeWidth="2" />
            <circle cx="160" cy="252" r="6" fill="#FFE9B8" />
            <circle cx="180" cy="252" r="6" fill="#FFFFFF" />
            <rect x="208" y="247" width="110" height="10" rx="5" fill="rgba(255,255,255,0.28)" />
          </g>
        </svg>
      );

    case 'Finance':
      return (
        <svg
          className="cp-car-svg"
          viewBox="0 0 480 400"
          preserveAspectRatio="xMidYMid slice"
          width="100%"
          height="100%"
          fill="none"
          aria-hidden="true"
        >
          <rect width="480" height="400" fill="#F2EEFF" />
          <circle cx="386" cy="86" r="82" fill="rgba(59,139,245,0.16)" />
          <circle cx="94" cy="240" r="76" fill="rgba(91,53,240,0.1)" />
          {/* Rising financial bars */}
          <rect className="cp-art-bar cp-art-bar--1" x="88" y="212" width="44" height="68" rx="10" fill="#B7A3FF" stroke="#14122B" strokeWidth="2" />
          <rect className="cp-art-bar cp-art-bar--2" x="150" y="176" width="44" height="104" rx="10" fill="#5B35F0" stroke="#14122B" strokeWidth="2" />
          <rect className="cp-art-bar cp-art-bar--3" x="212" y="138" width="44" height="142" rx="10" fill="#3B8BF5" stroke="#14122B" strokeWidth="2" />
          <rect className="cp-art-bar cp-art-bar--4" x="274" y="96" width="44" height="184" rx="10" fill="#2A66E0" stroke="#14122B" strokeWidth="2" />
          {/* Upward arrow */}
          <path d="M96 178 L172 136 L236 102 L322 58" stroke="#14122B" strokeWidth="4" strokeLinecap="round" />
          <path d="M298 54 L326 56 L316 82" stroke="#14122B" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
          {/* Floating coins */}
          <g className="cp-art-float">
            <circle cx="378" cy="146" r="28" fill="#FFE9B8" stroke="#14122B" strokeWidth="2.5" />
            <text x="378" y="154" textAnchor="middle" fill="#14122B" fontSize="22" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
              ₹
            </text>
            <circle cx="350" cy="214" r="22" fill="#DDF5E8" stroke="#14122B" strokeWidth="2.5" />
            <text x="350" y="221" textAnchor="middle" fill="#12663A" fontSize="17" fontWeight="800" fontFamily="Bricolage Grotesque, sans-serif">
              %
            </text>
          </g>
        </svg>
      );

    case 'Management':
    default:
      return (
        <svg
          className="cp-car-svg"
          viewBox="0 0 480 400"
          preserveAspectRatio="xMidYMid slice"
          width="100%"
          height="100%"
          fill="none"
          aria-hidden="true"
        >
          <rect width="480" height="400" fill="#5B35F0" />
          <circle cx="390" cy="78" r="88" fill="rgba(255,255,255,0.12)" />
          <circle cx="88" cy="272" r="78" fill="rgba(20,18,43,0.16)" />
          {/* Campus building */}
          <rect x="88" y="266" width="304" height="18" rx="6" fill="#E9E3FF" stroke="#14122B" strokeWidth="2" />
          <rect x="114" y="156" width="252" height="110" rx="8" fill="#FFFFFF" stroke="#14122B" strokeWidth="2.5" />
          <polygon points="98,156 240,88 382,156" fill="#FFE9B8" stroke="#14122B" strokeWidth="2.5" strokeLinejoin="round" />
          <circle cx="240" cy="128" r="14" fill="#5B35F0" stroke="#14122B" strokeWidth="2" />
          {/* Columns */}
          <rect x="136" y="172" width="22" height="94" rx="4" fill="#E9E3FF" stroke="#14122B" strokeWidth="2" />
          <rect x="186" y="172" width="22" height="94" rx="4" fill="#E9E3FF" stroke="#14122B" strokeWidth="2" />
          <rect x="272" y="172" width="22" height="94" rx="4" fill="#E9E3FF" stroke="#14122B" strokeWidth="2" />
          <rect x="322" y="172" width="22" height="94" rx="4" fill="#E9E3FF" stroke="#14122B" strokeWidth="2" />
          <rect x="224" y="198" width="32" height="68" rx="16" fill="#14122B" />
          {/* Floating graduation cap */}
          <g className="cp-art-float">
            <polygon points="350,68 416,92 350,116 284,92" fill="#14122B" stroke="#FFFFFF" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M316 104v26c0 9 15 17 34 17s34-8 34-17v-26" fill="#2A1D72" stroke="#FFFFFF" strokeWidth="2" />
            <path d="M412 94v32" stroke="#FFE9B8" strokeWidth="3" strokeLinecap="round" />
            <circle cx="412" cy="128" r="5" fill="#FFE9B8" />
          </g>
        </svg>
      );
  }
}

export default function FeaturedCourseCarousel({ courses, onExploreCourse }) {
  const { countryCode } = usePlatform();
  const reducedMotion = useReducedMotion();
  const [activeIndex, setActiveIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isFocused, setIsFocused] = useState(false);
  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const touchStartXRef = useRef(null);

  const count = courses.length;
  const isPaused = isHovered || isFocused;

  const goNext = useCallback(() => {
    if (!count) return;
    setActiveIndex((prev) => (prev + 1) % count);
  }, [count]);

  const goPrev = useCallback(() => {
    if (!count) return;
    setActiveIndex((prev) => (prev - 1 + count) % count);
  }, [count]);

  useEffect(() => {
    if (reducedMotion || isPaused || count <= 1) return undefined;
    const id = window.setInterval(goNext, AUTOPLAY_MS);
    return () => window.clearInterval(id);
  }, [reducedMotion, isPaused, count, goNext]);

  if (!count) return null;

  const handleMouseMove = (event) => {
    if (reducedMotion) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const relX = (event.clientX - rect.left) / rect.width - 0.5;
    const relY = (event.clientY - rect.top) / rect.height - 0.5;
    setPointerOffset({
      x: Math.round(relX * 28),
      y: Math.round(relY * 28),
    });
  };

  const handlePointerLeave = () => {
    setIsHovered(false);
    setPointerOffset({ x: 0, y: 0 });
  };

  const handleFocus = () => {
    setIsFocused(true);
  };

  const handleBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setIsFocused(false);
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      goNext();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      goPrev();
    }
  };

  const handleTouchStart = (event) => {
    touchStartXRef.current = event.touches?.[0]?.clientX ?? null;
  };

  const handleTouchEnd = (event) => {
    if (touchStartXRef.current === null) return;
    const endX = event.changedTouches?.[0]?.clientX;
    if (typeof endX === 'number') {
      const delta = touchStartXRef.current - endX;
      if (Math.abs(delta) >= 40) {
        if (delta > 0) goNext();
        else goPrev();
      }
    }
    touchStartXRef.current = null;
  };

  return (
    <div
      className="cp-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Featured courses"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onPointerEnter={(event) => {
        if (event.pointerType !== 'touch') setIsHovered(true);
      }}
      onPointerLeave={handlePointerLeave}
      onMouseEnter={() => setIsHovered(true)}
      onMouseMove={handleMouseMove}
      onMouseLeave={handlePointerLeave}
      onFocus={handleFocus}
      onBlur={handleBlur}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div
        className="cp-carousel-stage"
        style={{
          '--px': `${pointerOffset.x}px`,
          '--py': `${pointerOffset.y}px`,
        }}
      >
        {courses.map((slide, idx) => {
          const isActive = idx === activeIndex;
          const pricing = coursesService.getCoursePriceForCountry(slide, countryCode);
          return (
            <div
              key={slide.id}
              className={`cp-car-slide${isActive ? ' is-active' : ''}`}
              aria-hidden={!isActive}
            >
              <div className="cp-car-parallax">
                <SlideArtwork field={slide.field} />
              </div>

              <div className="cp-car-card" aria-live={isActive ? 'polite' : undefined}>
                <span className="cp-car-cat">FEATURED · {slide.field.toUpperCase()}</span>
                <h2 className="cp-car-title">{slide.title}</h2>
                <div className="cp-car-bottom">
                  <span className="cp-car-uni">
                    {slide.university} · From {formatCurrencyAmount(pricing.totalFee, countryCode)}
                  </span>
                  <button
                    type="button"
                    className="cp-car-explore"
                    tabIndex={isActive ? 0 : -1}
                    onClick={() => onExploreCourse(slide)}
                  >
                    <span>Explore</span>
                    <span className="cp-car-explore-arrow" aria-hidden="true">
                      →
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* Top-left progress dots */}
        <div className="cp-car-dots" role="tablist" aria-label="Featured course slides">
          {courses.map((slide, idx) => {
            const isActive = idx === activeIndex;
            return (
              <button
                key={slide.id}
                type="button"
                role="tab"
                aria-selected={isActive}
                aria-label={`Show featured course ${idx + 1}: ${slide.title}`}
                className={`cp-car-dot${isActive ? ' is-active' : ''}${isPaused ? ' is-paused' : ''}`}
                onClick={() => setActiveIndex(idx)}
              >
                <span className="cp-car-dot-fill" />
              </button>
            );
          })}
        </div>

        {/* Top-right 42px round arrow buttons */}
        <div className="cp-carousel-controls">
          <button
            type="button"
            className="cp-car-arrow"
            onClick={goPrev}
            aria-label="Previous featured course"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M15 6l-6 6 6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>

          <button
            type="button"
            className="cp-car-arrow"
            onClick={goNext}
            aria-label="Next featured course"
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true">
              <path d="M9 6l6 6-6 6" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
