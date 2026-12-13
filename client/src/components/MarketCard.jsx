import { useState } from "react";
import MarketDates from "./MarketDates.jsx";

export default function MarketCard({ market, onPlaceBet, signedIn, onOpenProfile, betSaving }) {
  // Keep the in-progress choices here until the user submits the form.
  const [side, setSide] = useState("");
  const [stake, setStake] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();

    // Require a prediction before accepting the stake.
    if (!side) {
      setError("Choose Over or Under.");
      return;
    }

    // Input values are strings. Check that the stake is a positive whole number.
    const credits = Number(stake);
    if (!Number.isSafeInteger(credits) || credits < 1) {
      setError("Enter a positive whole number of credits.");
      return;
    }

    setError("");
    setSubmitting(true);
    try {
      // App receives these three values, submits the bet, and updates the shared balance.
      // If Express rejects the bet, the catch below displays its message on this card.
      await onPlaceBet({ eventId: market.event_id, betMade: side, amount: credits });
    } catch (error) {
      setError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <article className="market-card">
      <h2>{market.incident_type}</h2>
      <p>Will there be more or fewer than {market.betting_line} reports?</p>
      <MarketDates closesAt={market.closing_time} endsAt={market.period_end} />

      {/* Signed-out visitors can open the profile drawer from an open market. */}
      {signedIn ? <form className="market-form" onSubmit={handleSubmit} noValidate>
        {/* Both radio buttons share a name so only one side can be selected. */}
        <fieldset className="market-choices">
          <legend>Choose a side</legend>
          {["over", "under"].map((option) => (
            <label key={option}>
              <input
                type="radio"
                name={`side-${market.event_id}`}
                value={option}
                checked={side === option}
                onChange={(event) => setSide(event.target.value)}
              />
              {option === "over" ? "Over" : "Under"} {market.betting_line}
            </label>
          ))}
        </fieldset>

        <label className="stake-field">
          Stake (credits)
          <input
            type="number"
            min="1"
            step="1"
            value={stake}
            onChange={(event) => setStake(event.target.value)}
            required
          />
        </label>

        {error && <p role="alert">{error}</p>}
        {/* App disables all bet buttons during a save. Only the submitted card shows "Saving...". */}
        <button type="submit" disabled={betSaving}>
          {submitting ? "Saving..." : "Place bet"}
        </button>
      </form> : (
        <div className="market-form">
          <button type="button" onClick={onOpenProfile}>Log in to place a bet</button>
        </div>
      )}
    </article>
  );
}
