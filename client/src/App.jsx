import { useEffect, useState } from "react";
import SiteHeader from "./components/SiteHeader.jsx";
import ProfileDrawer from "./components/ProfileDrawer.jsx";
import MarketCard from "./components/MarketCard.jsx";
import MarketDates from "./components/MarketDates.jsx";
import MarketList from "./components/MarketList.jsx";
import ReportCounts from "./components/ReportCounts.jsx";
import AdminMarkets from "./components/AdminMarkets.jsx";
import CreateMarketForm from "./components/CreateMarketForm.jsx";
import {
  createMarket, getBets, getCurrentUser, getIncidentCounts, getMarkets,
  login, logout, placeBet, register, settleMarket,
} from "./api.js";
import "./App.css";

// The header and page headings use the same list of tabs.
const pages = [
  {
    id: "markets",
    label: "Markets",
    title: "Upcoming Markets",
    description: "Explore predictions based on campus crime-log reports.",
  },
  {
    id: "bets",
    label: "My Bets",
    title: "My Bets",
    description: "Track your active predictions and previous outcomes.",
  },
  {
    id: "results",
    label: "Results",
    title: "Past Results",
    description: "Review settled markets and daily report totals.",
  },
];

const adminPage = {
  id: "admin",
  label: "Admin",
  title: "Manage Markets",
  description: "Create upcoming markets and settle closed markets after their reporting period ends.",
};

function App() {
  // App keeps shared state so the header, drawer, and main content stay in sync.
  const [activePage, setActivePage] = useState("markets");
  const [profileOpen, setProfileOpen] = useState(false);
  const [user, setUser] = useState(null);
  const [sessionLoading, setSessionLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);
  const [accountError, setAccountError] = useState("");
  const [bets, setBets] = useState([]);
  const [betsLoading, setBetsLoading] = useState(true);
  const [betsError, setBetsError] = useState("");
  // Changing this counter reloads My Bets even if the tab is already open.
  const [betsRefresh, setBetsRefresh] = useState(0);
  const [betSaving, setBetSaving] = useState(false);
  const [markets, setMarkets] = useState([]);
  const [reports, setReports] = useState([]);
  const [marketsLoading, setMarketsLoading] = useState(true);
  const [reportsLoading, setReportsLoading] = useState(true);
  const [marketsError, setMarketsError] = useState("");
  const [reportsError, setReportsError] = useState("");
  // The server's account response determines whether React shows the Admin tab.
  const visiblePages = user?.role === "admin" ? [...pages, adminPage] : pages;
  // Fall back to Markets if the selected tab is no longer available.
  const page = visiblePages.find((item) => item.id === activePage) || pages[0];
  const username = user?.username;

  // Load markets and report counts when App mounts. Switching tabs reuses these lists.
  // Separate loading and error states let the cards display even if the counts request fails.
  useEffect(() => {
    async function loadMarkets() {
      try {
        setMarkets(await getMarkets());
      } catch {
        setMarketsError("Could not load markets. Check that the API is running.");
      } finally {
        setMarketsLoading(false);
      }
    }

    async function loadReports() {
      try {
        // The API sends oldest first. Show the most recent rows first.
        const counts = await getIncidentCounts();
        setReports([...counts].reverse());
      } catch {
        setReportsError("Could not load report counts. Check that the API is running.");
      } finally {
        setReportsLoading(false);
      }
    }

    loadMarkets();
    loadReports();
  }, []);

  // Ask /api/me who is signed in. A 401 here is normal for a signed-out visitor.
  useEffect(() => {
    let ignore = false;

    async function loadSession() {
      try {
        const account = await getCurrentUser();
        if (!ignore) setUser(account);
      } catch (error) {
        if (!ignore && error.status !== 401) {
          setAccountError("Could not check your login session.");
        }
      } finally {
        if (!ignore) setSessionLoading(false);
      }
    }

    loadSession();
    // Cleanup marks this request as stale if React unmounts App or restarts the effect.
    // A late reply then skips the state updates inside loadSession.
    return () => { ignore = true; };
  }, []);

  // Fetch the saved list each time My Bets opens. Ignore replies after leaving the tab.
  useEffect(() => {
    if (activePage !== "bets" || !username) return;
    let ignore = false;

    async function loadBets() {
      try {
        const savedBets = await getBets();
        if (!ignore) setBets(savedBets);
      } catch (error) {
        if (ignore) return;
        if (error.status === 401) {
          setUser(null);
          setAccountError("Please log in again.");
          setProfileOpen(true);
        } else {
          setBetsError(error.message);
        }
      } finally {
        if (!ignore) setBetsLoading(false);
      }
    }

    loadBets();
    // A tab or account change can start another request before this one finishes.
    // Ignore the old reply so it cannot replace the next user's list.
    return () => { ignore = true; };
  }, [activePage, username, betsRefresh]);

  // Both navigation menus call this. Choosing a page also closes the drawer.
  function handlePageChange(pageId) {
    if (pageId === "bets" && activePage !== "bets") {
      setBetsLoading(true);
      setBetsError("");
    }
    setActivePage(pageId);
    setProfileOpen(false);
  }

  async function handleAccountSubmit(loginName, password, creatingAccount) {
    setAccountError("");
    if (creatingAccount) {
      await register(loginName, password);
    } else {
      await login(loginName, password);
    }

    // Both routes start a cookie session. Read the verified account before showing it.
    try {
      setUser(await getCurrentUser());
    } catch (error) {
      if (error.status === 401) throw new Error("The server did not start a login session.");
      throw error;
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    setAccountError("");
    try {
      await logout();
      // Clear private data from React after Express ends the session.
      setUser(null);
      setBets([]);
      setBetsError("");
      setBetsLoading(true);
      setActivePage("markets");
    } catch (error) {
      setAccountError(error.message);
    } finally {
      setLoggingOut(false);
    }
  }

  function handleSessionError(error) {
    // Treat a 401 during a protected action as a session that needs a fresh login.
    if (error.status !== 401) return;
    setUser(null);
    setActivePage("markets");
    setAccountError("Please log in again.");
    setProfileOpen(true);
  }

  async function handlePlaceBet(bet) {
    setBetSaving(true);
    try {
      const saved = await placeBet(bet);
      // Keep the username and role, and replace the balance with the value Express saved.
      setUser((account) => account && { ...account, balance: saved.balance });
      setBetsLoading(true);
      setBetsError("");
      // Opening My Bets and changing the counter trigger the effect that reads saved bets.
      setBetsRefresh((previous) => previous + 1);
      handlePageChange("bets");
    } catch (error) {
      handleSessionError(error);
      throw error;
    } finally {
      setBetSaving(false);
    }
  }

  async function handleCreateMarket(market) {
    try {
      await createMarket(market);
    } catch (error) {
      handleSessionError(error);
      throw error;
    }

    // Reload after saving so Markets uses the status calculated by Express.
    try {
      setMarkets(await getMarkets());
      setMarketsError("");
      return true;
    } catch {
      // The market is already saved. Report a refresh failure separately.
      return false;
    }
  }

  async function handleSettle(eventId) {
    try {
      const outcome = await settleMarket(eventId);
      // Copy the matching market with the outcome from Express. The tabs filter by status,
      // so this update removes its Admin card and makes its Results card appear.
      setMarkets((current) => current.map((market) => (
        market.event_id === eventId
          ? { ...market, status: "settled", final_count: outcome.finalCount, result: outcome.result }
          : market
      )));
    } catch (error) {
      handleSessionError(error);
      throw error;
    }
  }

  // Show the saved list only after checking the account and loading its bets.
  function renderMyBets() {
    if (sessionLoading) return <p role="status">Checking login...</p>;
    if (!user) {
      return <button type="button" onClick={() => setProfileOpen(true)}>Log in to see your bets</button>;
    }
    if (betsLoading) return <p role="status">Loading your bets...</p>;
    if (betsError) return <p role="alert">{betsError}</p>;
    if (bets.length === 0) return <p>No bets yet.</p>;

    return (
      <div className="market-list">
        {bets.map((bet) => (
          <article className="market-card" key={bet.bet_id}>
            <h2>{bet.incident_type}</h2>
            <p>Prediction: {bet.bet_made} {bet.betting_line}</p>
            <p>Stake: {bet.amount} credits</p>
            <p>Status: {bet.status}</p>
            <MarketDates endsAt={bet.period_end} />
          </article>
        ))}
      </div>
    );
  }

  // Pick the active tab's content while reusing the same header and footer.
  let pageContent;
  if (page.id === "markets") {
    const openMarkets = markets.filter((market) => market.status === "open");
    pageContent = (
      <>
        {marketsLoading && <p role="status">Loading markets...</p>}
        {marketsError && <p role="alert">{marketsError}</p>}
        {!marketsLoading && !marketsError && openMarkets.length === 0 && <p>No open markets yet.</p>}
        <div className="market-list">
          {openMarkets.map((market) => (
            <MarketCard
              key={market.event_id}
              market={market}
              signedIn={Boolean(user)}
              onOpenProfile={() => setProfileOpen(true)}
              onPlaceBet={handlePlaceBet}
              betSaving={betSaving}
            />
          ))}
        </div>
        <ReportCounts reports={reports} loading={reportsLoading} error={reportsError} />
      </>
    );
  } else if (page.id === "bets") {
    pageContent = renderMyBets();
  } else if (page.id === "admin") {
    // Each type can appear on many reporting days. Offer the stored spelling once.
    const incidentTypes = [];
    for (const report of reports) {
      const type = report.type;
      if (typeof type !== "string" || type.trim() === "") continue;
      if (!incidentTypes.includes(type)) {
        incidentTypes.push(type);
      }
    }
    incidentTypes.sort((first, second) => first.localeCompare(second));
    pageContent = (
      <>
        <CreateMarketForm
          onCreate={handleCreateMarket}
          incidentTypes={incidentTypes}
          typesLoading={reportsLoading}
          typesError={reportsError}
        />
        <h2>Settle Markets</h2>
        {marketsLoading && <p role="status">Loading markets...</p>}
        {marketsError && <p role="alert">{marketsError}</p>}
        {/* Express checks whether the reporting period has ended. */}
        {!marketsLoading && !marketsError && (
          <AdminMarkets markets={markets.filter((market) => market.status === "closed")} onSettle={handleSettle} />
        )}
      </>
    );
  } else {
    pageContent = (
      <MarketList
        markets={markets.filter((market) => market.status === "settled")}
        loading={marketsLoading}
        error={marketsError}
      />
    );
  }

  return (
    <>
      <a className="skip-link" href="#main-content">
        Skip to content
      </a>

      {/* The header calls these handlers to change App's state. */}
      <SiteHeader
        pages={visiblePages}
        activePage={page.id}
        profileOpen={profileOpen}
        onPageChange={handlePageChange}
        onOpenProfile={() => setProfileOpen(true)}
      />

      <ProfileDrawer
        open={profileOpen}
        onClose={() => setProfileOpen(false)}
        onPageChange={handlePageChange}
        user={user}
        onAuthenticate={handleAccountSubmit}
        onLogout={handleLogout}
        loggingOut={loggingOut}
        sessionLoading={sessionLoading}
        accountError={accountError}
      />

      <main id="main-content" className="page-content" tabIndex={-1}>
        <p className="eyebrow">Campus Predictions</p>
        <h1>{page.title}</h1>
        <p className="page-description">{page.description}</p>

        {pageContent}
      </main>

      <footer className="site-footer">
        Not an official university service
      </footer>
    </>
  );
}

export default App;
