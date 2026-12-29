import { useState, useMemo, useCallback } from 'react';
import { Play, Download, RefreshCw, MapPin, Zap, Trophy, AlertTriangle, Plus, Trash2 } from 'lucide-react';
import Card, { CardHeader, CardBody } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Select from '../../components/ui/Select';
import Badge from '../../components/ui/Badge';
import BarChart from '../../components/charts/BarChart';
import LiveMap from '../../components/maps/LiveMap';
import { runBenchmark, MAX_BRUTE_FORCE_STOPS } from '../../services/optimizer';
import { createSeededRng } from '../../services/optimizer/utils';

const DEPOT = { id: 'depot', name: 'Central Depot (Kolkata)', lat: 22.5726, lng: 88.3639 };

const STOP_COUNT_OPTIONS = [
  { value: '5', label: '5 Stops (Includes Exact Brute Force)' },
  { value: '10', label: '10 Stops' },
  { value: '20', label: '20 Stops' },
  { value: '30', label: '30 Stops' },
  { value: '50', label: '50 Stops' },
];

const DISTANCE_MODE_OPTIONS = [
  { value: 'haversine', label: 'Haversine (Offline Straight-Line)' },
  { value: 'osrm', label: 'OSRM Table API (Road Network + Haversine Fallback)' },
];

function generateSampleStops(count, seed = 42) {
  const rng = createSeededRng(seed + count);
  const stops = [];
  for (let i = 1; i <= count; i++) {
    const latOffset = (rng() - 0.5) * 0.18;
    const lngOffset = (rng() - 0.5) * 0.18;
    stops.push({
      id: `stop_${i}`,
      name: `Stop #${i}`,
      lat: Number((DEPOT.lat + latOffset).toFixed(5)),
      lng: Number((DEPOT.lng + lngOffset).toFixed(5)),
    });
  }
  return stops;
}

export default function AlgorithmBenchmark() {
  const [stopCount, setStopCount] = useState(5);
  const [distanceMode, setDistanceMode] = useState('haversine');
  const [seed, setSeed] = useState(42);
  const [runs, setRuns] = useState(5);
  const [stops, setStops] = useState(() => generateSampleStops(5, 42));
  const [customMode, setCustomMode] = useState(false);
  const [customJson, setCustomJson] = useState('');
  const [customError, setCustomError] = useState('');

  const [benchmarkResult, setBenchmarkResult] = useState(null);
  const [selectedAlgoId, setSelectedAlgoId] = useState('two_opt');
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState('');

  const handleStopCountChange = (e) => {
    const nextCount = Number(e.target.value);
    setStopCount(nextCount);
    setCustomMode(false);
    setCustomError('');
    setStops(generateSampleStops(nextCount, seed));
    setBenchmarkResult(null);
  };

  const handleRegenerate = () => {
    const nextSeed = seed + 1;
    setSeed(nextSeed);
    setCustomMode(false);
    setCustomError('');
    setStops(generateSampleStops(stopCount, nextSeed));
    setBenchmarkResult(null);
  };

  const handleApplyCustomStops = () => {
    setCustomError('');
    try {
      const parsed = JSON.parse(customJson);
      if (!Array.isArray(parsed) || parsed.length < 2) {
        throw new Error('Provide a JSON array with at least 2 stops.');
      }
      const normalized = parsed.map((s, idx) => {
        const lat = Number(s.lat);
        const lng = Number(s.lng);
        if (!Number.isFinite(lat) || !Number.isFinite(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
          throw new Error(`Invalid lat/lng at index ${idx}.`);
        }
        return {
          id: s.id || `custom_${idx + 1}`,
          name: s.name || `Custom Stop ${idx + 1}`,
          lat,
          lng,
        };
      });
      setStops(normalized);
      setCustomMode(true);
      setBenchmarkResult(null);
    } catch (err) {
      setCustomError(err.message || 'Invalid JSON dataset.');
    }
  };

  const handleRunBenchmark = useCallback(async () => {
    setRunning(true);
    setRunError('');
    try {
      const res = await runBenchmark({
        depot: DEPOT,
        stops,
        mode: distanceMode,
        runs,
        seed,
        returnToDepot: true,
      });
      setBenchmarkResult(res);
      if (res.shortestAlgorithm) {
        setSelectedAlgoId(res.shortestAlgorithm.id);
      }
    } catch (err) {
      setRunError(err.message || 'Benchmark execution failed.');
    } finally {
      setRunning(false);
    }
  }, [stops, distanceMode, runs, seed]);

  const handleExportCsv = () => {
    if (!benchmarkResult) return;
    const headers = [
      'Algorithm',
      'Stops (incl. Depot)',
      'Distance Method',
      'Total Distance (km)',
      'Avg Runtime (ms)',
      'Saving % vs Naive',
      'Optimal Gap %',
      'Status',
    ];
    const rows = benchmarkResult.results.map((r) => [
      `"${r.name}"`,
      benchmarkResult.stopCount,
      benchmarkResult.distanceMethod,
      r.skipped ? 'N/A' : r.totalDistanceKm.toFixed(2),
      r.skipped ? 'N/A' : r.runtimeMs.toFixed(4),
      r.skipped ? 'N/A' : `${r.savingPercent}%`,
      r.skipped || r.optimalGapPercent === null ? 'N/A' : `${r.optimalGapPercent}%`,
      r.skipped ? `"Skipped: ${r.skipReason}"` : 'Completed',
    ]);
    const csv = [headers.join(','), ...rows.map((row) => row.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `routemind-benchmark-${benchmarkResult.stopCount}stops-${benchmarkResult.distanceMethod}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const executedRows = useMemo(
    () => (benchmarkResult ? benchmarkResult.results.filter((r) => !r.skipped) : []),
    [benchmarkResult]
  );

  const distanceChartData = useMemo(
    () =>
      executedRows.map((r, i) => ({
        label: r.name.replace(' (Input Order)', '').replace(' Local Search', '').replace(' (Exact)', ''),
        value: Number(r.totalDistanceKm.toFixed(2)),
        color: i === 0 ? '#94A3B8' : r.id === benchmarkResult?.shortestAlgorithm?.id ? '#10B981' : '#3B82F6',
      })),
    [executedRows, benchmarkResult]
  );

  const runtimeChartData = useMemo(
    () =>
      executedRows.map((r) => ({
        label: r.name.replace(' (Input Order)', '').replace(' Local Search', '').replace(' (Exact)', ''),
        value: Number(r.runtimeMs.toFixed(4)),
        color: r.id === benchmarkResult?.fastestAlgorithm?.id ? '#8B5CF6' : '#6366F1',
      })),
    [executedRows, benchmarkResult]
  );

  const selectedRouteCoords = useMemo(() => {
    if (!benchmarkResult) return [];
    const row = benchmarkResult.results.find((r) => r.id === selectedAlgoId && !r.skipped)
      || benchmarkResult.shortestAlgorithm;
    if (!row?.order) return [];
    const orderedPoints = row.order.map((idx) => benchmarkResult.points[idx]);
    if (benchmarkResult.returnToDepot && orderedPoints.length > 1) {
      orderedPoints.push(orderedPoints[0]);
    }
    return orderedPoints.map((p) => ({ lat: p.lat, lng: p.lng }));
  }, [benchmarkResult, selectedAlgoId]);

  const mapPoints = useMemo(() => {
    const all = [DEPOT, ...stops];
    return all.map((p, i) => ({
      lat: p.lat,
      lng: p.lng,
      name: i === 0 ? `${p.name} (Depot)` : p.name,
    }));
  }, [stops]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-white">
            Algorithm Benchmark
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Compare Naive, Nearest Neighbor, 2-Opt, Genetic Algorithm, and Exact Brute Force on identical distance matrices.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="secondary" icon={RefreshCw} onClick={handleRegenerate} disabled={running}>
            New Dataset
          </Button>
          <Button
            variant="secondary"
            icon={Download}
            onClick={handleExportCsv}
            disabled={!benchmarkResult}
          >
            Export CSV
          </Button>
          <Button icon={Play} loading={running} onClick={handleRunBenchmark}>
            Run Benchmark
          </Button>
        </div>
      </div>

      {/* Configuration Card */}
      <Card className="p-5">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-4">
          <Select
            label="Dataset Size (Stops)"
            value={String(stopCount)}
            onChange={handleStopCountChange}
            options={STOP_COUNT_OPTIONS}
          />
          <Select
            label="Distance Calculation Mode"
            value={distanceMode}
            onChange={(e) => setDistanceMode(e.target.value)}
            options={DISTANCE_MODE_OPTIONS}
          />
          <div>
            <label className="label">Measured Runs (Avg Runtime)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={runs}
              onChange={(e) => setRuns(Math.max(1, Math.min(20, Number(e.target.value) || 1)))}
              className="input"
            />
          </div>
          <div>
            <label className="label">GA Seed (Reproducibility)</label>
            <input
              type="number"
              value={seed}
              onChange={(e) => setSeed(Number(e.target.value) || 0)}
              className="input"
            />
          </div>
        </div>

        {/* Custom Stop Dataset */}
        <details className="mt-4 rounded-xl border border-slate-200/70 p-3 dark:border-white/10">
          <summary className="cursor-pointer text-sm font-medium text-slate-700 dark:text-slate-200">
            Custom Stop Dataset (JSON) {customMode && <Badge variant="info">Custom Active ({stops.length} stops)</Badge>}
          </summary>
          <div className="mt-3 space-y-2">
            <textarea
              rows={3}
              value={customJson}
              onChange={(e) => setCustomJson(e.target.value)}
              placeholder='[{"name":"Stop A","lat":22.58,"lng":88.37},{"name":"Stop B","lat":22.55,"lng":88.34}]'
              className="input font-mono text-xs"
            />
            {customError && <p className="text-xs font-medium text-danger">{customError}</p>}
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={Plus} onClick={handleApplyCustomStops}>
                Load Custom Stops
              </Button>
              {customMode && (
                <Button
                  size="sm"
                  variant="ghost"
                  icon={Trash2}
                  onClick={() => {
                    setCustomMode(false);
                    setStops(generateSampleStops(stopCount, seed));
                    setBenchmarkResult(null);
                  }}
                >
                  Reset to Sample
                </Button>
              )}
            </div>
          </div>
        </details>

        {runError && (
          <div className="mt-4 flex items-center gap-2 rounded-xl bg-danger/10 p-3 text-sm text-danger">
            <AlertTriangle size={16} />
            <span>{runError}</span>
          </div>
        )}
      </Card>

      {/* Summary Cards */}
      {benchmarkResult && (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="p-4">
              <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Dataset & Method</p>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {benchmarkResult.stopCount} Points
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Method: <span className="font-semibold uppercase">{benchmarkResult.distanceMethod}</span>
                {benchmarkResult.fallbackUsed && ' (OSRM Fallback)'}
                {benchmarkResult.cached && ' · Cached'}
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Shortest Distance</p>
                <Trophy size={16} className="text-emerald-500" />
              </div>
              <p className="mt-1 text-xl font-bold text-emerald-600 dark:text-emerald-400">
                {benchmarkResult.shortestAlgorithm?.totalDistanceKm.toFixed(2)} km
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {benchmarkResult.shortestAlgorithm?.name} ({benchmarkResult.shortestAlgorithm?.savingPercent}% saved)
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Fastest Algorithm</p>
                <Zap size={16} className="text-violet-500" />
              </div>
              <p className="mt-1 text-xl font-bold text-violet-600 dark:text-violet-400">
                {benchmarkResult.fastestAlgorithm?.runtimeMs.toFixed(4)} ms
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {benchmarkResult.fastestAlgorithm?.name}
              </p>
            </Card>

            <Card className="p-4">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">Exact Optimal Baseline</p>
                <MapPin size={16} className="text-primary" />
              </div>
              <p className="mt-1 text-xl font-bold text-slate-900 dark:text-white">
                {benchmarkResult.optimalBaseline
                  ? `${benchmarkResult.optimalBaseline.totalDistanceKm.toFixed(2)} km`
                  : 'N/A'}
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {benchmarkResult.optimalBaseline
                  ? 'Brute Force Exact Optimal'
                  : `Unavailable (> ${MAX_BRUTE_FORCE_STOPS} points)`}
              </p>
            </Card>
          </div>

          {/* Accuracy / Fallback Notice */}
          <div className="flex items-center gap-2 rounded-xl border border-amber-500/20 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-300">
            <AlertTriangle size={15} className="flex-shrink-0" />
            <span>
              {benchmarkResult.accuracyNote}
              {benchmarkResult.fallbackReason ? ` Reason: ${benchmarkResult.fallbackReason}` : ''}
            </span>
          </div>

          {/* Comparison Table */}
          <Card className="overflow-hidden p-5">
            <CardHeader
              title="Algorithm Comparison Table"
              subtitle={`Averaged over ${benchmarkResult.runs} run(s) on identical ${benchmarkResult.distanceMethod.toUpperCase()} matrix`}
            />
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs uppercase text-slate-400 dark:border-white/10">
                    <th className="py-3 pr-4">Algorithm</th>
                    <th className="py-3 pr-4">Total Distance</th>
                    <th className="py-3 pr-4">Avg Runtime</th>
                    <th className="py-3 pr-4">Saving %</th>
                    <th className="py-3 pr-4">Optimal Gap</th>
                    <th className="py-3 text-right">Map</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-white/5">
                  {benchmarkResult.results.map((row) => (
                    <tr key={row.id} className={selectedAlgoId === row.id ? 'bg-primary/5' : ''}>
                      <td className="py-3 pr-4 font-medium text-slate-900 dark:text-white">
                        {row.name}
                        {row.id === benchmarkResult.shortestAlgorithm?.id && !row.skipped && (
                          <Badge variant="success" className="ml-2">Shortest</Badge>
                        )}
                        {row.id === benchmarkResult.fastestAlgorithm?.id && !row.skipped && (
                          <Badge variant="info" className="ml-2">Fastest</Badge>
                        )}
                      </td>
                      <td className="py-3 pr-4">
                        {row.skipped ? <span className="text-slate-400">—</span> : `${row.totalDistanceKm.toFixed(2)} km`}
                      </td>
                      <td className="py-3 pr-4">
                        {row.skipped ? <span className="text-slate-400">—</span> : `${row.runtimeMs.toFixed(4)} ms`}
                      </td>
                      <td className="py-3 pr-4">
                        {row.skipped ? '—' : `${row.savingPercent}%`}
                      </td>
                      <td className="py-3 pr-4">
                        {row.skipped ? (
                          <span className="text-xs text-slate-400">{row.skipReason}</span>
                        ) : row.optimalGapPercent === null ? (
                          <span className="text-xs text-slate-400">N/A</span>
                        ) : (
                          `${row.optimalGapPercent}%`
                        )}
                      </td>
                      <td className="py-3 text-right">
                        {!row.skipped && (
                          <Button
                            size="sm"
                            variant={selectedAlgoId === row.id ? 'primary' : 'secondary'}
                            onClick={() => setSelectedAlgoId(row.id)}
                          >
                            {selectedAlgoId === row.id ? 'Viewing' : 'View Route'}
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Charts */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <Card className="p-5">
              <CardHeader title="Total Distance Comparison (km)" subtitle="Lower is better" />
              <CardBody>
                <BarChart data={distanceChartData} height={240} format={(v) => `${v} km`} showValues />
              </CardBody>
            </Card>
            <Card className="p-5">
              <CardHeader title="Average Runtime Comparison (ms)" subtitle="Lower is faster" />
              <CardBody>
                <BarChart data={runtimeChartData} height={240} format={(v) => `${v} ms`} showValues />
              </CardBody>
            </Card>
          </div>

          {/* Map Visualization */}
          <Card className="p-5">
            <CardHeader
              title="Route Visualization"
              subtitle={`Showing route for: ${
                benchmarkResult.results.find((r) => r.id === selectedAlgoId)?.name || 'Selected Algorithm'
              }`}
            />
            <LiveMap
              center={{ lat: DEPOT.lat, lng: DEPOT.lng }}
              height={400}
              points={mapPoints}
              route={selectedRouteCoords}
            />
          </Card>
        </>
      )}
    </div>
  );
}
