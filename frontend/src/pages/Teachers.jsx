import { useEffect, useState } from "react";
import api from "../api";

export default function Teachers() {
  const [activity, setActivity] = useState([]);
  const [assignments, setAssignments] = useState([]);
  const [grades, setGrades] = useState([]);
  const [areas, setAreas] = useState([]);
  const [adding, setAdding] = useState(false);
  const [newT, setNewT] = useState({ first_name: "", last_name: "", email: "", username: "" });
  const [editing, setEditing] = useState(null);
  const [pick, setPick] = useState({ grade: "", area: "" });
  const [error, setError] = useState("");

  const load = () => {
    api.get("/reports/teacher-activity/").then((r) => setActivity(r.data));
    api.get("/assignments/").then((r) => setAssignments(r.data.results || r.data));
    api.get("/grades/").then((r) => setGrades(r.data.results || r.data));
    api.get("/learning-areas/").then((r) => setAreas(r.data.results || r.data));
  };
  useEffect(() => { load(); }, []);

  const addTeacher = async () => {
    setError("");
    try {
      await api.post("/users/", { ...newT, password: "password" });
      setNewT({ first_name: "", last_name: "", email: "", username: "" });
      setAdding(false);
      load();
    } catch (e) {
      setError("Could not add teacher. Username may be taken.");
    }
  };

  const deleteTeacher = async (tid, name) => {
    if (!confirm(`Delete ${name}? This will remove all their data and cannot be undone.`)) return;
    try {
      await api.delete(`/users/${tid}/`);
      load();
    } catch (e) {
      setError("Could not delete teacher.");
    }
  };

  const addAssignment = async (teacherId) => {
    setError("");
    if (!pick.grade || !pick.area) return;
    try {
      await api.post("/assignments/", {
        teacher: teacherId, grade: Number(pick.grade), learning_area: Number(pick.area),
      });
      setPick({ grade: "", area: "" });
      load();
    } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Could not assign.");
    }
  };

  const removeAssignment = async (id) => {
    await api.delete(`/assignments/${id}/`);
    load();
  };

  const teacherAssignments = (tid) => assignments.filter((a) => a.teacher === tid);

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-3xl font-serif font-bold text-forest">Teachers</h1>
          <p className="text-gray-500 mt-1">Assign learning areas (max 3 each) and monitor submissions</p>
        </div>
        <button onClick={() => setAdding((a) => !a)}
          className="bg-forest text-white rounded-xl px-4 py-2 text-sm">
          {adding ? "Cancel" : "Add teacher"}
        </button>
      </div>

      {error && <p className="text-brick text-sm mb-4">{error}</p>}

      {adding && (
        <div className="bg-white rounded-2xl p-5 border border-gray-100 mb-6 grid grid-cols-2 gap-3">
          <input className="rounded-xl border border-gray-200 px-3 py-2" placeholder="First name"
            value={newT.first_name} onChange={(e) => setNewT({ ...newT, first_name: e.target.value })} />
          <input className="rounded-xl border border-gray-200 px-3 py-2" placeholder="Last name"
            value={newT.last_name} onChange={(e) => setNewT({ ...newT, last_name: e.target.value })} />
          <input className="rounded-xl border border-gray-200 px-3 py-2" placeholder="Username"
            value={newT.username} onChange={(e) => setNewT({ ...newT, username: e.target.value })} />
          <input className="rounded-xl border border-gray-200 px-3 py-2" placeholder="Email"
            value={newT.email} onChange={(e) => setNewT({ ...newT, email: e.target.value })} />
          <div className="col-span-2 text-sm text-gray-500">Default password is "password".</div>
          <button onClick={addTeacher}
            className="bg-forest text-white rounded-xl px-4 py-2 text-sm w-fit">
            Create teacher
          </button>
        </div>
      )}

      <div className="grid gap-4">
        {activity.map((t) => (
          <div key={t.teacher_id} className="bg-white rounded-2xl p-5 border border-gray-100">
            <div className="flex justify-between items-start">
              <div>
                <div className="font-bold text-lg">{t.name}</div>
                <div className="text-gray-500 text-sm">{t.email}</div>
              </div>
              <div className="flex items-center gap-6">
                <div className="flex gap-8 text-sm text-right">
                  <div>
                    <div className="font-bold">{t.lessons}</div>
                    <div className="text-gray-500">Lessons</div>
                  </div>
                  <div>
                    <div className="font-bold">{t.schemes_submitted}/{t.schemes_total}</div>
                    <div className="text-gray-500">Schemes</div>
                  </div>
                  <div>
                    <div className={t.coverage >= 50 ? "text-amber font-bold" : "text-brick font-bold"}>
                      {t.coverage}%
                    </div>
                    <div className="text-gray-500">Coverage</div>
                  </div>
                </div>
                <button
                  onClick={() => deleteTeacher(t.teacher_id, t.name)}
                  className="text-brick text-sm font-medium border border-brick/30 rounded-xl px-3 py-1.5 hover:bg-brick/5">
                  🗑 Delete
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-gray-50">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-500">Assigned learning areas</span>
                <button
                  onClick={() => setEditing(editing === t.teacher_id ? null : t.teacher_id)}
                  className="text-sm text-forest font-medium">
                  {editing === t.teacher_id ? "Done" : "Edit"}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {teacherAssignments(t.teacher_id).map((a) => (
                  <span key={a.id}
                    className="text-sm px-3 py-1.5 rounded-full bg-forest text-white flex items-center gap-2">
                    {a.learning_area_name} · {a.grade_name}
                    {editing === t.teacher_id && (
                      <button onClick={() => removeAssignment(a.id)} className="opacity-80">×</button>
                    )}
                  </span>
                ))}
                {teacherAssignments(t.teacher_id).length === 0 && (
                  <span className="text-sm text-gray-400">None</span>
                )}
              </div>
              {editing === t.teacher_id && (
                <div className="flex gap-2 mt-3">
                  <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    value={pick.grade} onChange={(e) => setPick({ ...pick, grade: e.target.value })}>
                    <option value="">Grade...</option>
                    {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                  <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm"
                    value={pick.area} onChange={(e) => setPick({ ...pick, area: e.target.value })}>
                    <option value="">Learning area...</option>
                    {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <button onClick={() => addAssignment(t.teacher_id)}
                    className="bg-forest text-white rounded-xl px-4 py-2 text-sm">
                    Assign
                  </button>
                </div>
              )}
            </div>
          </div>
        ))}
        {activity.length === 0 && (
          <p className="text-gray-500">No teachers found.</p>
        )}
      </div>
    </div>
  );
}