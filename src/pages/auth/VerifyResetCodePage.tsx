import {
  FormField,
  FormHelp,
  FormLabel,
} from "../../components/popups/FormPrimitives";
import {
  useRef,
  useState,
  useEffect,
  type FormEvent,
  type ClipboardEvent,
  type KeyboardEvent,
} from "react";
import { ui } from "../../libs/ui";
import { cn } from "../../libs/utils";
import { paths } from "../../routes/paths";
import { verifyResetCode } from "../../apis/auth";
import { getFriendlyApiErrorMessage } from "../../apis";
import { Button } from "../../components/buttons/Button";
import { AuthLayout } from "../../components/layout/AuthLayout";
import { Link, useLocation, useNavigate } from "react-router-dom";

const CODE_LENGTH = 6;

export function VerifyResetCodePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const email =
    typeof location.state?.email === "string"
      ? location.state.email.trim()
      : "";
  const [digits, setDigits] = useState<string[]>(() =>
    Array.from({ length: CODE_LENGTH }, () => "")
  );
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState("");
  const [codeError, setCodeError] = useState("");
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (!email) {
      navigate(paths.forgotPassword, { replace: true });
      return;
    }
    inputRefs.current[0]?.focus();
  }, [email, navigate]);

  function codeValue() {
    return digits.join("");
  }

  function updateDigit(index: number, value: string) {
    const digit = value.replace(/\D/g, "").slice(-1);
    setDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    setCodeError("");
    setStatus("");
    if (digit && index < CODE_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputRefs.current[index - 1]?.focus();
    }
    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  function onPaste(event: ClipboardEvent<HTMLInputElement>) {
    event.preventDefault();
    const pasted = event.clipboardData
      .getData("text")
      .replace(/\D/g, "")
      .slice(0, CODE_LENGTH);
    if (!pasted) return;

    const next = Array.from(
      { length: CODE_LENGTH },
      (_, index) => pasted[index] ?? ""
    );
    setDigits(next);
    setCodeError("");
    setStatus("");
    const focusIndex = Math.min(pasted.length, CODE_LENGTH - 1);
    inputRefs.current[focusIndex]?.focus();
  }

  function validate() {
    const code = codeValue();
    if (code.length !== CODE_LENGTH) {
      setCodeError("Enter the 6-digit verification code.");
      return false;
    }
    setCodeError("");
    return true;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting || !email) return;
    setStatus("");
    if (!validate()) return;

    setSubmitting(true);
    try {
      const result = await verifyResetCode({
        Email: email,
        Code: codeValue(),
      });

      if (!result.Valid) {
        setStatus(result.Message || "Invalid or expired code.");
        return;
      }

      navigate(paths.updatePassword, {
        replace: true,
        state: { email, resetVerified: true },
      });
    } catch (error) {
      setStatus(getFriendlyApiErrorMessage(error, "Invalid or expired code."));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <form onSubmit={onSubmit}>
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5 text-base font-extrabold text-text-1">
            <span className="flex size-7 items-center justify-center rounded-lg bg-accent">
              <svg className="size-3.5" viewBox="0 0 14 14" fill="none">
                <circle cx="7" cy="7" r="5" stroke="#fff" strokeWidth="1.8" />
                <path
                  d="M4.5 7h5M7 4.5v5"
                  stroke="#fff"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </span>
            Verify code
          </div>
        </div>

        <div className={ui.formBody}>
          <p className="mb-1.5 text-[13.5px] leading-normal text-text-2">
            We sent a 6-digit code to{" "}
            <span className="font-semibold text-text-1">{email}</span>.
          </p>
          <p className="mb-5 text-[12.5px] leading-normal text-text-3">
            Enter the code below to continue resetting your password.
          </p>

          <FormField>
            <FormLabel required>Verification code</FormLabel>
            <div
              className="flex items-center justify-between gap-2 max-[420px]:gap-1.5"
              role="group"
              aria-label="6-digit verification code"
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  ref={(node) => {
                    inputRefs.current[index] = node;
                  }}
                  id={index === 0 ? "verify-reset-code-0" : undefined}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  value={digit}
                  onChange={(event) => updateDigit(index, event.target.value)}
                  onKeyDown={(event) => onKeyDown(index, event)}
                  onPaste={onPaste}
                  aria-invalid={Boolean(codeError || status)}
                  className={cn(
                    "h-12 w-full max-w-[52px] rounded-lg border border-[#d9dce3] bg-white text-center font-sans text-[20px] font-bold tracking-wide text-[#050816] outline-none transition-[border-color,box-shadow] duration-150 focus:border-accent focus:shadow-[0_0_0_3px_rgba(26,86,219,0.10)]",
                    (codeError || status) &&
                      "border-red focus:border-red focus:shadow-[0_0_0_3px_rgba(220,38,38,0.12)]"
                  )}
                />
              ))}
            </div>
            {codeError ? (
              <FormHelp>
                <span className="text-red">{codeError}</span>
              </FormHelp>
            ) : null}
          </FormField>

          {status ? (
            <div className="mt-3 text-[13px] leading-normal font-bold text-red">
              {status}
            </div>
          ) : null}
        </div>

        <div className={ui.formActions}>
          <Button
            variant="primary"
            type="submit"
            disabled={submitting}
            className={cn(
              "w-full flex-1",
              submitting && "cursor-not-allowed opacity-60"
            )}
          >
            {submitting ? "Verifying…" : "Verify"}
          </Button>
        </div>

        <div className="px-5 pb-5 text-center text-[13px] text-text-2">
          <Link
            to={paths.forgotPassword}
            className="font-semibold text-accent no-underline hover:underline"
          >
            Use a different email
          </Link>
          <span className="mx-2 text-text-3">·</span>
          <Link
            to={paths.login}
            className="font-semibold text-accent no-underline hover:underline"
          >
            Back to Login
          </Link>
        </div>
      </form>
    </AuthLayout>
  );
}
