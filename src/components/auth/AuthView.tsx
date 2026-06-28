import React, { useState } from 'react';
import { useAppStore } from '../../store/taskStore';
import { Compass, UserPlus, LogIn, AlertCircle, Eye, EyeOff, Check, X, ArrowLeft, KeyRound, Sparkles } from 'lucide-react';
import PrioLogo from '../common/PrioLogo';

// Rigorous Email Validation (same rules as server side)
function validateEmail(email: string): { isValid: boolean; error?: string } {
  const trimmed = email.trim().toLowerCase();
  
  if (!trimmed) {
    return { isValid: false, error: "Email address is required." };
  }

  // 1. Basic format regex check
  const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,10}$/;
  if (!emailRegex.test(trimmed)) {
    return { isValid: false, error: "Please enter a valid, original email address structure (e.g. name@domain.com)." };
  }

  const [localPart, domain] = trimmed.split("@");

  // 2. Local part requirements (length, random keyboard mashing check)
  if (localPart.length < 3) {
    return { isValid: false, error: "Email username (before @) must be at least 3 characters long." };
  }

  // Simple gibberish patterns detection
  if (/^[a-z]{5,}$/i.test(localPart)) {
    const gibberishPatterns = ["asdfg", "qwerty", "zxcvb", "ghjkl"];
    if (gibberishPatterns.some(pattern => localPart.includes(pattern))) {
      return { isValid: false, error: "Please use a legitimate, original email address instead of temporary keyboard patterns." };
    }
  }

  if (/(.)\1\1\1/.test(localPart)) {
    return { isValid: false, error: "Email address cannot contain repeating characters (e.g., 'aaaa')." };
  }

  // 3. Reject known temporary / disposable email providers
  const disposableDomains = [
    "mailinator.com", "yopmail.com", "10minutemail.com", "tempmail.com", 
    "temp-mail.org", "guerrillamail.com", "dispostable.com", "sharklasers.com", 
    "getairmail.com", "burnermail.io", "trashmail.com", "fakeinbox.com", 
    "generator.email", "maildrop.cc", "mailnesia.com", "mailinator2.com",
    "boun.cr", "incognitomail.com", "tempr.email"
  ];
  if (disposableDomains.includes(domain)) {
    return { isValid: false, error: "Temporary or disposable email domains are not allowed." };
  }

  // 4. Validate domain structure
  const domainParts = domain.split(".");
  if (domainParts.length < 2) {
    return { isValid: false, error: "Email domain must be fully qualified (e.g., domain.com)." };
  }
  
  const tld = domainParts[domainParts.length - 1];
  if (tld.length < 2 || tld.length > 6) {
    return { isValid: false, error: "The domain TLD (e.g., .com, .org) is invalid." };
  }

  if (/^\d+$/.test(tld) || domainParts.some(part => part.length === 0)) {
    return { isValid: false, error: "Email domain structure is invalid." };
  }

  return { isValid: true };
}

export default function AuthView() {
  const { login, signUp, forgotPassword, resetPassword, isLoading, error } = useAppStore();
  const [activeTab, setActiveTab] = useState<'signin' | 'signup' | 'forgot' | 'reset'>('signin');
  
  // Sign In inputs
  const [signInEmail, setSignInEmail] = useState('');
  const [signInPassword, setSignInPassword] = useState('');
  const [showSignInPassword, setShowSignInPassword] = useState(false);
  
  // Sign Up inputs
  const [signUpName, setSignUpName] = useState('');
  const [signUpEmail, setSignUpEmail] = useState('');
  const [signUpPassword, setSignUpPassword] = useState('');
  const [showSignUpPassword, setShowSignUpPassword] = useState(false);

  // Forgot Password inputs
  const [forgotEmail, setForgotEmail] = useState('');
  const [sandboxCode, setSandboxCode] = useState<string | null>(null);

  // Reset Password inputs
  const [resetEmail, setResetEmail] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetNewPassword, setResetNewPassword] = useState('');
  const [showResetPassword, setShowResetPassword] = useState(false);
  
  const [localError, setLocalError] = useState<string | null>(null);
  const [localSuccess, setLocalSuccess] = useState<string | null>(null);

  // Live password validation checks (Sign Up)
  const isLengthValid = signUpPassword.length >= 6;
  const hasLetter = /[a-zA-Z]/.test(signUpPassword);
  const hasNumber = /[0-9]/.test(signUpPassword);

  // Live password validation checks (Reset Password)
  const isResetLengthValid = resetNewPassword.length >= 6;
  const hasResetLetter = /[a-zA-Z]/.test(resetNewPassword);
  const hasResetNumber = /[0-9]/.test(resetNewPassword);

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const emailVal = signInEmail.trim();
    if (!emailVal) {
      setLocalError('Please enter your email address.');
      return;
    }

    const emailCheck = validateEmail(emailVal);
    if (!emailCheck.isValid) {
      setLocalError(emailCheck.error || 'Please enter a valid, original email address.');
      return;
    }

    if (!signInPassword) {
      setLocalError('Please enter your password.');
      return;
    }

    try {
      await login(emailVal, signInPassword);
    } catch (err: any) {
      setLocalError(err.message || 'Login failed. Please verify your email and password.');
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    if (!signUpName.trim()) {
      setLocalError('Please enter your full name.');
      return;
    }

    const emailVal = signUpEmail.trim();
    if (!emailVal) {
      setLocalError('Please enter your email address.');
      return;
    }

    const emailCheck = validateEmail(emailVal);
    if (!emailCheck.isValid) {
      setLocalError(emailCheck.error || 'Please enter a valid, original email address.');
      return;
    }

    if (!signUpPassword) {
      setLocalError('Please create a password.');
      return;
    }

    if (!isLengthValid || !hasLetter || !hasNumber) {
      setLocalError('Password must meet all security requirements.');
      return;
    }

    try {
      await signUp(signUpName.trim(), emailVal, signUpPassword);
    } catch (err: any) {
      setLocalError(err.message || 'Registration failed.');
    }
  };

  const handleForgotPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const emailVal = forgotEmail.trim();
    if (!emailVal) {
      setLocalError('Please enter your email address.');
      return;
    }

    const emailCheck = validateEmail(emailVal);
    if (!emailCheck.isValid) {
      setLocalError(emailCheck.error || 'Please enter a valid, original email address.');
      return;
    }

    try {
      const data = await forgotPassword(emailVal);
      setSandboxCode(data.code || null);
      setResetEmail(emailVal);
      setLocalSuccess(data.message || 'Verification code generated successfully.');
      setActiveTab('reset');
    } catch (err: any) {
      setLocalError(err.message || 'Failed to trigger password recovery.');
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setLocalSuccess(null);

    const emailVal = resetEmail.trim();
    if (!emailVal) {
      setLocalError('Email address is required.');
      return;
    }

    if (!resetCode.trim()) {
      setLocalError('Please enter the 6-digit verification code.');
      return;
    }

    if (!resetNewPassword) {
      setLocalError('Please enter a new password.');
      return;
    }

    if (!isResetLengthValid || !hasResetLetter || !hasResetNumber) {
      setLocalError('New password does not satisfy requirements.');
      return;
    }

    try {
      const data = await resetPassword(emailVal, resetCode.trim(), resetNewPassword);
      setLocalSuccess(data.message || 'Password successfully updated.');
      setSignInEmail(emailVal);
      setActiveTab('signin');
      setResetCode('');
      setResetNewPassword('');
      setSandboxCode(null);
    } catch (err: any) {
      setLocalError(err.message || 'Resetting password failed.');
    }
  };

  const displayError = localError || error;

  return (
    <div className="min-h-screen bg-[#0A0A0F] font-sans text-white flex flex-col items-center justify-center p-6 relative overflow-hidden">
      {/* Background Decorative Ambient Gradients */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[#7C3AED]/10 rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-1/4 left-1/3 w-80 h-80 bg-[#06B6D4]/5 rounded-full blur-[100px] pointer-events-none"></div>

      <div className="w-full max-w-md relative z-10 space-y-8 animate-fade-in">
        {/* Brand Header */}
        <div className="flex flex-col items-center text-center space-y-4">
          <PrioLogo size="xl" withSubtitle={true} animate={true} />
          <p className="text-xs text-[#94A3B8] max-w-xs leading-relaxed mt-2">
            Organize, prioritize, and master your life schedule with dynamic, AI-powered insights.
          </p>
        </div>

        {/* Card */}
        <div className="bg-[#111118] border border-[rgba(255,255,255,0.08)] rounded-2xl shadow-2xl p-6 relative">
          
          {/* Tabs for Sign In & Sign Up (Only show when not in Forgot or Reset screen) */}
          {(activeTab === 'signin' || activeTab === 'signup') && (
            <div className="flex bg-[#0A0A0F] p-1 rounded-xl border border-[rgba(255,255,255,0.05)] mb-6">
              <button
                onClick={() => {
                  setActiveTab('signin');
                  setLocalError(null);
                  setLocalSuccess(null);
                }}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer flex items-center justify-center space-x-2 ${
                  activeTab === 'signin'
                    ? 'bg-[#7C3AED] text-white shadow-md'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>Sign In</span>
              </button>
              <button
                onClick={() => {
                  setActiveTab('signup');
                  setLocalError(null);
                  setLocalSuccess(null);
                }}
                className={`flex-1 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all cursor-pointer flex items-center justify-center space-x-2 ${
                  activeTab === 'signup'
                    ? 'bg-[#7C3AED] text-white shadow-md'
                    : 'text-[#94A3B8] hover:text-white'
                }`}
              >
                <UserPlus className="w-3.5 h-3.5" />
                <span>Sign Up</span>
              </button>
            </div>
          )}

          {/* Form Error Alert */}
          {displayError && (
            <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl flex items-start space-x-2.5 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{displayError}</span>
            </div>
          )}

          {/* Form Success Alert */}
          {localSuccess && (
            <div className="mb-4 p-3 bg-[#10B981]/10 border border-[#10B981]/20 rounded-xl flex items-start space-x-2.5 text-xs text-[#10B981]">
              <Check className="w-4 h-4 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-semibold">Success</p>
                <p className="text-[#94A3B8]">{localSuccess}</p>
              </div>
            </div>
          )}

          {/* Render Views based on activeTab */}
          {activeTab === 'signin' && (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#94A3B8]">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. yourname@domain.com"
                  value={signInEmail}
                  onChange={(e) => setSignInEmail(e.target.value)}
                  className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-medium text-[#94A3B8]">Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setForgotEmail(signInEmail);
                      setActiveTab('forgot');
                      setLocalError(null);
                      setLocalSuccess(null);
                    }}
                    className="text-xs font-semibold text-[#06B6D4] hover:text-[#7C3AED] transition-colors cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showSignInPassword ? "text" : "password"}
                    required
                    placeholder="Enter account password"
                    value={signInPassword}
                    onChange={(e) => setSignInPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] pl-3 pr-10 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignInPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94A3B8] transition-colors focus:outline-none cursor-pointer"
                  >
                    {showSignInPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:opacity-95 text-white text-xs font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <LogIn className="w-4 h-4" />
                    <span>Enter PRIO Console</span>
                  </>
                )}
              </button>
            </form>
          )}

          {activeTab === 'signup' && (
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#94A3B8]">Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Jane Doe"
                  value={signUpName}
                  onChange={(e) => setSignUpName(e.target.value)}
                  className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#94A3B8]">Email Address</label>
                <input
                  type="email"
                  required
                  placeholder="e.g. jane.doe@example.com"
                  value={signUpEmail}
                  onChange={(e) => setSignUpEmail(e.target.value)}
                  className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-[#94A3B8]">Create Password</label>
                <div className="relative">
                  <input
                    type={showSignUpPassword ? "text" : "password"}
                    required
                    placeholder="Choose a strong password"
                    value={signUpPassword}
                    onChange={(e) => setSignUpPassword(e.target.value)}
                    className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] pl-3 pr-10 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                  />
                  <button
                    type="button"
                    onClick={() => setShowSignUpPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94A3B8] transition-colors focus:outline-none cursor-pointer"
                  >
                    {showSignUpPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>

                {/* Secure Password Requirements List */}
                <div className="mt-2.5 p-2.5 bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)] rounded-xl space-y-1.5 text-[11px]">
                  <p className="text-[#94A3B8] font-semibold text-[10px] uppercase tracking-wider mb-1">Password Requirements</p>
                  <div className="flex items-center space-x-1.5">
                    {isLengthValid ? (
                      <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    )}
                    <span className={isLengthValid ? "text-gray-300" : "text-[#475569]"}>At least 6 characters long</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    {hasLetter ? (
                      <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    )}
                    <span className={hasLetter ? "text-gray-300" : "text-[#475569]"}>Contains at least one letter (a-z)</span>
                  </div>
                  <div className="flex items-center space-x-1.5">
                    {hasNumber ? (
                      <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    )}
                    <span className={hasNumber ? "text-gray-300" : "text-[#475569]"}>Contains at least one number (0-9)</span>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isLoading}
                className="w-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:opacity-95 text-white text-xs font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
              >
                {isLoading ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                ) : (
                  <>
                    <UserPlus className="w-4 h-4" />
                    <span>Create Free Account</span>
                  </>
                )}
              </button>
            </form>
          )}

          {activeTab === 'forgot' && (
            <div className="space-y-4">
              <div className="flex items-center space-x-2 text-[#06B6D4]">
                <KeyRound className="w-4 h-4" />
                <h3 className="text-sm font-semibold uppercase tracking-wider font-mono">Password Recovery</h3>
              </div>
              <p className="text-xs text-[#94A3B8] leading-relaxed">
                Enter your registered email address below. We'll verify your credentials and issue a secure 6-digit code to update your password.
              </p>

              <form onSubmit={handleForgotPasswordSubmit} className="space-y-4 pt-2">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#94A3B8]">Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. yourname@domain.com"
                    value={forgotEmail}
                    onChange={(e) => setForgotEmail(e.target.value)}
                    className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-[#7C3AED] to-[#6366F1] hover:opacity-95 text-white text-xs font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Request Verification Code</span>
                    </>
                  )}
                </button>
              </form>

              <button
                onClick={() => {
                  setActiveTab('signin');
                  setLocalError(null);
                  setLocalSuccess(null);
                }}
                className="w-full flex items-center justify-center space-x-2 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer py-2 border border-transparent hover:border-[rgba(255,255,255,0.08)] rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>
            </div>
          )}

          {activeTab === 'reset' && (
            <div className="space-y-4 animate-fade-in">
              <div className="flex items-center space-x-2 text-[#10B981]">
                <Check className="w-4 h-4" />
                <h3 className="text-sm font-semibold uppercase tracking-wider font-mono">Reset Password</h3>
              </div>

              {sandboxCode && (
                <div className="p-3 bg-gradient-to-tr from-[#7C3AED]/15 to-[#06B6D4]/15 border border-[#7C3AED]/30 rounded-xl space-y-2">
                  <div className="flex items-center space-x-1 text-[#06B6D4]">
                    <Sparkles className="w-3.5 h-3.5 animate-pulse" />
                    <span className="font-mono text-[10px] uppercase tracking-wider font-bold">Sandbox Testing Console</span>
                  </div>
                  <p className="text-[11px] text-gray-300 leading-relaxed">
                    Since there's no live mail SMTP server, we have retrieved your secure verification code:
                  </p>
                  <div className="flex items-center justify-between bg-[#0A0A0F] border border-[rgba(255,255,255,0.06)] px-3 py-2 rounded-lg mt-1">
                    <span className="font-mono font-extrabold text-white text-sm tracking-widest">{sandboxCode}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setResetCode(sandboxCode);
                        setLocalSuccess("Code auto-filled from Sandbox Console.");
                      }}
                      className="text-[10px] font-mono font-bold text-[#06B6D4] hover:text-[#7C3AED] transition-all"
                    >
                      Auto-Fill Code
                    </button>
                  </div>
                </div>
              )}

              <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#94A3B8]">Email Address</label>
                  <input
                    type="email"
                    required
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    className="w-full rounded-xl bg-[#0A0A0F]/50 border border-[rgba(255,255,255,0.04)] px-3 py-3 text-sm text-gray-400 focus:outline-none cursor-not-allowed font-sans"
                    disabled
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#94A3B8]">Verification Code</label>
                  <input
                    type="text"
                    required
                    maxLength={6}
                    placeholder="Enter 6-digit code"
                    value={resetCode}
                    onChange={(e) => setResetCode(e.target.value)}
                    className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] px-3 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-mono tracking-widest text-center"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-[#94A3B8]">New Password</label>
                  <div className="relative">
                    <input
                      type={showResetPassword ? "text" : "password"}
                      required
                      placeholder="Choose a strong new password"
                      value={resetNewPassword}
                      onChange={(e) => setResetNewPassword(e.target.value)}
                      className="w-full rounded-xl bg-[#0A0A0F] border border-[rgba(255,255,255,0.08)] pl-3 pr-10 py-3 text-sm text-white placeholder-[#475569] focus:outline-none focus:border-[#7C3AED]/60 focus:ring-1 focus:ring-[#7C3AED]/40 transition-all font-sans"
                    />
                    <button
                      type="button"
                      onClick={() => setShowResetPassword((prev) => !prev)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-[#475569] hover:text-[#94A3B8] transition-colors focus:outline-none cursor-pointer"
                    >
                      {showResetPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Secure Password Requirements List */}
                  <div className="mt-2.5 p-2.5 bg-[#0A0A0F] border border-[rgba(255,255,255,0.04)] rounded-xl space-y-1.5 text-[11px]">
                    <p className="text-[#94A3B8] font-semibold text-[10px] uppercase tracking-wider mb-1">Password Requirements</p>
                    <div className="flex items-center space-x-1.5">
                      {isResetLengthValid ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      )}
                      <span className={isResetLengthValid ? "text-gray-300" : "text-[#475569]"}>At least 6 characters long</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      {hasResetLetter ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      )}
                      <span className={hasResetLetter ? "text-gray-300" : "text-[#475569]"}>Contains at least one letter (a-z)</span>
                    </div>
                    <div className="flex items-center space-x-1.5">
                      {hasResetNumber ? (
                        <Check className="w-3.5 h-3.5 text-[#10B981] shrink-0" />
                      ) : (
                        <X className="w-3.5 h-3.5 text-red-400 shrink-0" />
                      )}
                      <span className={hasResetNumber ? "text-gray-300" : "text-[#475569]"}>Contains at least one number (0-9)</span>
                    </div>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-[#10B981] to-[#059669] hover:opacity-95 text-white text-xs font-bold py-3.5 px-4 rounded-xl shadow-lg transition-all flex items-center justify-center space-x-2 cursor-pointer disabled:opacity-50 mt-2"
                >
                  {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  ) : (
                    <>
                      <KeyRound className="w-4 h-4" />
                      <span>Confirm New Password</span>
                    </>
                  )}
                </button>
              </form>

              <button
                onClick={() => {
                  setActiveTab('signin');
                  setLocalError(null);
                  setLocalSuccess(null);
                  setSandboxCode(null);
                }}
                className="w-full flex items-center justify-center space-x-2 text-xs font-semibold text-[#94A3B8] hover:text-white transition-colors cursor-pointer py-2 border border-transparent hover:border-[rgba(255,255,255,0.08)] rounded-xl"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Cancel & Back to Sign In</span>
              </button>
            </div>
          )}
        </div>

        {/* System Status Banner */}
        <div className="flex items-center justify-center space-x-2">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981] animate-ping"></span>
          <p className="font-mono text-[9px] text-[#475569] uppercase tracking-wider">PRIO SECURITY: ENCRYPTED ACTIVE TERMINAL</p>
        </div>
      </div>
    </div>
  );
}
