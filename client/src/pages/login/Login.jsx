import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Lock, Mail, User } from 'lucide-react';
import { login, register, resendConfirmationEmail } from '../../services/authService';
import './Login.css';

const getVerificationSuccessMessage = () => {
  const query = new URLSearchParams(window.location.search);
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const hasAccessToken = query.has('access_token') || hash.has('access_token');
  const isSignupCallback =
    query.get('type') === 'signup' || hash.get('type') === 'signup';

  return hasAccessToken || isSignupCallback
    ? 'Email verified successfully! You can now log in.'
    : '';
};

export default function Login() {
  const [activeRole, setActiveRole] = useState('student');
  const [isStudentLogin, setIsStudentLogin] = useState(true);
  const [isNgoLogin, setIsNgoLogin] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState(getVerificationSuccessMessage);
  const [showResendConfirmation, setShowResendConfirmation] = useState(false);
  const [confirmationEmail, setConfirmationEmail] = useState('');
  const [resendFeedback, setResendFeedback] = useState(null);
  const [isResending, setIsResending] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);

  const navigate = useNavigate();

  useEffect(() => {
    if (resendCooldown === 0) return undefined;

    const timeout = window.setTimeout(() => {
      setResendCooldown((remaining) => Math.max(remaining - 1, 0));
    }, 1000);

    return () => window.clearTimeout(timeout);
  }, [resendCooldown]);

  const handleResendConfirmation = async () => {
    if (!confirmationEmail || isResending || resendCooldown > 0) return;

    setIsResending(true);
    setResendCooldown(60);
    setResendFeedback(null);

    try {
      const response = await resendConfirmationEmail(confirmationEmail);
      setResendFeedback({
        type: 'success',
        message: response.message || 'Confirmation email sent. Please check your inbox.',
      });
    } catch (error) {
      const message = error.message || 'Unable to resend the confirmation email.';
      const isRateLimit =
        /rate.?limit|too many|429|security purposes|try again later|wait.*second/i.test(message);

      setResendFeedback({
        type: 'error',
        message: isRateLimit
          ? 'Too many requests. Please wait 60 seconds before requesting another confirmation email.'
          : message,
      });
    } finally {
      setIsResending(false);
    }
  };

  const handleSubmit = async (event, role, isLogin) => {
    event.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setShowResendConfirmation(false);
    setConfirmationEmail('');
    setResendFeedback(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const credentials = {
      email: String(formData.get('email') || '').trim(),
      password: String(formData.get('password') || ''),
    };

    try {
      if (!isLogin) {
        const response = await register({
          ...credentials,
          name: String(formData.get('name') || '').trim(),
          role,
        });
        setSuccessMessage(response.message || 'Registration successful.');
        setShowResendConfirmation(true);
        setConfirmationEmail(credentials.email);
        return;
      }

      const response = await login(credentials);
      const userRole = response?.user?.role;

      if (!response?.token || !['STUDENT', 'NGO_ADMIN'].includes(userRole)) {
        throw new Error('The authentication API returned an invalid login response.');
      }

      localStorage.setItem('authToken', response.token);
      localStorage.setItem('userRole', userRole === 'NGO_ADMIN' ? 'ngo' : 'student');
      navigate(userRole === 'NGO_ADMIN' ? '/org-dashboard' : '/student-dashboard');
    } catch (error) {
      const message = error.message || 'Unable to complete the request.';
      setErrorMessage(message);

      if (isLogin && /email not confirmed/i.test(message)) {
        setShowResendConfirmation(true);
        setConfirmationEmail(credentials.email);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="page-container">
      <div className="content-wrapper">
        <div className="role-selector">
          <button
            type="button"
            className={`role-btn ${activeRole === 'student' ? 'active-student' : ''}`}
            onClick={() => setActiveRole('student')}
          >
            Student
          </button>
          <button
            type="button"
            className={`role-btn ${activeRole === 'ngo' ? 'active-ngo' : ''}`}
            onClick={() => setActiveRole('ngo')}
          >
            NGO
          </button>
        </div>

        <div className="cards-wrapper">
          {activeRole === 'student' && (
            <div className="card student-card">
              <div className="card-header">
                <div className="header-icon student-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                    <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/>
                  </svg>
                </div>
                <h2>Student {isStudentLogin ? 'Login' : 'Sign Up'}</h2>
              </div>

              <form
                onSubmit={(event) => handleSubmit(event, 'STUDENT', isStudentLogin)}
                className="login-form"
              >
                {!isStudentLogin && (
                  <div className="input-group">
                    <User className="input-icon" size={18} aria-hidden="true" />
                    <input type="text" name="name" placeholder="Full Name" required />
                  </div>
                )}
                <div className="input-group">
                  <Mail className="input-icon" size={18} aria-hidden="true" />
                  <input
                    type="email"
                    name="email"
                    placeholder="UM Siswamail"
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="input-group">
                  <Lock className="input-icon" size={18} aria-hidden="true" />
                  <input
                    type="password"
                    name="password"
                    placeholder="Password"
                    autoComplete={isStudentLogin ? 'current-password' : 'new-password'}
                    required
                  />
                </div>
                <button type="submit" className="submit-btn student-btn" disabled={isSubmitting}>
                  {isSubmitting ? 'Please wait...' : isStudentLogin ? 'Login' : 'Sign up'} ➔
                </button>
              </form>

              <div className="toggle-container">
                <div className="toggle-bg">
                  <button
                    className={`toggle-btn ${!isStudentLogin ? 'active' : ''}`}
                    onClick={() => setIsStudentLogin(false)}
                    type="button"
                  >Sign up</button>
                  <button
                    className={`toggle-btn ${isStudentLogin ? 'active' : ''}`}
                    onClick={() => setIsStudentLogin(true)}
                    type="button"
                  >Login</button>
                </div>
              </div>
            </div>
          )}

          {activeRole === 'ngo' && (
            <div className="card ngo-card">
              <div className="card-header">
                <div className="header-icon ngo-icon">
                  <svg viewBox="0 0 24 24" fill="currentColor" width="24" height="24">
                    <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5c-1.66 0-3 1.34-3 3s1.34 3 3 3zm-8 0c1.66 0 2.99-1.34 2.99-3S9.66 5 8 5C6.34 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V19h14v-2.5c0-2.33-4.67-3.5-7-3.5zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V19h6v-2.5c0-2.33-4.67-3.5-7-3.5z"/>
                  </svg>
                </div>
                <h2>NGO {isNgoLogin ? 'Login' : 'Sign Up'}</h2>
              </div>

              <form
                onSubmit={(event) => handleSubmit(event, 'NGO_ADMIN', isNgoLogin)}
                className="login-form"
              >
                {!isNgoLogin && (
                  <div className="input-group">
                    <User className="input-icon" size={18} aria-hidden="true" />
                    <input type="text" name="name" placeholder="Organization Name" required />
                  </div>
                )}
                <div className="input-group ngo-input">
                  <Mail className="input-icon" size={18} aria-hidden="true" />
                  <input
                    type="email"
                    name="email"
                    placeholder="Email"
                    autoComplete="email"
                    required
                  />
                </div>
                <div className="input-group ngo-input">
                  <Lock className="input-icon" size={18} aria-hidden="true" />
                  <input
                    type="password"
                    name="password"
                    placeholder="Password"
                    autoComplete={isNgoLogin ? 'current-password' : 'new-password'}
                    required
                  />
                </div>
                <button type="submit" className="submit-btn ngo-btn" disabled={isSubmitting}>
                  {isSubmitting ? 'Please wait...' : isNgoLogin ? 'Login' : 'Sign up'} ➔
                </button>
              </form>

              <div className="toggle-container">
                <div className="toggle-bg">
                  <button
                    className={`toggle-btn ${!isNgoLogin ? 'active' : ''}`}
                    onClick={() => setIsNgoLogin(false)}
                    type="button"
                  >Sign up</button>
                  <button
                    className={`toggle-btn ${isNgoLogin ? 'active' : ''}`}
                    onClick={() => setIsNgoLogin(true)}
                    type="button"
                  >Login</button>
                </div>
              </div>
            </div>
          )}
        </div>
        {(errorMessage || successMessage) && (
          <div
            className={errorMessage ? 'auth-message auth-error' : 'auth-message auth-success'}
            role={errorMessage ? 'alert' : 'status'}
          >
            <span>{errorMessage || successMessage}</span>
            {showResendConfirmation && (
              <button
                type="button"
                className="resend-confirmation-btn"
                onClick={handleResendConfirmation}
                disabled={isResending || resendCooldown > 0}
              >
                {isResending
                  ? 'Sending...'
                  : resendCooldown > 0
                    ? `Resend confirmation email (${resendCooldown}s)`
                    : 'Resend confirmation email'}
              </button>
            )}
          </div>
        )}
        {resendFeedback && (
          <div
            className={`auth-message ${
              resendFeedback.type === 'success' ? 'auth-success' : 'auth-error'
            }`}
            role={resendFeedback.type === 'success' ? 'status' : 'alert'}
          >
            {resendFeedback.message}
          </div>
        )}
      </div>
    </div>
  );
}
