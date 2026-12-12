const STEPS = ['Sign in', 'Shipping', 'Payment', 'Place order'];

export default function CheckoutSteps({ step = 1 }) {
  return (
    <ol className="steps" aria-label="Checkout progress">
      {STEPS.map((label, i) => (
        <li key={label} className={i < step ? 'done' : ''} aria-current={i === step - 1 ? 'step' : undefined}>
          {label}
        </li>
      ))}
    </ol>
  );
}
