export function getErrorMessage(error) {
  if (!error) {
    return 'An unexpected error occurred. Please try again.';
  }
  if (!error.code) {
    return error.message || 'An unexpected error occurred. Please try again.';
  }

  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
      return 'Incorrect email or password.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Please log in instead.';
    case 'auth/weak-password':
      return 'Password should be at least 6 characters.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in process was cancelled.';
    case 'auth/internal-error':
      return 'Firebase Authentication internal error. Check if Email/Password sign-in is enabled in Firebase Console, or check your internet/firewall.';
    default:
      return error.message || 'An error occurred during authentication.';
  }
}