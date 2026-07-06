import { useEffect, useState } from "react";
import api from "../api";

export default function MyTeaching() {
  const [data, setData] = useState(null);

  useEffect(() => {
    api.get("/terms/").then((r) => {
      const terms = r.data.results || r.data;
      const term = terms[0];
      const q = term ? `?term=${term.id}` : "";
      api.get(`/teacher/dashboard/${q}`).then((res) => setData(res.data));
    });
  }, []);

  return (
    <div>
      <h1 className="text-3xl font-serif font-bold text-forest">My teaching</h1>
      <p className="text-gray-500 mt-1 mb-6">{data?.name} · assigned learning areas</p>

      <div className="grid gap-4">
        {(data?.assignments || []).map((a) => (
          <div key={a.assignment_id} className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-lg">{a.learning_area}</div>
                <div className="text-gray-500">{a.grade}</div>
              </div>
              <div className="text-right">
                <div className="text-2xl font-serif font-bold">{a.percent}%</div>
                <div className="text-gray-500 text-sm">{a.covered_count}/{a.total_count} sub-strands</div>
              </div>
            </div>
            <div className="h-2 bg-gray-100 rounded-full mt-4 overflow-hidden">
              <div className="h-full bg-forest" style={{ width: `${a.percent}%` }} />
            </div>
            <div className="flex gap-6 text-sm text-gray-500 mt-3">
              <span>{a.lessons} lessons</span>
              <span className="capitalize">{a.scheme_status === "none" ? "No scheme" : `Scheme ${a.scheme_status}`}</span>
            </div>
          </div>
        ))}
        {data && data.assignments.length === 0 && (
          <p className="text-gray-500">No learning areas assigned yet.</p>
        )}
      </div>
    </div>
  );
}
