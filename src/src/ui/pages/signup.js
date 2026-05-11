import "../../style.css";
import { getAuthErrorMessage, signUp } from "../../auth/auth-service";
import { resetOnboardingState } from "../onboarding-state";

const form = document.querySelector("#signup-form");
const submitButton = document.querySelector("#signup-submit");
const feedback = document.querySelector("#signup-feedback");

function setBusyState(isBusy) {
  submitButton.disabled = isBusy;
  submitButton.textContent = isBusy ? "Creating account..." : "Create account";
}

function showFeedback(message, type = "error") {
  feedback.classList.remove(
    "hidden",
    "border-rose-800",
    "bg-rose-900/30",
    "text-rose-200",
    "border-emerald-800",
    "bg-emerald-900/30",
    "text-emerald-200",
  );

  if (type === "success") {
    feedback.classList.add(
      "border-emerald-800",
      "bg-emerald-900/30",
      "text-emerald-200",
    );
  } else {
    feedback.classList.add(
      "border-rose-800",
      "bg-rose-900/30",
      "text-rose-200",
    );
  }

  feedback.textContent = message;
}

function clearFeedback() {
  feedback.classList.add("hidden");
  feedback.textContent = "";
}

// Password Strength Checker Logic
const passwordInput = document.querySelector("#password");
const strengthContainer = document.querySelector(
  "#password-strength-container",
);
const strengthTextContainer = document.querySelector(
  "#password-strength-text-container",
);
const strengthBars = document.querySelectorAll(".strength-bar");
const strengthText = document.querySelector("#password-strength-text");

function checkPasswordStrength(password) {
  let score = 0;
  if (!password) return 0;

  // Length checks
  if (password.length > 5) score += 1; // Basic length
  if (password.length > 8) score += 1; // Good length

  // Complexity checks
  if (/[a-z]/.test(password)) score += 1; // Lowercase
  if (/[A-Z]/.test(password)) score += 1; // Uppercase
  if (/\d/.test(password)) score += 1; // Numbers
  if (/[^A-Za-z0-9]/.test(password)) score += 1; // Special characters

  // Normalize score to maximum of 4 for the UI (can score up to 6 above)
  const normalizedScore =
    Math.min(Math.floor((score * 4) / 6), 4) + (score >= 5 ? 1 : 0);
  return Math.min(normalizedScore, 4);
}

if (passwordInput) {
  passwordInput.addEventListener("input", (e) => {
    const password = e.target.value;

    if (password.length > 0) {
      strengthContainer.classList.remove("hidden", "flex");
      strengthContainer.classList.add("flex"); // Ensure it displays as flex
      strengthTextContainer.classList.remove("hidden");
    } else {
      strengthContainer.classList.add("hidden");
      strengthContainer.classList.remove("flex");
      strengthTextContainer.classList.add("hidden");
      return;
    }

    const score = checkPasswordStrength(password);

    // Clear old colors
    strengthBars.forEach((bar) => {
      bar.className =
        "strength-bar w-1/4 h-full bg-slate-700/50 rounded-full transition-all duration-500 ease-out shadow-[inset_0_1px_2px_rgba(0,0,0,0.4)]";
    });

    let config = { color: "text-slate-500", label: "Very Weak" };

    if (score === 1 || (password.length > 0 && score === 0)) {
      strengthBars[0].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.4)]";
      config = {
        color: "text-rose-400 drop-shadow-[0_0_5px_rgba(244,63,94,0.3)]",
        label: "Weak",
      };
    } else if (score === 2) {
      strengthBars[0].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]";
      strengthBars[1].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-amber-400 shadow-[0_0_10px_rgba(251,191,36,0.4)]";
      config = {
        color: "text-amber-400 drop-shadow-[0_0_5px_rgba(251,191,36,0.3)]",
        label: "Fair",
      };
    } else if (score === 3) {
      strengthBars[0].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)]";
      strengthBars[1].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)]";
      strengthBars[2].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-emerald-400 shadow-[0_0_10px_rgba(52,211,153,0.4)]";
      config = {
        color: "text-emerald-400 drop-shadow-[0_0_5px_rgba(52,211,153,0.3)]",
        label: "Good",
      };
    } else if (score >= 4) {
      strengthBars[0].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6)]";
      strengthBars[1].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6)]";
      strengthBars[2].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6)]";
      strengthBars[3].className =
        "strength-bar w-1/4 h-full rounded-full transition-all duration-500 ease-out bg-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.6)]";
      config = {
        color: "text-cyan-400 drop-shadow-[0_0_8px_rgba(34,211,238,0.5)]",
        label: "Strong",
      };
    }

    strengthText.textContent = config.label;
  });
}

function validatePayload({ email, password }) {
  if (!email || !password) {
    return "Email and password are required.";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters long.";
  }

  return null;
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  clearFeedback();

  const formData = new FormData(form);
  const payload = {
    fullName: String(formData.get("fullName") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    password: String(formData.get("password") || ""),
    redirectTo: "/onboarding.html",
  };

  const validationError = validatePayload(payload);
  if (validationError) {
    showFeedback(validationError);
    return;
  }

  setBusyState(true);

  try {
    const { data, error } = await signUp(payload);

    if (error) {
      showFeedback(getAuthErrorMessage(error, "signup"));
      return;
    }

    // Supabase returns a fake user with empty identities if the email already exists
    // (when email confirmations are enabled, to prevent user enumeration).
    if (
      data?.user &&
      data.user.identities &&
      data.user.identities.length === 0
    ) {
      showFeedback(
        "An account with this email already exists. Try logging in or verify your email.",
      );
      return;
    }

    const newUserId = data?.session?.user?.id || data?.user?.id;

    if (newUserId) {
      resetOnboardingState(newUserId);
    }

    if (data?.session?.user?.id) {
      showFeedback("Account created. Redirecting to onboarding...", "success");
      window.location.assign("/onboarding.html");
      return;
    }

    showFeedback("Account created. Redirecting to verification...", "success");
    window.location.assign("/verify.html?next=%2Fonboarding.html");
  } catch (error) {
    showFeedback(getAuthErrorMessage(error, "signup"));
  } finally {
    setBusyState(false);
  }
});
