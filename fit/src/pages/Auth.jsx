import { useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Activity, ArrowRight, CheckCircle2, Eye, EyeOff, HeartPulse, LockKeyhole, Mail, ShieldCheck, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";

function AuthField({ label, icon: Icon, children, hint }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-200">{label}</label>
      <div className="relative">
        <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-slate-500">
          <Icon size={18} />
        </span>
        {children}
      </div>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const inputClass = "w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-3 pl-11 pr-4 text-sm text-white outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10";

function GoogleIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.27-4.74 3.27-8.1z" />
      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
      <path fill="#FBBC05" d="M5.84 14.09a6.97 6.97 0 0 1 0-4.18V7.07H2.18a11 11 0 0 0 0 9.86l3.66-2.84z" />
      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5.38 12 5.38z" />
    </svg>
  );
}

function AuthForm({ mode }) {
  const isRegister = mode === "register";
  const { login, loginWithGoogle, register } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", confirmPassword: "",
    age: "", heightCm: "", gender: "prefer-not-to-say",
  });

  const passwordScore = useMemo(() => {
    const p = form.password;
    return [p.length >= 8, /[A-Z]/.test(p), /[a-z]/.test(p), /\d/.test(p), /[^A-Za-z0-9]/.test(p)].filter(Boolean).length;
  }, [form.password]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (isRegister && form.password !== form.confirmPassword) {
      toast.error("Passwords do not match");
      return;
    }
    if (form.password.length < 8) {
      toast.error("Password must contain at least 8 characters");
      return;
    }

    setBusy(true);
    try {
      if (isRegister) {
        const { confirmPassword, ...payload } = form;
        await register({
          ...payload,
          age: payload.age ? Number(payload.age) : undefined,
          heightCm: payload.heightCm ? Number(payload.heightCm) : undefined,
        });
      } else {
        await login(form.email.trim(), form.password);
      }
      toast.success(isRegister ? "Your FitTrack account is ready!" : "Welcome back!");
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (error) {
      toast.error(error.response?.data?.message || "Unable to continue. Please try again.");
    } finally {
      setBusy(false);
    }
  }

  async function handleGoogleLogin() {
    setGoogleBusy(true);
    try {
      await loginWithGoogle();
      toast.success("Welcome to FitTrack!");
      navigate(location.state?.from?.pathname || "/", { replace: true });
    } catch (error) {
      if (error.code !== "auth/popup-closed-by-user" && error.code !== "auth/cancelled-popup-request") {
        toast.error(error.response?.data?.message || "Google sign-in failed. Please try again.");
      }
    } finally {
      setGoogleBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#070d17] text-white">
      <div className="mx-auto grid min-h-screen max-w-7xl lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative hidden overflow-hidden border-r border-white/5 bg-gradient-to-br from-emerald-500/10 via-[#0b1724] to-cyan-500/10 p-12 lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -left-28 top-1/4 h-80 w-80 rounded-full bg-emerald-400/10 blur-3xl" />
          <div className="absolute -right-24 bottom-10 h-72 w-72 rounded-full bg-cyan-400/10 blur-3xl" />
          <Link to="/" className="relative inline-flex w-fit items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-emerald-400 text-slate-950 shadow-lg shadow-emerald-500/20">
              <Activity size={24} strokeWidth={2.5} />
            </span>
            <span className="text-2xl font-black tracking-tight">Fit<span className="text-emerald-400">Track</span></span>
          </Link>

          <div className="relative max-w-xl py-14">
            <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1.5 text-xs font-semibold tracking-wide text-emerald-300">
              <HeartPulse size={14} /> YOUR FITNESS, YOUR PACE
            </span>
            <h1 className="text-5xl font-black leading-[1.12] tracking-tight xl:text-6xl">
              Small steps.<br /><span className="text-emerald-400">Stronger you.</span>
            </h1>
            <p className="mt-6 max-w-md text-base leading-7 text-slate-400">
              Build healthy routines, track your workouts, understand your nutrition and celebrate every bit of progress.
            </p>
            <div className="mt-10 space-y-4">
              {[
                "Keep your workouts organised",
                "Stay aware of daily nutrition",
                "See your progress over time",
              ].map((item) => (
                <div key={item} className="flex items-center gap-3 text-sm text-slate-300">
                  <CheckCircle2 size={18} className="text-emerald-400" /> {item}
                </div>
              ))}
            </div>
          </div>

          <div className="relative flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-emerald-400" />
            Your account is protected with secure authentication.
          </div>
        </section>

        <section className="flex items-center justify-center px-5 py-10 sm:px-8">
          <div className="w-full max-w-md">
            <Link to="/" className="mb-10 inline-flex items-center gap-2 lg:hidden">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400 text-slate-950"><Activity size={22} /></span>
              <span className="text-xl font-black">Fit<span className="text-emerald-400">Track</span></span>
            </Link>

            <div className="mb-8">
              <p className="mb-3 text-sm font-semibold uppercase tracking-[0.2em] text-emerald-400">
                {isRegister ? "Start your journey" : "Good to see you"}
              </p>
              <h2 className="text-3xl font-black tracking-tight">{isRegister ? "Create account" : "Welcome back"}</h2>
              <p className="mt-2 text-sm text-slate-400">
                {isRegister ? "Create your account and make progress measurable." : "Log in to continue your fitness journey."}
              </p>
            </div>

            <form onSubmit={submit} className="space-y-5">
              {isRegister && (
                <AuthField label="Full name" icon={UserRound}>
                  <input className={inputClass} name="name" value={form.name} onChange={change} required minLength={2} maxLength={80} autoComplete="name" placeholder="Enter your full name" />
                </AuthField>
              )}

              <AuthField label="Email address" icon={Mail}>
                <input className={inputClass} name="email" type="email" value={form.email} onChange={change} required autoComplete="email" placeholder="you@example.com" />
              </AuthField>

              <AuthField label="Password" icon={LockKeyhole} hint={isRegister ? "Use at least 8 characters." : undefined}>
                <input className={`${inputClass} pr-12`} name="password" type={showPassword ? "text" : "password"} value={form.password} onChange={change} required minLength={8} autoComplete={isRegister ? "new-password" : "current-password"} placeholder="Enter your password" />
                <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? "Hide password" : "Show password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:text-white">
                  {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </AuthField>

              {isRegister && (
                <>
                  <div className="flex gap-1.5" aria-label="Password strength">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <span key={n} className={`h-1 flex-1 rounded-full ${passwordScore >= n ? "bg-emerald-400" : "bg-slate-800"}`} />
                    ))}
                  </div>
                  <AuthField label="Confirm password" icon={LockKeyhole}>
                    <input className={`${inputClass} pr-12`} name="confirmPassword" type={showConfirm ? "text" : "password"} value={form.confirmPassword} onChange={change} required minLength={8} autoComplete="new-password" placeholder="Re-enter your password" />
                    <button type="button" onClick={() => setShowConfirm((v) => !v)} aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"} className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-2 text-slate-500 transition hover:text-white">
                      {showConfirm ? <EyeOff size={18} /> : <Eye size={18} />}
                    </button>
                  </AuthField>
                  <div className="grid grid-cols-2 gap-3">
                    <AuthField label="Age (optional)" icon={UserRound}>
                      <input className={inputClass} name="age" type="number" min={13} max={110} value={form.age} onChange={change} placeholder="e.g. 21" />
                    </AuthField>
                    <AuthField label="Height in cm" icon={Activity}>
                      <input className={inputClass} name="heightCm" type="number" min={80} max={250} value={form.heightCm} onChange={change} placeholder="e.g. 170" />
                    </AuthField>
                  </div>
                  <AuthField label="Gender (optional)" icon={UserRound}>
                    <select className={`${inputClass} appearance-none`} name="gender" value={form.gender} onChange={change}>
                      <option value="prefer-not-to-say">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </AuthField>
                </>
              )}

              <button type="submit" disabled={busy || googleBusy} className="group flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/10 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? "Please wait..." : isRegister ? "Create my account" : "Login to FitTrack"}
                {!busy && <ArrowRight size={17} className="transition group-hover:translate-x-1" />}
              </button>
            </form>

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-800" />
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Or continue with</span>
              <span className="h-px flex-1 bg-slate-800" />
            </div>

            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={busy || googleBusy}
              className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-slate-700/80 bg-slate-900/70 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:border-slate-600 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <GoogleIcon />
              {googleBusy ? "Connecting to Google..." : "Continue with Google"}
            </button>

            <p className="mt-7 text-center text-sm text-slate-400">
              {isRegister ? "Already have an account?" : "New to FitTrack?"}{" "}
              <Link className="font-semibold text-emerald-400 hover:text-emerald-300" to={isRegister ? "/login" : "/register"}>
                {isRegister ? "Login" : "Create an account"}
              </Link>
            </p>
            <p className="mt-8 text-center text-xs text-slate-600">© {new Date().getFullYear()} FitTrack. Keep moving forward.</p>
          </div>
        </section>
      </div>
    </main>
  );
}

export const Login = () => <AuthForm mode="login" />;
export const Register = () => <AuthForm mode="register" />;
