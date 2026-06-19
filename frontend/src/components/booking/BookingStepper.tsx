'use client';
import { useBooking } from './BookingContext';

export function BookingStepper() {
  const { step, goToStep } = useBooking();

  const steps = [
    { n: 1, label: 'Disponibilités' },
    { n: 2, label: 'Prestations' },
    { n: 3, label: 'Informations' },
    { n: 4, label: 'Confirmation' },
  ];

  return (
    <div className="stepper">
      {steps.map(s => {
        let cls = 'step';
        if (step === s.n) cls += ' step-active';
        else if (step > s.n) cls += ' step-done';
        return (
          <div key={s.n} className={cls} onClick={() => step > s.n ? goToStep(s.n) : undefined}>
            <div className="step-circle">{step > s.n ? '✓' : s.n}</div>
            <div className="step-label">{s.label}</div>
          </div>
        );
      })}
    </div>
  );
}
