import { useState } from "react";

export default function LoginForm({ onAuthenticate }) {
  // These inputs are controlled by React. Typing updates their state.
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [creatingAccount, setCreatingAccount] = useState(false);

  function toggleMode() {
    // Reuse the username field, but clear the password and errors when switching modes.
    setCreatingAccount(!creatingAccount);
    setPassword("");
    setError("");
  }

  async function handleSubmit(event) {
    // Let App verify the session and report any error back to this form.
    event.preventDefault();
    setError("");
    if (!username.trim()) {
      setError("Enter a username.");
      return;
    }
    setSubmitting(true);
    try {
      await onAuthenticate(username.trim(), password, creatingAccount);
    } catch (error) {
      setError(error.message);
    } finally {
      // Clear the password after either outcome.
      setPassword("");
      setSubmitting(false);
    }
  }

  let submitLabel = creatingAccount ? "Create account" : "Log in";
  if (submitting) submitLabel = creatingAccount ? "Creating account..." : "Logging in...";

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      <h3>{creatingAccount ? "Create an account" : "Log in"}</h3>
      <label>
        Username
        <input
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          autoComplete="username"
          required
        />
      </label>

      <label>
        Password
        <input
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          autoComplete={creatingAccount ? "new-password" : "current-password"}
          required
        />
      </label>

      <button type="submit" disabled={submitting}>
        {submitLabel}
      </button>
      <button className="account-mode-button" type="button" onClick={toggleMode} disabled={submitting}>
        {creatingAccount ? "Already have an account? Log in" : "Create an account"}
      </button>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
