"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Eye, EyeOff, GraduationCap, LockKeyhole, Mail, Phone, UserRound, Hash } from "lucide-react";
import { createClient } from "@/lib/supabase";

type AcademicLevel = { id: number; name: string };

export default function RegisterPage() {
  const [levels, setLevels] = useState<AcademicLevel[]>([]);
  const [loadingLevels, setLoadingLevels] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [fullName, setFullName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameTouched, setUsernameTouched] = useState(false);
  const [admissionYear, setAdmissionYear] = useState("");
  const [matricSuffix, setMatricSuffix] = useState("");
  const [levelId, setLevelId] = useState("");
  const [gender, setGender] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let mounted = true;
    async function loadLevels() {
      try {
        const { data, error } = await createClient().from("academic_levels")
          .select("id,name").eq("is_active", true).order("sort_order");
        if (error) throw error;
        if (mounted) setLevels(data ?? []);
      } catch (err) {
        if (mounted) setError(err instanceof Error ? err.message : "Unable to load academic levels.");
      } finally {
        if (mounted) setLoadingLevels(false);
      }
    }
    void loadLevels();
    return () => { mounted = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setSuccess("");
    const cleanName = fullName.trim().replace(/\s+/g, " ");
    const cleanMatric = `UJ/${admissionYear}/EN/${matricSuffix}`;
    const cleanUsername = username.trim().toLowerCase();
    const cleanEmail = email.trim().toLowerCase();
    if (cleanName.length < 3) return setError("Please enter your full name.");
    if (!/^[a-z0-9_]{3,20}$/.test(cleanUsername)) return setError("Choose a username of 3 to 20 characters using lowercase letters, numbers or underscores.");
    if (!/^\d{4}$/.test(admissionYear)) return setError("Enter your four-digit year of admission.");
    if (!/^\d{3,4}$/.test(matricSuffix)) return setError("Enter your 3- or 4-digit unique student number.");
    if (!levelId) return setError("Select your current academic level.");
    if (!["male", "female", "prefer_not_to_say"].includes(gender)) return setError("Select a gender option or choose prefer not to say.");
    if (password.length < 8) return setError("Your password must contain at least 8 characters.");
    if (password !== confirmPassword) return setError("The passwords do not match.");
    setSubmitting(true);
    try {
      // Check duplicate identifiers before Auth creates a user. This function
      // returns availability booleans only and never exposes profile records.
      const supabase = createClient();
      const { data: availability, error: availabilityError } = await supabase.rpc(
        "check_student_registration_availability",
        { p_username: cleanUsername, p_matric_number: cleanMatric },
      );

      if (availabilityError) {
        throw new Error("We couldn't verify your username and matriculation number. Please try again.");
      }
      if (availability?.username_available === false) {
        setError("That username is already taken. Please choose another one.");
        return;
      }
      if (availability?.matric_number_available === false) {
        setError("That matriculation number is already registered. Please check it or contact a chapter administrator.");
        return;
      }

      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail, password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback`,
          data: { full_name: cleanName, username: cleanUsername, matric_number: cleanMatric, level_id: Number(levelId), phone: phone.trim() || null, gender },
        },
      });
      if (error) throw error;
      setSuccess(data.session
        ? "Your account has been created. Your student profile is awaiting chapter administrator verification."
        : "Registration received. Check your email and follow the verification link. After verifying your email, a chapter administrator must approve your student record before portal access is activated.");
    } catch (err) {
      const message = err instanceof Error ? err.message : "We couldn't complete registration. Please try again.";
      if (/profiles_username_lower_uidx|username/i.test(message)) setError("That username is already taken. Please choose another one.");
      else if (/matric_number|profiles_matric_number/i.test(message)) setError("That matriculation number is already registered or is not in the accepted format. Please check it.");
      else if (/user already registered|already registered/i.test(message)) setError("An account may already exist for this email address. Please sign in or use another email.");
      else if (/database error saving new user/i.test(message)) {
        setError("We couldn't save your student details. Your username or matriculation number may already be in use. Please review both and try again.");
      } else setError(message || "We couldn't complete registration. Please try again.");
    } finally { setSubmitting(false); }
  }

  if (success) return <main className="auth-shell"><section className="auth-card">
    <Link href="/" className="auth-back">← Back to NIMechE-NSF</Link>
    <div className="auth-mark auth-logo"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>
    <p className="auth-eyebrow">REGISTRATION RECEIVED</p><h1>One more <em>step.</em></h1>
    <p className="auth-intro">{success}</p><p className="auth-foot"><Link href="/login">Continue to sign in</Link></p>
    <p className="auth-secure">Keep an eye on your inbox, including spam or junk folders.</p>
  </section></main>;

  return <main className="auth-shell"><section className="auth-card auth-card-wide">
    <Link href="/" className="auth-back">← Back to NIMechE-NSF</Link>
    <div className="auth-mark auth-logo"><Image src="/images/nimeche-logo.png" alt="NIMechE-NSF emblem" width={76} height={76} priority /></div>
    <p className="auth-eyebrow">STUDENT PORTAL REGISTRATION</p><h1>Join your <em>chapter.</em></h1>
    <p className="auth-intro">Create your student account. A chapter administrator must verify your details before portal access is activated.</p>
    <form onSubmit={handleSubmit} className="auth-form">
      <label htmlFor="full-name">Official full name</label><div className="auth-input"><UserRound size={18}/><input id="full-name" autoComplete="name" required minLength={3} maxLength={120} value={fullName} onChange={e=>{const value=e.target.value;setFullName(value);if(!usernameTouched){const suggested=value.toLowerCase().trim().replace(/[^a-z0-9]+/g,"_").replace(/^_+|_+$/g,"").slice(0,20);setUsername(suggested.length>=3?suggested:"");}}} placeholder="As shown in your university records"/></div>
      <label htmlFor="username">Portal username</label><div className="auth-input"><span className="username-at">@</span><input id="username" autoComplete="username" required minLength={3} maxLength={20} pattern="[a-z0-9_]{3,20}" value={username} onChange={e=>{setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g,""));setUsernameTouched(true);}} placeholder="Choose your username"/></div><p className="username-hint">Your public identity in the student portal. 3–20 characters, letters, numbers or underscores.</p><div className="profile-preview"><div className="profile-preview-avatar">{(fullName.trim()[0] || "S").toUpperCase()}</div><div><span>YOUR PROFILE PREVIEW</span><strong>{fullName.trim() || "Your name"}</strong><small>@{username || "yourusername"}</small></div><b>STUDENT</b></div><label>Matriculation number</label><div className="auth-input matric-composer"><Hash size={18}/><span className="matric-constant">UJ/</span><input aria-label="Year of admission" inputMode="numeric" autoComplete="off" required minLength={4} maxLength={4} pattern="[0-9]{4}" value={admissionYear} onChange={e=>setAdmissionYear(e.target.value.replace(/\\D/g,"").slice(0,4))} placeholder="YYYY"/><span className="matric-constant">/EN/</span><input aria-label="Unique student number" inputMode="numeric" autoComplete="off" required minLength={3} maxLength={4} pattern="[0-9]{3,4}" value={matricSuffix} onChange={e=>setMatricSuffix(e.target.value.replace(/\\D/g,"").slice(0,4))} placeholder="NNN or NNNN"/></div><p className="username-hint">Enter your year of admission and the 3- or 4-digit number assigned to you. The UJ/ and /EN/ parts are filled in automatically.</p>
      <label htmlFor="academic-level">Current academic level</label><div className="auth-input"><GraduationCap size={18}/><select id="academic-level" required value={levelId} onChange={e=>setLevelId(e.target.value)} disabled={loadingLevels || !levels.length}><option value="">{loadingLevels ? "Loading levels..." : "Select your level"}</option>{levels.map(level=><option key={level.id} value={level.id}>{level.name}</option>)}</select></div>
      <label htmlFor="gender">Gender</label><div className="auth-input"><UserRound size={18}/><select id="gender" required value={gender} onChange={e=>setGender(e.target.value)}><option value="">Select an option</option><option value="male">Male</option><option value="female">Female</option><option value="prefer_not_to_say">Prefer not to say</option></select></div><p className="username-hint">This information is used only for aggregated chapter membership statistics.</p>
      <label htmlFor="email">Email address</label><div className="auth-input"><Mail size={18}/><input id="email" type="email" autoComplete="email" required value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></div>
      <label htmlFor="phone">Phone number <span>(optional)</span></label><div className="auth-input"><Phone size={18}/><input id="phone" type="tel" autoComplete="tel" maxLength={30} value={phone} onChange={e=>setPhone(e.target.value)} placeholder="Your contact number"/></div>
      <label htmlFor="password">Password</label><div className="auth-input"><LockKeyhole size={18}/><input id="password" type={showPassword ? "text" : "password"} autoComplete="new-password" required minLength={8} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 8 characters"/><button type="button" aria-label={showPassword ? "Hide password" : "Show password"} onClick={()=>setShowPassword(v=>!v)}>{showPassword ? <EyeOff size={17}/> : <Eye size={17}/>}</button></div>
      <label htmlFor="confirm-password">Confirm password</label><div className="auth-input"><LockKeyhole size={18}/><input id="confirm-password" type="password" autoComplete="new-password" required minLength={8} value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} placeholder="Enter your password again"/></div>
      {error && <p className="auth-error" role="alert">{error}</p>}
      <button className="auth-submit" disabled={submitting || loadingLevels || !levels.length}>{submitting ? "Creating your account..." : "Create student account"} <ArrowRight size={17}/></button>
    </form>
    <p className="auth-foot">Already registered? <Link href="/login">Sign in</Link></p>
    <p className="auth-secure">Email verification and chapter approval are both required.</p>
  </section></main>;
}