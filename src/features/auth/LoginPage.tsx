import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  GoogleAuthProvider,
  RecaptchaVerifier,
  signInWithPhoneNumber,
  ApplicationVerifier,
  ConfirmationResult
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db } from '../../lib/firebase';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { Music, ArrowLeft, CheckCircle2, Shield, Building2, GraduationCap, Users, UserCircle } from 'lucide-react';

import { useActiveOrganisation } from '../../contexts/ActiveOrganisationContext';
import { userPreferencesRepository } from '../../repositories/userPreferencesRepository';

declare global {
  interface Window {
    recaptchaVerifier: ApplicationVerifier;
  }
}

function formatAuthError(error: unknown): string {
  const code = (error as { code?: string })?.code || '';
  switch (code) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your credentials and try again.';
    case 'auth/user-disabled':
      return 'Your account is currently disabled. Please contact platform support.';
    case 'auth/email-already-in-use':
      return 'An account with this email address already exists. Please sign in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/too-many-requests':
      return 'Too many failed sign-in attempts. Access is temporarily paused for security. Please reset your password or try again later.';
    case 'auth/network-request-failed':
      return 'Unable to connect. Please check your internet connection and try again.';
    case 'auth/popup-closed-by-user':
      return 'Google sign-in was cancelled. Please try again.';
    case 'auth/invalid-verification-code':
      return 'The SMS verification code entered is incorrect. Please try again.';
    case 'auth/unauthorized-domain':
      return `This domain (${typeof window !== 'undefined' ? window.location.hostname : 'current'}) is not authorized for authentication in Firebase. Please ensure it is added to Authorized Domains in Firebase Console.`;
    default: {
      const msg = (error as Error)?.message || '';
      return msg.replace(/^Firebase:\s*(Error\s*)?(\(auth\/[^)]+\)\.?\s*)?/i, '') || 'Authentication could not be completed. Please try again.';
    }
  }
}

export const DEMO_ORGANISATION_ID = 'org_demo_artsflow';
const DEMO_MODE_ENABLED = import.meta.env.VITE_ENABLE_DEMO_MODE === 'true';

// Demo role cards for internal demo quick-access
const DEMO_ROLES = [
  {
    key: 'super_admin',
    label: 'Super Admin',
    description: 'Full system access & control',
    icon: Shield,
    gradient: 'from-rose-500 to-pink-600',
    bgLight: 'bg-rose-50',
    email: 'demo@artsflow-academy.example.com',
    password: 'ArtsFlow2026!',
    targetRoute: '/platform',
    targetOrgId: null as string | null,
  },
  {
    key: 'org_admin',
    label: 'Organisation Admin',
    description: 'Manage all academy operations',
    icon: Building2,
    gradient: 'from-violet-500 to-purple-600',
    bgLight: 'bg-violet-50',
    email: 'demo@artsflow-academy.example.com',
    password: 'ArtsFlow2026!',
    targetRoute: '/dashboard',
    targetOrgId: DEMO_ORGANISATION_ID,
  },
  {
    key: 'teacher',
    label: 'Teacher',
    description: 'Classes, exams & attendance',
    icon: GraduationCap,
    gradient: 'from-emerald-500 to-teal-600',
    bgLight: 'bg-emerald-50',
    email: 'demo@artsflow-academy.example.com',
    password: 'ArtsFlow2026!',
    targetRoute: '/dashboard',
    targetOrgId: DEMO_ORGANISATION_ID,
  },
  {
    key: 'student',
    label: 'Student',
    description: 'My portal & academics',
    icon: UserCircle,
    gradient: 'from-blue-500 to-cyan-600',
    bgLight: 'bg-blue-50',
    email: 'demo@artsflow-academy.example.com',
    password: 'ArtsFlow2026!',
    targetRoute: '/learner-portal',
    targetOrgId: DEMO_ORGANISATION_ID,
  },
  {
    key: 'parent',
    label: 'Parent',
    description: 'Track kids & manage fees',
    icon: Users,
    gradient: 'from-amber-500 to-orange-600',
    bgLight: 'bg-amber-50',
    email: 'demo@artsflow-academy.example.com',
    password: 'ArtsFlow2026!',
    targetRoute: '/portal',
    targetOrgId: DEMO_ORGANISATION_ID,
  },
];

interface LoginPageProps {
  initialForgotPassword?: boolean;
}

export function LoginPage({ initialForgotPassword = false }: LoginPageProps = {}) {
  const navigate = useNavigate();
  const { switchOrganisation, activeOrganisationId } = useActiveOrganisation();

  const [isLogin, setIsLogin] = useState(true);
  const [isForgotPassword, setIsForgotPassword] = useState(initialForgotPassword);
  const [resetSent, setResetSent] = useState(false);
  const [showManualLogin, setShowManualLogin] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [activeRoleKey, setActiveRoleKey] = useState<string | null>(null);

  // Phone Auth State
  const [usePhone, setUsePhone] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [confirmationResult, setConfirmationResult] = useState<ConfirmationResult | null>(null);

  const routeUserAfterAuth = async (uid: string) => {
    try {
      const userDoc = await getDoc(doc(db, 'users', uid));
      const userData = userDoc.exists() ? userDoc.data() : null;

      // Platform authority is resolved exclusively from the dedicated platformRole field.
      // The legacy users/{uid}.role field is NOT an authorization input.
      const platformRole = userData?.platformRole ?? null;

      if (platformRole === 'super_admin') {
        navigate('/platform', { replace: true });
        return;
      }

      // Resolve routing from active membership role (not legacy user doc role).
      // The AuthContext will resolve the membership and populate authUser.role,
      // but at this point we use the user doc's membership-derived role as a hint.
      // For guardian/learner routing, check membership role via the user's
      // active membership which AuthContext will resolve shortly after login.
      const { organisationMembershipRepository } = await import('../../repositories/organisationMembershipRepository');
      const memberships = await organisationMembershipRepository.getActiveMemberships(uid);
      const activeMembership = memberships.find(m => m.membershipStatus === 'active');

      if (activeMembership?.role === 'guardian') {
        navigate('/portal', { replace: true });
        return;
      }
      if (activeMembership?.role === 'learner') {
        navigate('/learner-portal', { replace: true });
        return;
      }
      navigate('/dashboard', { replace: true });
    } catch {
      navigate('/dashboard', { replace: true });
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (isLogin) {
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        await routeUserAfterAuth(cred.user.uid);
      } else {
        const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
        await routeUserAfterAuth(cred.user.uid);
      }
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
      setActiveRoleKey(null);
    }
  };

  const handleDemoRoleLogin = async (role: typeof DEMO_ROLES[0]) => {
    setError('');
    setLoading(true);
    setActiveRoleKey(role.key);

    try {
      let currentUid = auth.currentUser?.uid;
      if (!auth.currentUser || auth.currentUser.email?.toLowerCase() !== role.email.toLowerCase()) {
        const cred = await signInWithEmailAndPassword(auth, role.email, role.password);
        currentUid = cred.user.uid;
      }

      if (currentUid && role.targetOrgId) {
        await userPreferencesRepository.setLastActiveOrganisation(currentUid, role.targetOrgId).catch(() => {});
        try {
          if (activeOrganisationId !== role.targetOrgId) {
            await switchOrganisation(role.targetOrgId);
          }
        } catch (orgErr) {
          console.warn('Could not switch to target demo organisation:', orgErr);
        }
      }

      navigate(role.targetRoute, { replace: true });
    } catch (err: unknown) {
      setError(formatAuthError(err));
      setActiveRoleKey(null);
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) {
      setError('Please enter your email address.');
      return;
    }

    setError('');
    setLoading(true);

    try {
      await sendPasswordResetEmail(auth, email.trim());
      setResetSent(true);
    } catch (err: unknown) {
      const code = (err as { code?: string })?.code;
      if (code === 'auth/invalid-email') {
        setError('Please enter a valid email address.');
      } else if (code === 'auth/too-many-requests') {
        setError('Too many requests. Please wait a moment before trying again.');
      } else {
        // Safe generic confirmation prevents account enumeration while reassuring the user
        setResetSent(true);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setLoading(true);
    const provider = new GoogleAuthProvider();
    try {
      const cred = await signInWithPopup(auth, provider);
      await routeUserAfterAuth(cred.user.uid);
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const setupRecaptcha = () => {
    if (!window.recaptchaVerifier) {
      window.recaptchaVerifier = new RecaptchaVerifier(auth, 'recaptcha-container', {
        size: 'invisible'
      });
    }
  };

  const handleSendCode = async () => {
    setError('');
    setLoading(true);
    try {
      setupRecaptcha();
      const appVerifier = window.recaptchaVerifier;
      const confirmation = await signInWithPhoneNumber(auth, phoneNumber, appVerifier);
      setConfirmationResult(confirmation);
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyCode = async () => {
    if (!confirmationResult) return;
    setError('');
    setLoading(true);
    try {
      const cred = await confirmationResult.confirm(verificationCode);
      await routeUserAfterAuth(cred.user.uid);
    } catch (err: unknown) {
      setError(formatAuthError(err));
    } finally {
      setLoading(false);
    }
  };

  // ── Manual Login / Forgot Password / Phone Auth ──
  if (showManualLogin || isForgotPassword) {
    return (
      <div className="min-h-screen bg-white flex flex-col md:flex-row">
        {/* Left Side - Auth Form */}
        <div className="w-full md:w-1/2 flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 xl:px-16 overflow-y-auto">
          <div className="mx-auto w-full max-w-md">
            <div className="flex items-center gap-2 mb-10">
              <div className="h-10 w-10 rounded-lg bg-landing-accent-blue flex items-center justify-center shadow-md">
                <Music className="h-6 w-6 text-white" />
              </div>
              <span className="text-xl font-bold text-slate-900 tracking-tight">ArtsFlow<span className="text-landing-accent-blue">OS</span></span>
            </div>

            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 mb-2">
              {isForgotPassword ? 'Reset Your Password' : (isLogin ? 'Sign In' : 'Create an account')}
            </h2>
            <p className="text-sm text-slate-500 mb-8">
              {isForgotPassword
                ? 'Enter your registered email address to receive a secure password reset link.'
                : 'Welcome back! Please enter your details.'}
            </p>

            {error && (
              <div className="mb-6 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm leading-snug">
                {error}
              </div>
            )}

            {/* FORGOT PASSWORD VIEW */}
            {isForgotPassword ? (
              <div>
                {resetSent ? (
                  <div className="text-center py-4 space-y-4">
                    <div className="w-12 h-12 rounded-full bg-emerald-100 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto">
                      <CheckCircle2 className="w-6 h-6" />
                    </div>
                    <div>
                      <h3 className="text-base font-semibold text-slate-900">Password Reset Email Sent</h3>
                      <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                        If an account is associated with <span className="font-semibold text-slate-800">{email}</span>, you will receive an email shortly with instructions to set your new password.
                      </p>
                    </div>
                    <div className="pt-2">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full h-11 rounded-lg font-medium"
                        onClick={() => {
                          setIsForgotPassword(false);
                          setResetSent(false);
                          setError('');
                        }}
                      >
                        Return to Sign In
                      </Button>
                    </div>
                  </div>
                ) : (
                  <form className="space-y-5" onSubmit={handleForgotPassword}>
                    <Input
                      label="Registered email address"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="Enter your email"
                      required
                      autoFocus
                    />
                    <Button type="submit" className="w-full h-11 bg-landing-accent-blue hover:bg-blue-700 text-white rounded-lg font-medium mt-6" disabled={loading}>
                      {loading ? 'Sending link...' : 'Send Password Reset Link'}
                    </Button>
                    <button
                      type="button"
                      onClick={() => {
                        setIsForgotPassword(false);
                        setError('');
                      }}
                      className="w-full flex items-center justify-center gap-1.5 text-xs text-slate-600 hover:text-slate-900 font-medium pt-4 transition-colors"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      <span>Back to sign in</span>
                    </button>
                  </form>
                )}
              </div>
            ) : !usePhone ? (
              /* STANDARD EMAIL / PASSWORD LOGIN */
              <>
                <form className="space-y-5" onSubmit={handleEmailAuth}>
                  <Input
                    label="Email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    required
                  />
                  <div>
                    <Input
                      label="Password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      required
                    />
                    {isLogin && (
                      <div className="mt-2 flex justify-between items-center">
                        <label className="flex items-center gap-2 cursor-pointer">
                          <input type="checkbox" className="rounded border-slate-300 text-landing-accent-blue focus:ring-landing-accent-blue w-4 h-4" />
                          <span className="text-xs text-slate-600 font-medium">Remember for 30 Days</span>
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setIsForgotPassword(true);
                            setError('');
                          }}
                          className="text-xs font-semibold text-landing-accent-blue hover:text-blue-700 transition-colors"
                        >
                          Forgot password
                        </button>
                      </div>
                    )}
                  </div>

                  <Button type="submit" className="w-full h-11 bg-landing-accent-blue hover:bg-blue-700 text-white rounded-lg font-medium mt-2" disabled={loading}>
                    {loading ? 'Processing...' : (isLogin ? 'Sign in' : 'Sign up')}
                  </Button>
                </form>

                <div className="mt-8">
                  <div className="relative">
                    <div className="absolute inset-0 flex items-center">
                      <div className="w-full border-t border-slate-200" />
                    </div>
                    <div className="relative flex justify-center text-xs">
                      <span className="bg-white px-4 text-slate-400 font-medium tracking-wide">OR</span>
                    </div>
                  </div>

                  <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Button variant="outline" onClick={handleGoogleSignIn} disabled={loading} className="w-full h-11 rounded-lg text-sm font-medium border-slate-300 text-slate-700 hover:bg-slate-50">
                      <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                        <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                        <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                        <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                        <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                      </svg>
                      Sign in with Google
                    </Button>
                    <Button variant="outline" onClick={() => setUsePhone(true)} disabled={loading} className="w-full h-11 rounded-lg text-sm font-medium border-slate-300 text-slate-700 hover:bg-slate-50">
                      <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24" fill="currentColor">
                        <path d="M17 2H7C5.9 2 5 2.9 5 4v16c0 1.1.9 2 2 2h10c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm0 18H7V4h10v16zm-5-2c-.55 0-1-.45-1-1s.45-1 1-1 1 .45 1 1-.45 1-1 1zm3-12H9v8h6V6z"/>
                      </svg>
                      Sign in with Phone
                    </Button>
                  </div>
                </div>

                <div className="mt-8 text-center text-sm text-slate-600">
                  {isLogin ? (
                    <>
                      <span>Don't have an account? </span>
                      <Link
                        to="/start-trial"
                        className="font-semibold text-slate-900 hover:text-landing-accent-blue transition-colors ml-1"
                      >
                        Sign up
                      </Link>
                    </>
                  ) : (
                    <>
                      <span>Already have an account? </span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsLogin(true);
                          setError('');
                        }}
                        className="font-semibold text-slate-900 hover:text-landing-accent-blue transition-colors ml-1"
                      >
                        Sign in
                      </button>
                    </>
                  )}
                </div>

                <div className="mt-6 text-center">
                  <button
                    type="button"
                    onClick={() => { setShowManualLogin(false); setError(''); }}
                    className="text-xs font-medium text-slate-500 hover:text-slate-700 transition-colors inline-flex items-center gap-1"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    Back to demo accounts
                  </button>
                </div>
              </>
            ) : (
              /* PHONE AUTH VIEW */
              <div className="space-y-5">
                {!confirmationResult ? (
                  <>
                    <Input
                      label="Phone Number (e.g. +27825550100)"
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="+27825550100"
                      required
                    />
                    <Button onClick={handleSendCode} className="w-full h-11 bg-landing-accent-blue hover:bg-blue-700 text-white rounded-lg font-medium" disabled={loading || !phoneNumber}>
                      {loading ? 'Sending code...' : 'Send Verification Code'}
                    </Button>
                  </>
                ) : (
                  <>
                    <Input
                      label="Verification Code"
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value)}
                      placeholder="6-digit code"
                      required
                    />
                    <Button onClick={handleVerifyCode} className="w-full h-11 bg-landing-accent-blue hover:bg-blue-700 text-white rounded-lg font-medium" disabled={loading || !verificationCode}>
                      {loading ? 'Verifying...' : 'Verify Code'}
                    </Button>
                  </>
                )}

                <div id="recaptcha-container"></div>

                <div className="mt-4 text-center">
                  <button
                    type="button"
                    onClick={() => {
                      setUsePhone(false);
                      setConfirmationResult(null);
                      setError('');
                    }}
                    className="text-xs font-medium text-slate-600 hover:text-slate-900 transition-colors inline-flex items-center gap-1 mt-4"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Back to Email/Password</span>
                  </button>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* Right Side - Presentation Area */}
        <div className="hidden md:flex md:w-1/2 bg-landing-accent-blue p-12 lg:p-20 flex-col items-center justify-center relative overflow-hidden">
          {/* Abstract background shapes */}
          <div className="absolute top-0 left-0 w-full h-full overflow-hidden opacity-10 pointer-events-none">
            <div className="absolute -top-1/4 -right-1/4 w-[800px] h-[800px] rounded-full border-[60px] border-white"></div>
            <div className="absolute -bottom-1/4 -left-1/4 w-[600px] h-[600px] rounded-full border-[40px] border-white"></div>
          </div>

          <div className="z-10 text-center text-white mb-16 max-w-lg">
            <h1 className="text-4xl lg:text-5xl font-display font-bold leading-tight mb-6">
              Welcome back!<br/>Please sign in to your ArtsFlow account
            </h1>
            <p className="text-blue-100 text-lg leading-relaxed">
              Manage your academy's attendance, finances, and communications from one powerful operational dashboard.
            </p>
          </div>

          {/* Floating Mockup Graphics */}
          <div className="relative w-full max-w-lg">
            <div className="bg-white rounded-2xl shadow-2xl p-6 relative z-10 w-full">
              <div className="flex justify-between items-center mb-6">
                <span className="font-bold text-slate-800">Operational Report</span>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <span className="flex items-center gap-1 text-slate-500"><div className="w-2 h-2 rounded-full bg-landing-accent-blue"></div> Enrolments</span>
                  <span className="flex items-center gap-1 text-slate-500"><div className="w-2 h-2 rounded-full bg-slate-200"></div> Churn</span>
                </div>
              </div>
              
              {/* Bar chart mockup */}
              <div className="flex items-end justify-between h-40 gap-2 mb-2">
                {[40, 65, 45, 80, 50, 95, 60, 85, 30, 45].map((height, i) => (
                  <div key={i} className="w-full bg-slate-100 rounded-t-md relative flex flex-col justify-end group">
                    <div className="w-full bg-landing-accent-blue rounded-t-md transition-all duration-300" style={{ height: `${height}%` }}></div>
                    {i === 5 && (
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white text-[10px] py-1 px-2 rounded whitespace-nowrap z-20">
                        R89,897
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex justify-between text-[10px] text-slate-400 font-medium px-1">
                <span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span className="text-slate-800 font-bold">Jun</span><span>Jul</span><span>Aug</span><span>Sep</span><span>Oct</span>
              </div>
            </div>

            {/* Floating Donut Chart Mockup */}
            <div className="absolute -right-8 -bottom-10 bg-white rounded-2xl shadow-xl p-5 z-20 w-48 animate-bounce-subtle">
              <h4 className="text-xs font-bold text-slate-800 mb-4">Programme Split</h4>
              <div className="relative w-24 h-24 mx-auto mb-4">
                <div className="absolute inset-0 rounded-full border-8 border-slate-100"></div>
                <div className="absolute inset-0 rounded-full border-8 border-landing-accent-blue" style={{ clipPath: 'polygon(50% 50%, 50% 0, 100% 0, 100% 100%, 0 100%, 0 50%)' }}></div>
                <div className="absolute inset-0 rounded-full border-8 border-landing-accent-teal" style={{ clipPath: 'polygon(50% 50%, 0 50%, 0 0, 50% 0)' }}></div>

                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-[10px] text-slate-500 font-medium">Total Active</span>
                  <span className="text-sm font-bold text-slate-800">245</span>
                </div>
              </div>
              <div className="flex justify-center gap-3 text-[9px] font-medium text-slate-500">
                <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-landing-accent-blue"></div> Music</span>
                <span className="flex items-center gap-1"><div className="w-1.5 h-1.5 rounded-full bg-landing-accent-teal"></div> Dance</span>
              </div>
            </div>
          </div>

          {/* Pagination Dots */}
          <div className="absolute bottom-8 left-1/2 -translate-x-1/2 flex gap-2">
            <div className="w-6 h-1.5 rounded-full bg-white"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-white/40"></div>
            <div className="w-1.5 h-1.5 rounded-full bg-white/40"></div>
          </div>
        </div>
      </div>
    );
  }

  // ── Primary View: Demo Role Selector (inspired by the reference image) ──
  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col items-center justify-center px-4 py-12"
      style={{
        background: 'linear-gradient(135deg, #f8f7ff 0%, #f0eeff 25%, #e8e5ff 50%, #f0f4ff 75%, #f5f3ff 100%)',
      }}
    >
      {/* Subtle decorative background blobs */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none overflow-hidden">
        <div className="absolute -top-32 -right-32 w-96 h-96 rounded-full bg-violet-200/30 blur-3xl"></div>
        <div className="absolute -bottom-32 -left-32 w-96 h-96 rounded-full bg-blue-200/30 blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] rounded-full bg-indigo-100/20 blur-3xl"></div>
      </div>

      <div className="relative z-10 flex flex-col items-center w-full max-w-3xl">
        {/* Logo */}
        <div className="mb-8">
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-violet-500 to-purple-600 flex items-center justify-center shadow-lg shadow-violet-200/50">
            <Music className="h-9 w-9 text-white" />
          </div>
        </div>

        {/* Welcome Heading */}
        <h1 className="text-3xl sm:text-4xl md:text-5xl font-display font-bold text-center mb-3 text-slate-800 leading-tight tracking-tight">
          Welcome to <span className="text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-purple-600">ArtsFlow OS</span>
        </h1>
        <p className="text-sm sm:text-base text-slate-500 text-center mb-10 max-w-lg leading-relaxed">
          Arts Education Management Platform{DEMO_MODE_ENABLED ? ' · Select a demo account to explore' : ''}
        </p>

        {error && (
          <div className="mb-6 w-full max-w-lg bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm leading-snug text-center">
            {error}
          </div>
        )}

        {/* Role Cards Grid — only shown in demo mode */}
        {DEMO_MODE_ENABLED && (
          <>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 w-full mb-8">
              {DEMO_ROLES.map((role) => {
                const Icon = role.icon;
                const isActive = activeRoleKey === role.key;
                return (
                  <button
                    key={role.key}
                    onClick={() => handleDemoRoleLogin(role)}
                    disabled={loading}
                    className={`
                      group relative bg-white rounded-2xl border border-slate-200/80 p-5 text-left
                      transition-all duration-200 ease-out
                      hover:shadow-lg hover:shadow-violet-100/50 hover:border-violet-300/60 hover:-translate-y-0.5
                      focus:outline-none focus:ring-2 focus:ring-violet-400 focus:ring-offset-2
                      disabled:opacity-60 disabled:cursor-not-allowed disabled:hover:translate-y-0 disabled:hover:shadow-none
                      ${isActive ? 'ring-2 ring-violet-400 shadow-lg shadow-violet-100/50 border-violet-300' : ''}
                    `}
                  >
                    <div className="flex items-start gap-3.5">
                      <div className={`
                        w-11 h-11 rounded-xl bg-gradient-to-br ${role.gradient}
                        flex items-center justify-center shrink-0 shadow-sm
                        group-hover:scale-105 transition-transform duration-200
                      `}>
                        <Icon className="w-5.5 h-5.5 text-white" strokeWidth={2} />
                      </div>
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-800 group-hover:text-violet-700 transition-colors">
                          {role.label}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-snug">
                          {role.description}
                        </p>
                      </div>
                    </div>

                    {/* Loading indicator */}
                    {isActive && loading && (
                      <div className="absolute inset-0 bg-white/80 rounded-2xl flex items-center justify-center backdrop-blur-[1px]">
                        <div className="flex items-center gap-2 text-sm font-medium text-violet-600">
                          <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
                            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                          </svg>
                          Signing in…
                        </div>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Separator */}
            <div className="flex flex-col items-center gap-3">
              <div className="relative flex items-center w-full max-w-xs">
                <div className="flex-1 border-t border-slate-200/80"></div>
                <span className="px-3 text-xs text-slate-400 font-medium">or</span>
                <div className="flex-1 border-t border-slate-200/80"></div>
              </div>
              <button
                type="button"
                onClick={() => { setShowManualLogin(true); setError(''); }}
                className="text-sm font-semibold text-slate-600 hover:text-violet-600 transition-colors"
              >
                Sign in with your own account →
              </button>
            </div>
          </>
        )}

        {/* Direct sign-in when demo mode is disabled */}
        {!DEMO_MODE_ENABLED && (
          <div className="flex flex-col items-center gap-4">
            <button
              type="button"
              onClick={() => { setShowManualLogin(true); setError(''); }}
              className="px-8 py-3 rounded-xl bg-gradient-to-r from-violet-600 to-purple-600 text-white font-semibold text-sm shadow-lg shadow-violet-200/50 hover:shadow-xl hover:-translate-y-0.5 transition-all duration-200"
            >
              Sign in to your account
            </button>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="relative z-10 mt-12 text-center">
        <p className="text-xs text-slate-400">
          © {new Date().getFullYear()} ArtsFlow OS · Arts Education Management System
        </p>
        <p className="text-[10px] text-slate-400/70 mt-1">
          Internal Demo Environment · v1.0.0-rc.1
        </p>
      </div>
    </div>
  );
}
