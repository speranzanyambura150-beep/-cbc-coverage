import { useEffect, useState } from "react";
import api from "../api";

const sevStyle = {
  high: "border-l-brick",
  medium: "border-l-amber",
  low: "border-l-gray-300",
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => api.get("/alerts/?resolved=false").then((r) => setAlerts(r.data.results || r.data));
  useEffect(() => { load(); }, []);

  const resolve = async (id) => {
    await api.patch(`/alerts/${id}/`, { resolved: true });
    load();
  };

  const regenerate = async () => {
    setBusy(true);
    await api.post("/alerts/regenerate/", {});
    await load();
    setBusy(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Alerts</h1>
          <p className="text-gray-500 mt-1">What needs attention, and what to do about it</p>
        </div>
        <button onClick={regenerate} disabled={busy}
          className="bg-forest text-white rounded-xl px-4 py-2 text-sm disabled:opacity-50">
          {busy ? "Regenerating..." : "Regenerate"}
        </button>
      </div>

      <div className="grid gap-3">
        {alerts.map((a) => (
          <div key={a.id} className={`bg-white rounded-2xl p-5 border border-gray-100 border-l-4 ${sevStyle[a.severity]}`}>
            <div className="flex justify-between items-start">
              <div className="flex-1">
                <div className="font-bold">{a.title}</div>
                <div className="text-gray-500 text-sm mt-0.5">{a.message}</div>

                {(a.recommendation || a.priority_sub_strands?.length > 0) && (
                  <div className="mt-3 bg-sand rounded-xl p-3">
                    {a.recommendation && (
                      <div className="text-sm"><span className="font-medium">Next step: </span>{a.recommendation}</div>
                    )}
                    {a.priority_sub_strands?.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 mt-2">
                        {a.priority_sub_strands.map((s, i) => (
                          <span key={i} className="text-xs px-2 py-0.5 rounded-full bg-white border border-gray-200">{s}</span>
                        ))}
                      </div>
                    )}
                    <div className="flex gap-4 text-xs text-gray-500 mt-2">
                      {a.teacher_name && <span>Responsible: {a.teacher_name}</span>}
                      {a.projected_finish && <span>Projected finish: {a.projected_finish}</span>}
                      {a.actual_percent != null && <span>{a.actual_percent}% vs {a.expected_percent}% expected</span>}
                    </div>
                  </div>
                )}
              </div>
              <button onClick={() => resolve(a.id)}
                className="text-sm text-forest font-medium ml-4 shrink-0">
                Resolve
              </button>
            </div>
          </div>
        ))}
        {alerts.length === 0 && <p className="text-gray-500">No open alerts.</p>}
      </div>
    </div>
  );
}
