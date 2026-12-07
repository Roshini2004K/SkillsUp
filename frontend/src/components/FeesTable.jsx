import { computeMonthlyEmi, formatINR } from '../data/fees';

export default function FeesTable({
  programs = [],
  selectedProgramId = null,
  onSelectProgram,
}) {
  return (
    <div className="ls-table-card">
      <div className="ls-table-scroll" role="region" aria-label="Program tuition fees table" tabIndex={0}>
        <table className="ls-fees-table">
          <caption className="ls-sr-only">
            Sample program tuition fees, duration, and monthly instalment estimates
          </caption>
          <thead>
            <tr>
              <th scope="col">Program</th>
              <th scope="col">Duration</th>
              <th scope="col">Total fee</th>
              <th scope="col">Per month</th>
            </tr>
          </thead>
          <tbody>
            {programs.map((program) => {
              const isSelected = program.id === selectedProgramId;
              const monthly = computeMonthlyEmi(program.totalFee, program.durationMonths);
              return (
                <tr
                  key={program.id}
                  className={isSelected ? 'is-selected' : undefined}
                  onClick={onSelectProgram ? () => onSelectProgram(program) : undefined}
                >
                  <td>
                    <span className="ls-table-program">{program.name}</span>
                  </td>
                  <td>{program.durationMonths} months</td>
                  <td className="ls-table-num">{formatINR(program.totalFee)}</td>
                  <td className="ls-table-num ls-table-monthly">{formatINR(monthly)}/mo</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
