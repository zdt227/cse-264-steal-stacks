// Every tab displays API timestamps in Lehigh's time zone, even for a visitor
// in another zone. The formatter picks EST or EDT for the date being displayed.
const campusTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  month: "short",
  day: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZoneName: "short",
});

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : campusTime.format(date);
}

export default function MarketDates({ closesAt, endsAt }) {
  // Show the betting deadline separately from the end of the reporting period.
  const deadline = formatDate(closesAt);
  const periodEnd = formatDate(endsAt);

  return (
    <>
      {deadline && <p>Betting closes: {deadline}</p>}
      {periodEnd && <p>Reporting ends: {periodEnd}</p>}
    </>
  );
}
