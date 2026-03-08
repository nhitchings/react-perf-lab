import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import { useState } from "react";
import { routes } from "./routes";
import { MetricsPanel } from "../components/MetricsPanel";
import { Button } from "../components/ui/button";
import { cn } from "../lib/utils";

export default function App() {
  const [metricsOpen, setMetricsOpen] = useState(true);

  return (
    <BrowserRouter>
      <div className="app-shell">
        <div className="app-main">
          <div className="app-header-row">
            <h2>React Performance Lab</h2>
            <Button
              variant="outline"
              onClick={() => setMetricsOpen((prev) => !prev)}
            >
              {metricsOpen ? "Hide Metrics" : "Show Metrics"}
            </Button>
          </div>

          <nav className="app-nav">
            {routes.map((route) => (
              <Link key={route.path} to={route.path}>
                {route.title}
              </Link>
            ))}
          </nav>

          <Routes>
            {routes.map((route) => (
              <Route key={route.path} path={route.path} element={route.element} />
            ))}
          </Routes>
        </div>

        <aside className={cn("metrics-dock", !metricsOpen && "metrics-dock-hidden")}>
          <div className="metrics-dock-inner">
            <h3 className="metrics-dock-title">Metrics Panel</h3>
            <p className="metrics-dock-subtitle">
              Live render counts, profiler timings, and measured actions.
            </p>
            <MetricsPanel />
          </div>
        </aside>
      </div>
    </BrowserRouter>
  );
}
