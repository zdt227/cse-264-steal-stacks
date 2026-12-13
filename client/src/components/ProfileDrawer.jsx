import { Drawer } from "@mui/material";
import { MdClose, MdPerson } from "react-icons/md";
import LoginForm from "./LoginForm.jsx";

// App owns the open state. Material UI calls onClose for Escape or an outside click.
export default function ProfileDrawer({
  open, onClose, onPageChange, user, onAuthenticate, onLogout, loggingOut,
  sessionLoading, accountError,
}) {
  // Wait for the session check before showing the account or the login form.
  let accountContent;
  if (sessionLoading) {
    accountContent = <p role="status">Checking login...</p>;
  } else if (user) {
    accountContent = (
      <div className="login-form">
        <p>Signed in as {user.username}</p>
        <p aria-live="polite">Balance: {user.balance} credits</p>
        <button type="button" onClick={onLogout} disabled={loggingOut}>
          {loggingOut ? "Logging out..." : "Log out"}
        </button>
      </div>
    );
  } else {
    accountContent = <LoginForm onAuthenticate={onAuthenticate} />;
  }

  return (
    <Drawer anchor="right" open={open} onClose={onClose}>
      <div
        id="profile-drawer"
        className="profile-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="profile-name"
      >
        <button
          type="button"
          className="profile-close"
          aria-label="Close profile"
          onClick={onClose}
          autoFocus
        >
          <MdClose size={24} aria-hidden="true" />
        </button>

        <div className="profile-summary">
          <span className="profile-avatar" aria-hidden="true">
            <MdPerson size={24} />
          </span>
          <h2 id="profile-name">Account</h2>
        </div>

        {/* Use the same navigation handler as the header tabs. */}
        <div className="profile-links">
          <button type="button" onClick={() => onPageChange("bets")}>My Bets</button>
          <button type="button" onClick={() => onPageChange("results")}>Results</button>
        </div>

        {accountError && <p role="alert">{accountError}</p>}
        {accountContent}
      </div>
    </Drawer>
  );
}
