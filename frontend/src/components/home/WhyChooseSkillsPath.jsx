import { Link } from 'react-router-dom';
import { ArrowRight, FileCheck, Globe, GraduationCap, Layers, Wallet } from 'lucide-react';
import IconTile from './IconTile';
import VerifiedVisual from './VerifiedVisual';
import styles from './WhyChooseSkillsPath.module.css';

function MiniTrackIcon({ kind }) {
  if (kind === 'degree') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a8821a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M22 10v6M2 10l10-5 10 5-10 5z" />
        <path d="M6 12v5c3 3 9 3 12 0v-5" />
      </svg>
    );
  }
  if (kind === 'cert') {
    return (
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a8821a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="12" cy="9" r="5" />
        <path d="M15 13.5 16.5 21l-4.5-2.5L7.5 21 9 13.5" />
      </svg>
    );
  }
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#4a1f8a" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="3" />
      <path d="M8 9h8M8 13h5" />
    </svg>
  );
}

function MiniBankIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#4a1f8a" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 5l9 5.5" />
      <path d="M6 10.5V18M10 10.5V18M14 10.5V18M18 10.5V18M4 19h16" />
    </svg>
  );
}

export default function WhyChooseSkillsPath() {
  return (
    <section
      id="why-skillsup"
      className={`${styles.section} sp-why`}
      aria-labelledby="sh-why-title"
    >
      {/* Decorative floating gold diamond outlines */}
      <span className={`${styles.floatDiamond} ${styles.floatDiamondLeft}`} aria-hidden="true" />
      <span className={`${styles.floatDiamond} ${styles.floatDiamondRight}`} aria-hidden="true" />
      <span className={`${styles.floatDiamond} ${styles.floatDiamondBottom}`} aria-hidden="true" />

      <div className={styles.container}>
        <div className={styles.head}>
          <h2 id="sh-why-title" className={styles.heading}>
            <span className={styles.headingLine}>Why Learners Choose</span>
            <span className={styles.headingAccent}>SkillsPath</span>
          </h2>
          <p className={styles.subcopy}>
            Explore programmes, compare options, and manage your online learning and admission journey in one place.
          </p>
        </div>

        <div className={styles.bento}>
          {/* Row 1 Left: Featured Royal Purple */}
          <article className={`${styles.tile} ${styles.tileFeatured} sp-card sp-card--featured`}>
            <div className={styles.featuredCopy}>
              <IconTile icon={GraduationCap} featured />
              <span className={styles.eyebrow}>Featured Benefit</span>
              <h3 className={styles.featuredTitle}>Verified Learning Access</h3>
              <p className={styles.featuredDesc}>
                Access secure, verified learning credentials and seamlessly track progress for admission and payment confirmation.
              </p>
              <Link to="/verify" className={styles.featuredLink}>
                <span>Explore verified access</span>
                <span aria-hidden="true">→</span>
              </Link>
            </div>

            <div className={styles.featuredVisual} aria-hidden="true">
              <VerifiedVisual />
            </div>
          </article>

          {/* Row 1 Right: Multiple Academic Tracks */}
          <article className={`${styles.tile} ${styles.tileTracks} sp-card`}>
            <div className={styles.tracksTop}>
              <IconTile icon={Layers} />
              <div className={styles.tracksMiniStack} aria-hidden="true">
                <div className={styles.trackMiniCard}>
                  <MiniTrackIcon kind="degree" />
                  <span className={styles.trackMiniMeta}>
                    <span>Degree</span>
                    <span className={styles.trackSkeleton} />
                  </span>
                </div>
                <div className={styles.trackMiniCard}>
                  <MiniTrackIcon kind="cert" />
                  <span className={styles.trackMiniMeta}>
                    <span>Certificate</span>
                    <span className={styles.trackSkeleton} />
                  </span>
                </div>
                <div className={styles.trackMiniCard}>
                  <MiniTrackIcon kind="micro" />
                  <span className={styles.trackMiniMeta}>
                    <span>Micro-credential</span>
                    <span className={styles.trackSkeleton} />
                  </span>
                </div>
              </div>
            </div>
            <div>
              <h3 className={`${styles.tileTitle} sp-card__title`}>Multiple Academic Tracks</h3>
              <p className={`${styles.tileDesc} sp-card__desc`}>
                Diverse pathways tailored for career advancement across multiple disciplines.
              </p>
            </div>
            <ArrowRight className="sp-arrow" aria-hidden="true" size={18} strokeWidth={1.5} />
          </article>

          {/* Row 2 Left: World-Class Programme Choices */}
          <article className={`${styles.tile} ${styles.tileChoices} sp-card`}>
            <div className={styles.choicesCopy}>
              <IconTile icon={Globe} />
              <div>
                <h3 className={`${styles.tileTitle} sp-card__title`}>World-Class Programme Choices</h3>
                <p className={`${styles.tileDesc} sp-card__desc`}>
                  Curated programs from top-tier global universities and institutions.
                </p>
              </div>
            </div>
            <div className={styles.choicesGrid} aria-hidden="true">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className={styles.ratingMiniCard}>
                  <div className={styles.ratingMiniTop}>
                    <MiniBankIcon />
                    <span className={styles.ratingSkeleton} />
                  </div>
                  <div className={styles.ratingStars}>★★★★★</div>
                </div>
              ))}
            </div>
            <ArrowRight className="sp-arrow" aria-hidden="true" size={18} strokeWidth={1.5} />
          </article>

          {/* Row 2 Center: Clear Program Information */}
          <article className={`${styles.tile} ${styles.tileInfo} sp-card`}>
            <div className={styles.infoTop}>
              <IconTile icon={FileCheck} />
              <div className={styles.infoChecklistCard} aria-hidden="true">
                {[0, 1, 2].map((i) => (
                  <div key={i} className={styles.infoCheckRow}>
                    <span className={styles.infoCheckMark}>✓</span>
                    <span className={styles.infoCheckBar} />
                  </div>
                ))}
              </div>
            </div>
            <div>
              <h3 className={`${styles.tileTitle} sp-card__title`}>Clear Program Information</h3>
              <p className={`${styles.tileDesc} sp-card__desc`}>
                Transparent curriculum, syllabus, and outcomes breakdown.
              </p>
            </div>
            <ArrowRight className="sp-arrow" aria-hidden="true" size={18} strokeWidth={1.5} />
          </article>

          {/* Row 2 Right: Flexible Payment Options */}
          <article className={`${styles.tile} ${styles.tilePayments} sp-card`}>
            <div className={styles.paymentsCopy}>
              <IconTile icon={Wallet} />
              <div>
                <h3 className={`${styles.tileTitle} sp-card__title`}>Flexible Payment Options</h3>
                <p className={`${styles.tileDesc} sp-card__desc`}>
                  Installments, sponsorship, and transparent funding plans.
                </p>
              </div>
            </div>
            <div className={styles.fundingRows} aria-hidden="true">
              {[0, 1, 2].map((i) => (
                <div key={i} className={styles.fundingRow}>
                  <span className={styles.fundingDot}>✓</span>
                  <span className={styles.fundingBar} />
                  <span className={styles.fundingPill} />
                </div>
              ))}
            </div>
            <ArrowRight className="sp-arrow" aria-hidden="true" size={18} strokeWidth={1.5} />
          </article>
        </div>
      </div>
    </section>
  );
}
