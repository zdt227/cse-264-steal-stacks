// Express groups reports by their reported date and incident type. Two Criminal
// Mischief reports on the same day contribute to the count in a single table row.
export default function ReportCounts({ reports, loading, error }) {
  return (
    <section className="content-panel reports-panel">
      <h2>Recent Report Counts</h2>
      {loading && <p role="status">Loading report counts…</p>}
      {error && <p role="alert">{error}</p>}
      {!loading && !error && reports.length === 0 && <p>No recent reports.</p>}
      {reports.length > 0 && (
        <table className="report-table">
          <caption>Daily totals by report type, last 30 days</caption>
          <thead>
            <tr>
              <th scope="col">Reported on</th>
              <th scope="col">Type</th>
              <th scope="col">Count</th>
            </tr>
          </thead>
          <tbody>
            {reports.map((report) => (
              <tr key={`${report.day}-${report.type}`}>
                <td>{report.day}</td>
                <td>{report.type}</td>
                <td>{report.count}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
