import { useMemo, useRef, useState, useEffect } from "react";
import "./App.css";

/* ============================= */
/* Data generator */
/* ============================= */

function createItems(count) {
  const items = new Array(count);
  for (let i = 0; i < count; i++) {
    const id = i + 1;
    const active = i % 3 !== 0;
    const price = (i * 73) % 9999;
    const name = `Product ${id} - ${active ? "Active" : "Inactive"} - $${price}`;
    items[i] = { id, name, active, price };
  }
  return items;
}

/* ============================= */
/* Expensive helpers */
/* ============================= */

function expensiveNormalize(str) {
  let s = str.toLowerCase();
  for (let i = 0; i < 3; i++) {
    s = s.replaceAll(" ", "").replaceAll("-", "");
  }
  return s;
}

function computeFilteredSorted(items, search, activeOnly) {
  const q = expensiveNormalize(search.trim());
  const filtered = [];

  for (let i = 0; i < items.length; i++) {
    const it = items[i];
    if (activeOnly && !it.active) continue;

    if (q) {
      const nameNorm = expensiveNormalize(it.name);
      if (!nameNorm.includes(q)) continue;
    }

    filtered.push(it);
  }

  filtered.sort((a, b) => {
    const byName = a.name.localeCompare(b.name);
    if (byName !== 0) return byName;
    return a.id - b.id;
  });

  return filtered;
}

/* ============================= */
/* UI helpers */
/* ============================= */

function Metrics({ label, value }) {
  return (
    <div className="chip">
      <span className="chipLabel">{label}</span>
      <span className="chipValue">{value}</span>
    </div>
  );
}

function ListView({ items }) {
  const preview = items.slice(0, 8);
  return (
    <div className="list">
      {preview.map((it) => (
        <div key={it.id} className="row">
          <div className="rowTitle">{it.name}</div>
          <div className={`rowTag ${it.active ? "tagOk" : "tagOff"}`}>
            {it.active ? "Active" : "Inactive"}
          </div>
        </div>
      ))}
      {items.length > preview.length && (
        <div className="rowHint">
          Showing {preview.length} of {items.length} results
        </div>
      )}
    </div>
  );
}

/* ============================= */
/* Panel WITHOUT useMemo */
/* ============================= */

function PanelNoMemo({ items, search, activeOnly, counter }) {
  const renderCount = useRef(0);
  const calcCount = useRef(0);
  const renderTime = useRef(0);

  renderCount.current += 1;
  const renderStart = performance.now();

  const calcStart = performance.now();
  calcCount.current += 1;
  const result = computeFilteredSorted(items, search, activeOnly);
  const calcMs = Math.round(performance.now() - calcStart);

  useEffect(() => {
    renderTime.current = Math.round(performance.now() - renderStart);
  });

  return (
    <section className="panel">
      <header className="panelHeader">
        <div className="panelTitle">Sin useMemo</div>
        <div className="panelSubtitle">
          El cálculo corre en cada render (contador: {counter})
        </div>
      </header>

      <div className="chips">
        <Metrics label="Renders" value={renderCount.current} />
        <Metrics label="Cálculos" value={calcCount.current} />
        <Metrics label="Tiempo cálculo" value={`${calcMs} ms`} />
        <Metrics label="Render total" value={`${renderTime.current} ms`} />
        <Metrics label="Items" value={result.length} />
      </div>

      <ListView items={result} />
    </section>
  );
}

/* ============================= */
/* Panel WITH useMemo */
/* ============================= */

function PanelWithMemo({ items, search, activeOnly, counter }) {
  const renderCount = useRef(0);
  const calcCount = useRef(0);
  const lastCalcMs = useRef(0);
  const renderTime = useRef(0);

  renderCount.current += 1;
  const renderStart = performance.now();

  const result = useMemo(() => {
    const calcStart = performance.now();
    calcCount.current += 1;
    const output = computeFilteredSorted(items, search, activeOnly);
    lastCalcMs.current = Math.round(performance.now() - calcStart);
    return output;
  }, [items, search, activeOnly]);

  useEffect(() => {
    renderTime.current = Math.round(performance.now() - renderStart);
  });

  return (
    <section className="panel">
      <header className="panelHeader">
        <div className="panelTitle">Con useMemo</div>
        <div className="panelSubtitle">
          Solo recalcula si cambia Search o Solo activos (contador: {counter})
        </div>
      </header>

      <div className="chips">
        <Metrics label="Renders" value={renderCount.current} />
        <Metrics label="Cálculos" value={calcCount.current} />
        <Metrics label="Tiempo cálculo" value={`${lastCalcMs.current} ms`} />
        <Metrics label="Render total" value={`${renderTime.current} ms`} />
        <Metrics label="Items" value={result.length} />
      </div>

      <ListView items={result} />
    </section>
  );
}

/* ============================= */
/* Main App */
/* ============================= */

export default function App() {
  const items = useMemo(() => createItems(25000), []);
  const [search, setSearch] = useState("");
  const [activeOnly, setActiveOnly] = useState(false);
  const [counter, setCounter] = useState(0);

  return (
    <div className="app">
      <header className="topbar">
        <div className="brand">
          <div className="brandTitle">useMemo Demo</div>
          <div className="brandSubtitle">
            25,000 items · filter + sort · comparación lado a lado
          </div>
        </div>

        <div className="controls">
          <label className="field">
            <span className="fieldLabel">Search</span>
            <input
              className="input"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Type to filter"
            />
          </label>

          <label className="check">
            <input
              type="checkbox"
              checked={activeOnly}
              onChange={(e) => setActiveOnly(e.target.checked)}
            />
            <span>Solo activos</span>
          </label>

          <button className="button" onClick={() => setCounter((c) => c + 1)}>
            Incrementar contador (forzar render)
          </button>
        </div>
      </header>

      <main className="grid">
        <PanelNoMemo
          items={items}
          search={search}
          activeOnly={activeOnly}
          counter={counter}
        />
        <PanelWithMemo
          items={items}
          search={search}
          activeOnly={activeOnly}
          counter={counter}
        />
      </main>
    </div>
  );
}