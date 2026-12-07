/**
 * Reusable accessible multi-step progress & navigation wrapper.
 * Prevents skipping steps (Next is disabled until `canProceed` is true),
 * preserves data when going Back, and prevents double submits while `isSubmitting`.
 */
export default function Stepper({
  steps = [],
  currentStep = 0,
  canProceed = false,
  isSubmitting = false,
  onBack,
  onNext,
  onSubmit,
  submitLabel = 'Submit',
  submittingLabel = 'Submitting…',
  children,
}) {
  const totalSteps = steps.length;
  const isFirst = currentStep <= 0;
  const isLast = currentStep >= totalSteps - 1;
  const progressPct = totalSteps > 0 ? ((currentStep + 1) / totalSteps) * 100 : 0;

  return (
    <div className="ls-stepper">
      <div className="ls-stepper-head" aria-live="polite">
        <div className="ls-stepper-top">
          <span className="ls-stepper-count">
            Step {currentStep + 1} of {totalSteps}
          </span>
          <span className="ls-stepper-name">{steps[currentStep]?.label}</span>
        </div>

        <div
          className="ls-stepper-track"
          role="progressbar"
          aria-valuemin={1}
          aria-valuemax={totalSteps}
          aria-valuenow={currentStep + 1}
          aria-label={`Step ${currentStep + 1} of ${totalSteps}: ${steps[currentStep]?.label || ''}`}
        >
          <span className="ls-stepper-fill" style={{ width: `${progressPct}%` }} />
        </div>

        <ol className="ls-stepper-pills">
          {steps.map((step, index) => {
            const state =
              index < currentStep
                ? 'is-done'
                : index === currentStep
                  ? 'is-current'
                  : 'is-upcoming';
            return (
              <li
                key={step.id || step.label}
                className={`ls-stepper-pill ${state}`}
                aria-current={index === currentStep ? 'step' : undefined}
              >
                <span className="ls-stepper-num" aria-hidden="true">
                  {index < currentStep ? '✓' : index + 1}
                </span>
                <span>{step.shortLabel || step.label}</span>
              </li>
            );
          })}
        </ol>
      </div>

      <div className="ls-stepper-body">{children}</div>

      <div className="ls-stepper-actions">
        {!isFirst && (
          <button
            type="button"
            className="ls-btn ls-btn--ghost"
            onClick={onBack}
            disabled={isSubmitting}
          >
            Back
          </button>
        )}

        {!isLast ? (
          <button
            type="button"
            className="ls-btn ls-btn--gradient ls-stepper-next"
            disabled={!canProceed || isSubmitting}
            onClick={onNext}
          >
            Next step
          </button>
        ) : (
          <button
            type="submit"
            className="ls-btn ls-btn--gradient ls-stepper-next"
            disabled={!canProceed || isSubmitting}
            aria-busy={isSubmitting}
            onClick={onSubmit}
          >
            {isSubmitting ? submittingLabel : submitLabel}
          </button>
        )}
      </div>
    </div>
  );
}
