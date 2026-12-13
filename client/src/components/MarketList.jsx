import MarketDates from "./MarketDates.jsx";

// Each Results card shows one settled market's final count and winning side.
// Everyone sees the market outcome, including visitors who never placed a bet.
export default function MarketList({ markets, loading, error }) {
  if (loading) return <p role="status">Loading markets…</p>;
  if (error) return <p role="alert">{error}</p>;

  if (markets.length === 0) {
    return <p>No settled markets yet.</p>;
  }

  return (
    <div className="market-list">
      {markets.map((market) => (
        <article className="market-card" key={market.event_id}>
          <h2>{market.incident_type}</h2>
          <p>Over / under {market.betting_line} reports</p>
          <MarketDates endsAt={market.period_end} />
          <p>Final count: {market.final_count}</p>
          <p>Result: {market.result}</p>
        </article>
      ))}
    </div>
  );
}
