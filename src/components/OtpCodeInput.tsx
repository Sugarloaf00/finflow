import { useRef } from 'react';

interface OtpCodeInputProps {
  value: string;
  onChange: (next: string) => void;
  disabled?: boolean;
  length?: number;
  idPrefix?: string;
  autoFocus?: boolean;
}

export function OtpCodeInput({
  value,
  onChange,
  disabled = false,
  length = 6,
  idPrefix = 'ff-otp',
  autoFocus = false,
}: OtpCodeInputProps) {
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const digits = Array.from({ length }, (_, idx) => value[idx] ?? '');

  const setDigitAt = (index: number, char: string) => {
    const clean = char.replace(/\D/g, '');
    if (!clean) {
      const next = digits.map((d, i) => (i === index ? '' : d)).join('');
      onChange(next);
      return;
    }

    // Handle paste or multi-character autofill
    if (clean.length > 1) {
      const chars = clean.slice(0, length).split('');
      const merged = Array.from({ length }, (_, i) => {
        if (i >= index && i - index < chars.length) {
          return chars[i - index];
        }
        return digits[i] ?? '';
      });
      onChange(merged.join('').slice(0, length));
      const focusIdx = Math.min(length - 1, index + chars.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const nextDigits = [...digits];
    nextDigits[index] = clean[0];
    onChange(nextDigits.join('').slice(0, length));
    if (index < length - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace') {
      if (digits[index]) {
        e.preventDefault();
        setDigitAt(index, '');
      } else if (index > 0) {
        e.preventDefault();
        const nextDigits = [...digits];
        nextDigits[index - 1] = '';
        onChange(nextDigits.join(''));
        inputRefs.current[index - 1]?.focus();
      }
      return;
    }
    if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < length - 1) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, length);
    if (!pasted) return;
    e.preventDefault();
    onChange(pasted);
    const focusIdx = Math.min(length - 1, pasted.length);
    inputRefs.current[focusIdx]?.focus();
  };

  return (
    <div
      className="grid grid-cols-6 gap-1.5 sm:gap-2 w-full"
      role="group"
      aria-label="6-digit two-factor authentication code"
    >
      {digits.map((digit, idx) => (
        <input
          key={idx}
          ref={(el) => {
            inputRefs.current[idx] = el;
          }}
          id={`${idPrefix}-${idx}`}
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          maxLength={length}
          autoFocus={autoFocus && idx === 0}
          autoComplete={idx === 0 ? 'one-time-code' : 'off'}
          aria-label={`Verification code digit ${idx + 1} of ${length}`}
          disabled={disabled}
          value={digit}
          onChange={(e) => setDigitAt(idx, e.target.value)}
          onKeyDown={(e) => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={(e) => e.currentTarget.select()}
          className="w-full h-11 sm:h-12 text-center font-mono-num text-base sm:text-lg font-extrabold rounded-xl border-2 border-[var(--rv-border)] bg-[var(--rv-surface)] text-[var(--rv-ink)] focus:outline-none focus:border-[#007749] focus:ring-2 focus:ring-[#007749]/20 transition-all disabled:opacity-50"
        />
      ))}
    </div>
  );
}
