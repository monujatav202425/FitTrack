import { useEffect, useState } from "react";
import { Activity, Check, CircleUserRound, Mail, Ruler, Save, ShieldCheck, UserRound } from "lucide-react";
import toast from "react-hot-toast";
import { useAuth } from "../context/AuthContext";
import { auth } from "../firebase";

const initialForm = { name: "", age: "", heightCm: "", gender: "prefer-not-to-say" };

function Field({ label, icon: Icon, children, hint }) {
  return (
    <div className="space-y-2">
      <label className="block text-sm font-semibold text-slate-300">{label}</label>
      <div className="relative">
        {Icon && <Icon size={17} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />}
        {children}
      </div>
      {hint && <p className="text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

const controlClass = "w-full rounded-xl border border-slate-700 bg-slate-950/60 px-4 py-3 text-sm text-slate-100 outline-none transition placeholder:text-slate-600 focus:border-emerald-400 focus:ring-4 focus:ring-emerald-400/10";
const iconControlClass = `${controlClass} pl-10`;

export default function Profile() {
  const { user, updateProfile } = useAuth();
  const [form, setForm] = useState(initialForm);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setForm({
      name: user?.name || "",
      age: user?.age ?? "",
      heightCm: user?.heightCm ?? "",
      gender: user?.gender || "prefer-not-to-say",
    });
  }, [user]);

  function change(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    if (form.name.trim().length < 2) {
      toast.error("Name must contain at least 2 characters");
      return;
    }
    if (form.age !== "" && (Number(form.age) < 13 || Number(form.age) > 110)) {
      toast.error("Please enter an age between 13 and 110");
      return;
    }
    if (form.heightCm !== "" && (Number(form.heightCm) < 80 || Number(form.heightCm) > 250)) {
      toast.error("Height must be between 80 and 250 cm");
      return;
    }

    setBusy(true);
    try {
      await updateProfile({
        name: form.name.trim(),
        age: form.age === "" ? null : Number(form.age),
        heightCm: form.heightCm === "" ? null : Number(form.heightCm),
        gender: form.gender,
      });
      toast.success("Profile updated successfully");
    } catch (error) {
      toast.error(error.response?.data?.message || "Could not update your profile");
    } finally {
      setBusy(false);
    }
  }

  const initials = (user?.name || "U").trim().charAt(0).toUpperCase();
  const providerLabels = {
    password: "Email & password",
    "google.com": "Google",
  };
  const signInMethods =
    auth.currentUser?.providerData
      ?.map((item) => providerLabels[item.providerId] || item.providerId)
      .filter(Boolean)
      .join(", ") || "Email & password";

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-[0.18em] text-emerald-400">Your account</p>
        <h1 className="mt-2 text-3xl font-black tracking-tight text-white">Profile & Settings</h1>
        <p className="mt-2 text-sm text-slate-400">Manage your personal details and fitness profile.</p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-r from-emerald-500/10 via-[#111d2e] to-cyan-500/10 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="grid h-20 w-20 shrink-0 place-items-center rounded-2xl border border-emerald-300/20 bg-emerald-400/15 text-3xl font-black text-emerald-300">
            {initials}
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-xl font-bold text-white">{user?.name || "FitTrack member"}</h2>
            <p className="mt-1 truncate text-sm text-slate-400">{user?.email}</p>
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <ShieldCheck size={14} /> Account active
            </span>
          </div>
          <div className="rounded-xl border border-white/5 bg-slate-950/30 px-4 py-3 text-sm text-slate-400">
            <div className="flex items-center gap-2"><Activity size={16} className="text-emerald-400" /> Fitness profile</div>
            <p className="mt-1 text-xs text-slate-500">Keep your details up to date</p>
          </div>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-[1fr_0.72fr]">
        <section className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5 sm:p-7">
          <div className="mb-6 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-400/10 text-emerald-300"><CircleUserRound size={20} /></span>
            <div>
              <h2 className="font-bold text-white">Personal information</h2>
              <p className="text-xs text-slate-500">Update the details associated with your account.</p>
            </div>
          </div>

          <form onSubmit={submit} className="space-y-5">
            <Field label="Full name" icon={UserRound}>
              <input className={iconControlClass} name="name" value={form.name} onChange={change} required minLength={2} maxLength={80} placeholder="Your full name" />
            </Field>

            <Field label="Email address" icon={Mail} hint="Email address is linked to your account and cannot be changed here.">
              <input className={`${iconControlClass} cursor-not-allowed opacity-70`} value={user?.email || ""} readOnly aria-readonly="true" />
            </Field>

            <div className="grid gap-5 sm:grid-cols-2">
              <Field label="Age" icon={UserRound}>
                <input className={iconControlClass} name="age" type="number" min={13} max={110} value={form.age} onChange={change} placeholder="Enter age" />
              </Field>
              <Field label="Height (cm)" icon={Ruler}>
                <input className={iconControlClass} name="heightCm" type="number" min={80} max={250} value={form.heightCm} onChange={change} placeholder="e.g. 170" />
              </Field>
            </div>

            <Field label="Gender">
              <select className={controlClass} name="gender" value={form.gender} onChange={change}>
                <option value="prefer-not-to-say">Prefer not to say</option>
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </Field>

            <div className="flex flex-col-reverse gap-3 border-t border-slate-800 pt-5 sm:flex-row sm:justify-end">
              <button type="button" onClick={() => setForm({
                name: user?.name || "", age: user?.age ?? "", heightCm: user?.heightCm ?? "",
                gender: user?.gender || "prefer-not-to-say",
              })} className="rounded-xl border border-slate-700 px-5 py-3 text-sm font-semibold text-slate-300 transition hover:bg-slate-800">
                Reset changes
              </button>
              <button type="submit" disabled={busy} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-400 px-5 py-3 text-sm font-bold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60">
                {busy ? "Saving..." : <><Save size={16} /> Save changes</>}
              </button>
            </div>
          </form>
        </section>

        <aside className="space-y-5">
          <section className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><ShieldCheck size={20} /></span>
              <div>
                <h3 className="font-bold text-white">Account security</h3>
                <p className="text-xs text-slate-500">Authentication status</p>
              </div>
            </div>
            <div className="mt-5 space-y-3 text-sm">
              <div className="flex items-center justify-between gap-3 border-b border-slate-800 pb-3">
                <span className="text-slate-400">Sign-in method</span><span className="font-medium text-slate-200">{signInMethods}</span>
              </div>
              <div className="flex items-center justify-between gap-3">
                <span className="text-slate-400">Session</span><span className="inline-flex items-center gap-1.5 text-emerald-300"><Check size={14} /> Active</span>
              </div>
            </div>
            <p className="mt-4 rounded-xl bg-slate-950/50 p-3 text-xs leading-5 text-slate-500">
              Your password is stored securely by the server. Password changes are not available on this page.
            </p>
          </section>

          <section className="rounded-2xl border border-slate-800 bg-[#111c2d] p-5">
            <h3 className="font-bold text-white">Why keep your profile updated?</h3>
            <p className="mt-2 text-sm leading-6 text-slate-400">
              Your height and age help provide context for your fitness records. Make sure these details are accurate before using your BMI history.
            </p>
            <div className="mt-4 flex items-start gap-2 rounded-xl border border-amber-400/15 bg-amber-400/5 p-3 text-xs leading-5 text-amber-200/80">
              <Activity size={15} className="mt-0.5 shrink-0" />
              BMI is a screening measure, not a medical diagnosis.
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
