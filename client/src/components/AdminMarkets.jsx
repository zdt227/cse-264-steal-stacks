import { useState } from "react";
import MarketDates from "./MarketDates.jsx";

export default function AdminMarkets({ markets, onSettle }) {
  // Track the selected market so the admin can see which request is in progress.
  const [settling, setSettling] = useState(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSettle(market) {
    // Confirm before sending the market ID to App. Express determines the outcome,
    // and App updates the shared market list when the request succeeds.
    if (!window.confirm(`Settle the ${market.incident_type} market and pay out winning bets?`)) return;

    setSettling(market.event_id);
    setMessage("");
    setError("");
    try {
      await onSettle(market.event_id);
      setMessage("Market settled. Its outcome is available under Results.");
    } catch (error) {
      setError(error.message);
    } finally {
      setSettling(null);
    }
  }

  return (
    <>
      {message && <p role="status">{message}</p>}
      {error && <p role="alert">{error}</p>}
      {markets.length === 0 && <p>No closed markets to settle.</p>}
      <div className="market-list">
        {markets.map((market) => (
          <article className="market-card" key={market.event_id}>
            <h2>{market.incident_type}</h2>
            <p>Over / under {market.betting_line} reports</p>
            <MarketDates endsAt={market.period_end} />
            <div className="market-form">
              <button type="button" onClick={() => handleSettle(market)} disabled={settling !== null}>
                {settling === market.event_id ? "Settling..." : "Settle market"}
              </button>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
