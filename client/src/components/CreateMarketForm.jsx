import { useState } from "react";

const emptyForm = {
  incidentType: "",
  bettingLine: "",
  periodStart: "",
  periodEnd: "",
};

export default function CreateMarketForm({ onCreate, incidentTypes, typesLoading, typesError }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const hasTypes = incidentTypes.length > 0;

  function handleChange(event) {
    // All four inputs use this handler. For example, editing periodEnd replaces
    // just that field in the copy of the form and keeps the other three values.
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage("");
    setError("");

    const incidentType = form.incidentType;
    const bettingLine = Number(form.bettingLine);
    if (!incidentTypes.includes(incidentType)) {
      setError("Choose an incident type from the list.");
      return;
    }
    // Report counts are whole numbers. A line like 3.5 gives every count a clear side.
    if (bettingLine < 0.5 || bettingLine % 1 !== 0.5) {
      setError("Enter a line ending in .5, such as 3.5.");
      return;
    }
    if (form.periodEnd <= form.periodStart) {
      setError("The reporting period must end after it starts.");
      return;
    }

    setSaving(true);
    try {
      // Send the entered clock times in the format the route expects.
      const refreshed = await onCreate({
        incidentType,
        bettingLine,
        periodStart: form.periodStart.replace("T", " "),
        periodEnd: form.periodEnd.replace("T", " "),
      });
      setForm(emptyForm);
      setMessage(refreshed
        ? "Market created."
        : "Market created. Reload the page to refresh the market list.");
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="content-panel create-market-panel">
      <h2>Create Market</h2>
      <p>Betting closes when the reporting period starts. Use campus local time.</p>
      <form className="login-form" onSubmit={handleSubmit}>
        <label>
          Incident type
          <select
            name="incidentType"
            value={form.incidentType}
            onChange={handleChange}
            disabled={!hasTypes || saving}
            required
          >
            <option value="" disabled>Choose an incident type</option>
            {incidentTypes.map((type) => <option key={type} value={type}>{type}</option>)}
          </select>
        </label>
        {typesLoading && <p role="status">Loading incident types...</p>}
        {typesError && <p role="alert">{typesError}</p>}
        {!typesLoading && !typesError && !hasTypes && <p>No incident types found in recent reports.</p>}
        <label>
          Over / under line
          <input name="bettingLine" type="number" min="0.5" step="1" value={form.bettingLine} onChange={handleChange} required />
        </label>
        <label>
          Reporting period starts
          <input name="periodStart" type="datetime-local" value={form.periodStart} onChange={handleChange} required />
        </label>
        <label>
          Reporting period ends
          <input name="periodEnd" type="datetime-local" value={form.periodEnd} onChange={handleChange} required />
        </label>
        <button type="submit" disabled={saving || !hasTypes}>{saving ? "Creating..." : "Create market"}</button>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </form>
    </section>
  );
}
