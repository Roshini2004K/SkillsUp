import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { HERO_SLIDES } from '../data/heroSlides';

const SLIDE_DURATION_MS = 5000;

function splitWords(text, counter) {
  return text.split(' ').map((word) => {
    const wordIndex = counter.w++;
    const chars = [...word].map((ch) => ({
      ch,
      c: counter.c++,
    }));
    return { word, w: wordIndex, chars };
  });
}

function buildPreparedSlides() {
  return HERO_SLIDES.map((slide) => {
    const counter = { w: 0, c: 0 };
    const titleWords = splitWords(slide.title, counter);
    const highlightWords =
      slide.animation === 'type' ? null : splitWords(slide.highlight, counter);
    const tt = 0.25 + [...slide.title].length * 0.03 + 0.1;
    const bd =
      slide.animation === 'type'
        ? tt + 0.7
        : slide.animation === 'fade'
          ? 1.3
          : slide.animation === 'mask'
            ? 0.1 + counter.w * 0.09 + 0.6
            : 0.15 + counter.w * 0.1 + 0.5;

    return {
      ...slide,
      titleWords,
      highlightWords,
      tt: `${tt.toFixed(2)}s`,
      bd: `${bd.toFixed(2)}s`,
    };
  });
}

function renderSplitText(words, keyPrefix) {
  return words.map((wordObj, idx) => (
    <Fragment key={`${keyPrefix}-${wordObj.w}`}>
      <span className="wd" style={{ '--w': wordObj.w }}>
        <span className="in">
          {wordObj.chars.map((charObj) => (
            <span key={charObj.c} className="ch" style={{ '--c': charObj.c }}>
              {charObj.ch}
            </span>
          ))}
        </span>
      </span>
      {idx < words.length - 1 ? ' ' : null}
    </Fragment>
  ));
}

export default function HeroCarousel() {
  const preparedSlides = useMemo(() => buildPreparedSlides(), []);

  // Start at -1 and activate slide 0 on mount so slide 0 plays its initial reveal animation
  const [active, setActive] = useState(-1);
  const [replayNonce, setReplayNonce] = useState(0);

  const heroRef = useRef(null);
  const slideImgRefs = useRef([]);
  const timerRef = useRef(null);
  const pausedRef = useRef(false);
  const touchStartXRef = useRef(null);
  const activeRef = useRef(0);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const go = useCallback(
    (nextIndex) => {
      const len = preparedSlides.length;
      const resolved = ((nextIndex % len) + len) % len;
      activeRef.current = resolved;
      setActive(resolved);
      setReplayNonce((n) => n + 1);

      const nextImg = slideImgRefs.current[(resolved + 1) % len];
      if (nextImg && typeof nextImg.decode === 'function') {
        nextImg.decode().catch(() => {});
      }
    },
    [preparedSlides.length]
  );

  const startProgressCycle = useCallback(() => {
    clearTimer();
    if (pausedRef.current) return;
    timerRef.current = setTimeout(() => {
      go(activeRef.current + 1);
    }, SLIDE_DURATION_MS);
  }, [clearTimer, go]);

  // Trigger slide 0 entrance after first layout paint (matching original go(0) after offsetWidth)
  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      go(0);
    });
    return () => cancelAnimationFrame(raf);
  }, [go]);

  // Restart progress bar & auto-advance timer whenever active slide changes or replays
  useEffect(() => {
    if (active < 0) return undefined;
    startProgressCycle();
    return () => {
      clearTimer();
    };
  }, [active, replayNonce, startProgressCycle, clearTimer]);

  // Pause timer when tab is hidden, resume when visible
  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) {
        clearTimer();
      } else if (!pausedRef.current) {
        startProgressCycle();
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, [clearTimer, startProgressCycle]);

  const handleKeyDown = (e) => {
    if (e.key === 'ArrowLeft') {
      go(activeRef.current - 1);
    } else if (e.key === 'ArrowRight') {
      go(activeRef.current + 1);
    }
  };

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 50) {
      go(dx < 0 ? activeRef.current + 1 : activeRef.current - 1);
    }
  };

  return (
    <section
      ref={heroRef}
      className="hero"
      tabIndex={0}
      aria-roledescription="carousel"
      aria-label="Featured programmes"
      onKeyDown={handleKeyDown}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
    >
      <div className="slides">
        {preparedSlides.map((slide, k) => {
          const isCurrent = k === (active < 0 ? 0 : active);
          return (
            <img
              key={k}
              ref={(el) => {
                slideImgRefs.current[k] = el;
              }}
              className={`slide${isCurrent ? ' on' : ''}`}
              src={slide.image}
              alt={slide.alt}
              style={{ objectPosition: slide.objectPosition }}
            />
          );
        })}
      </div>

      <div className="shade" />

      <div className="wrap hero-grid">
        <div className="sls" id="sls">
          {preparedSlides.map((slide, n) => {
            const isCurrent = n === active;
            return (
              <article
                key={n}
                className={`sc${isCurrent ? ' on' : ''}`}
                data-a={slide.animation}
                style={{ '--tt': slide.tt, '--bd': slide.bd }}
                aria-hidden={!isCurrent}
                aria-label={`Slide ${n + 1} of ${preparedSlides.length}`}
              >
                {n === 0 ? (
                  <h1 className="t" aria-label={slide.title}>
                    {renderSplitText(slide.titleWords, `t-${n}`)}
                  </h1>
                ) : (
                  <h2 className="t" aria-label={slide.title}>
                    {renderSplitText(slide.titleWords, `t-${n}`)}
                  </h2>
                )}
                <p className="hi">
                  {slide.animation === 'type'
                    ? slide.highlight
                    : renderSplitText(slide.highlightWords, `h-${n}`)}
                </p>
                <p className="dsc">{slide.description}</p>
                <div className="acts">
                  {slide.primaryCta.href.startsWith('/') ? (
                    <Link
                      className={`btn ${
                        slide.primaryCta.label === 'Explore Programmes' ? 'sweep' : 'pri'
                      }`}
                      to={slide.primaryCta.href}
                    >
                      {slide.primaryCta.label}
                    </Link>
                  ) : (
                    <a
                      className={`btn ${
                        slide.primaryCta.label === 'Explore Programmes' ? 'sweep' : 'pri'
                      }`}
                      href={slide.primaryCta.href}
                    >
                      {slide.primaryCta.label}
                    </a>
                  )}
                  {slide.secondaryCta.href.startsWith('/') ? (
                    <Link className="btn ghost" to={slide.secondaryCta.href}>
                      {slide.secondaryCta.label}
                    </Link>
                  ) : (
                    <a className="btn ghost" href={slide.secondaryCta.href}>
                      {slide.secondaryCta.label}
                    </a>
                  )}
                </div>
                <ul className="pts">
                  {slide.points.map((point, q) => (
                    <li key={point} style={{ '--q': q }}>
                      {point}
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </div>

      <div className="wrap ctl">
        <div className="nav2">
          <button
            type="button"
            id="pv"
            aria-label="Previous slide"
            onClick={() => go(activeRef.current - 1)}
          >
            ‹
          </button>
          <div id="dots" role="group" aria-label="Choose slide">
            {preparedSlides.map((_, k) => (
              <button
                key={k}
                type="button"
                aria-label={`Go to slide ${k + 1}`}
                aria-current={k === (active < 0 ? 0 : active) ? 'true' : 'false'}
                onClick={() => go(k)}
              />
            ))}
          </div>
          <button
            type="button"
            id="nx"
            aria-label="Next slide"
            onClick={() => go(activeRef.current + 1)}
          >
            ›
          </button>
        </div>
      </div>
    </section>
  );
}
