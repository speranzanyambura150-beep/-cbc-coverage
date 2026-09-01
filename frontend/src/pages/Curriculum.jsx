import { useEffect, useState } from "react";
import api from "../api";

export default function Curriculum() {
  const [areas, setAreas] = useState([]);
  const [grades, setGrades] = useState([]);
  const [newArea, setNewArea] = useState({ name: "", code: "" });
  const [grade, setGrade] = useState("");
  const [area, setArea] = useState("");
  const [strands, setStrands] = useState([]);
  const [newStrand, setNewStrand] = useState("");
  const [error, setError] = useState("");

  const loadAreas = () => api.get("/learning-areas/").then((r) => setAreas(r.data.results || r.data));

  const loadStrands = async () => {
    if (grade && area) {
      const r = await api.get(`/strands/?grade=${grade}&learning_area=${area}`);
      setStrands(r.data.results || r.data);
    } else {
      setStrands([]);
    }
  };

  useEffect(() => {
    loadAreas();
    api.get("/grades/").then((r) => setGrades(r.data.results || r.data));
  }, []);
  useEffect(() => { loadStrands(); }, [grade, area]);

  const wrap = (fn) => async (...a) => {
    setError("");
    try { await fn(...a); } catch (e) {
      const d = e.response?.data;
      setError(d ? Object.values(d).flat().join(" ") : "Action failed.");
    }
  };

  const addArea = wrap(async () => {
    if (!newArea.name || !newArea.code) return;
    await api.post("/learning-areas/", newArea);
    setNewArea({ name: "", code: "" });
    loadAreas();
  });
  const deleteArea = wrap(async (id) => {
    if (!confirm("Delete this learning area and everything under it?")) return;
    await api.delete(`/learning-areas/${id}/`);
    if (String(id) === area) setArea("");
    loadAreas();
  });
  const addStrand = wrap(async () => {
    if (!newStrand) return;
    await api.post("/strands/", { learning_area: Number(area), grade: Number(grade), name: newStrand });
    setNewStrand("");
    await loadStrands();
  });
  const deleteStrand = wrap(async (id) => {
    if (!confirm("Delete this strand and everything under it?")) return;
    await api.delete(`/strands/${id}/`);
    await loadStrands();
  });
  const editStrand = wrap(async (id, name) => {
    await api.patch(`/strands/${id}/`, { name });
  });
  const addSubStrand = wrap(async (strandId, name) => {
    await api.post("/sub-strands/", { strand: strandId, name });
    await loadStrands();
  });
  const deleteSubStrand = wrap(async (id) => {
    await api.delete(`/sub-strands/${id}/`);
    await loadStrands();
  });
  const editSubStrand = wrap(async (id, name) => {
    await api.patch(`/sub-strands/${id}/`, { name });
  });
  const addOutcome = wrap(async (subId, description) => {
    await api.post("/outcomes/", { sub_strand: subId, description });
    await loadStrands();
  });
  const deleteOutcome = wrap(async (id) => {
    await api.delete(`/outcomes/${id}/`);
    await loadStrands();
  });
  const editOutcome = wrap(async (id, description) => {
    await api.patch(`/outcomes/${id}/`, { description });
  });

  return (
    <div className="max-w-4xl">
      <h1 className="text-3xl font-serif font-bold text-forest">Curriculum</h1>
      <p className="text-gray-500 mt-1 mb-6">Define learning areas, strands, sub-strands and outcomes</p>
      {error && <p className="text-brick text-sm mb-4">{error}</p>}

      <div className="bg-white rounded-2xl p-6 border border-gray-100 mb-6">
        <h2 className="font-serif text-xl font-bold mb-4">Learning areas</h2>
        <div className="flex flex-wrap gap-2 mb-4">
          {areas.map((a) => (
            <span key={a.id} className="text-sm px-3 py-1.5 rounded-full bg-sand flex items-center gap-2">
              {a.name} <span className="text-gray-400">({a.code})</span>
              <button onClick={() => deleteArea(a.id)} className="text-brick">x</button>
            </span>
          ))}
        </div>
        <div className="flex gap-2">
          <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm flex-1" placeholder="Name (e.g. Music)"
            value={newArea.name} onChange={(e) => setNewArea({ ...newArea, name: e.target.value })} />
          <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm w-28" placeholder="Code"
            value={newArea.code} onChange={(e) => setNewArea({ ...newArea, code: e.target.value })} />
          <button onClick={addArea} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Add area</button>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 border border-gray-100">
        <h2 className="font-serif text-xl font-bold mb-4">Strands and sub-strands</h2>
        <div className="flex gap-3 mb-5">
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={grade} onChange={(e) => setGrade(e.target.value)}>
            <option value="">Grade...</option>
            {grades.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
          </select>
          <select className="rounded-xl border border-gray-200 px-3 py-2 text-sm" value={area} onChange={(e) => setArea(e.target.value)}>
            <option value="">Learning area...</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
          </select>
        </div>

        {grade && area && (
          <>
            {strands.map((st) => (
              <StrandBlock key={st.id} strand={st}
                onDeleteStrand={deleteStrand}
                onEditStrand={editStrand}
                onAddSub={addSubStrand}
                onDeleteSub={deleteSubStrand}
                onEditSub={editSubStrand}
                onAddOutcome={addOutcome}
                onDeleteOutcome={deleteOutcome}
                onEditOutcome={editOutcome}
                reload={loadStrands} />
            ))}
            <div className="flex gap-2 mt-4">
              <input className="rounded-xl border border-gray-200 px-3 py-2 text-sm flex-1" placeholder="New strand name"
                value={newStrand} onChange={(e) => setNewStrand(e.target.value)} />
              <button onClick={addStrand} className="bg-forest text-white rounded-xl px-4 py-2 text-sm">Add strand</button>
            </div>
          </>
        )}
        {(!grade || !area) && <p className="text-gray-500 text-sm">Select a grade and learning area to edit strands.</p>}
      </div>
    </div>
  );
}

function StrandBlock({ strand, onDeleteStrand, onEditStrand, onAddSub, onDeleteSub, onEditSub, onAddOutcome, onDeleteOutcome, onEditOutcome, reload }) {
  const [sub, setSub] = useState("");
  const [editing, setEditing] = useState(false);
  const [strandName, setStrandName] = useState(strand.name);
  const [subNames, setSubNames] = useState({});
  const [outcomeTexts, setOutcomeTexts] = useState({});

  const startEdit = () => {
    setStrandName(strand.name);
    const sn = {};
    const ot = {};
    strand.sub_strands.forEach((ss) => {
      sn[ss.id] = ss.name;
      (ss.outcomes || []).forEach((o) => { ot[o.id] = o.description; });
    });
    setSubNames(sn);
    setOutcomeTexts(ot);
    setEditing(true);
  };

  const cancelEdit = () => setEditing(false);

  const saveAll = async () => {
    if (strandName.trim() && strandName !== strand.name) {
      await onEditStrand(strand.id, strandName.trim());
    }
    for (const ss of strand.sub_strands) {
      const newName = subNames[ss.id];
      if (newName && newName.trim() && newName !== ss.name) {
        await onEditSub(ss.id, newName.trim());
      }
      for (const o of ss.outcomes || []) {
        const newDesc = outcomeTexts[o.id];
        if (newDesc && newDesc.trim() && newDesc !== o.description) {
          await onEditOutcome(o.id, newDesc.trim());
        }
      }
    }
    setEditing(false);
    await reload();
  };

  return (
    <div className="border border-gray-100 rounded-xl p-4 mb-3">
      <div className="flex justify-between items-center mb-3">
        {editing ? (
          <input className="rounded-lg border border-forest px-3 py-1 text-sm flex-1 mr-2 font-medium"
            value={strandName} onChange={(e) => setStrandName(e.target.value)} autoFocus />
        ) : (
          <span className="font-medium">{strand.name}</span>
        )}
        <div className="flex gap-3 items-center shrink-0">
          {editing ? (
            <>
              <button onClick={saveAll} className="bg-forest text-white rounded-lg px-3 py-1 text-sm">Save all</button>
              <button onClick={cancelEdit} className="bg-gray-200 rounded-lg px-3 py-1 text-sm">Cancel</button>
            </>
          ) : (
            <>
              <button onClick={startEdit} className="text-blue-500 text-sm">Edit</button>
              <button onClick={() => onDeleteStrand(strand.id)} className="text-brick text-sm">Delete</button>
            </>
          )}
        </div>
      </div>

      <div className="pl-3 border-l-2 border-gray-100 space-y-3">
        {strand.sub_strands.map((ss) => (
          <SubStrandBlock key={ss.id} sub={ss}
            editing={editing}
            subName={subNames[ss.id] ?? ss.name}
            onSubNameChange={(v) => setSubNames((p) => ({ ...p, [ss.id]: v }))}
            outcomeTexts={outcomeTexts}
            onOutcomeTextChange={(id, v) => setOutcomeTexts((p) => ({ ...p, [id]: v }))}
            onDeleteSub={onDeleteSub}
            onAddOutcome={onAddOutcome}
            onDeleteOutcome={onDeleteOutcome} />
        ))}
        {!editing && (
          <div className="flex gap-2">
            <input className="rounded-lg border border-gray-200 px-3 py-1.5 text-sm flex-1" placeholder="New sub-strand"
              value={sub} onChange={(e) => setSub(e.target.value)} />
            <button onClick={() => { if (sub) { onAddSub(strand.id, sub); setSub(""); } }}
              className="bg-forest/10 text-forest rounded-lg px-3 py-1.5 text-sm">Add</button>
          </div>
        )}
      </div>
    </div>
  );
}

function SubStrandBlock({ sub, editing, subName, onSubNameChange, outcomeTexts, onOutcomeTextChange, onDeleteSub, onAddOutcome, onDeleteOutcome }) {
  const [out, setOut] = useState("");

  return (
    <div>
      <div className="flex justify-between items-center">
        {editing ? (
          <input className="rounded-lg border border-blue-400 px-2 py-1 text-sm flex-1 mr-2"
            value={subName} onChange={(e) => onSubNameChange(e.target.value)} />
        ) : (
          <span className="text-sm font-medium">{sub.name}</span>
        )}
        {!editing && (
          <div className="flex gap-2 items-center shrink-0">
            <button onClick={() => onDeleteSub(sub.id)} className="text-brick text-xs">Delete</button>
          </div>
        )}
      </div>

      <div className="pl-3 mt-1 space-y-1">
        {(sub.outcomes || []).map((o) => (
          <OutcomeBlock key={o.id} outcome={o}
            editing={editing}
            text={outcomeTexts[o.id] ?? o.description}
            onTextChange={(v) => onOutcomeTextChange(o.id, v)}
            onDeleteOutcome={onDeleteOutcome} />
        ))}
        {!editing && (
          <div className="flex gap-2 pt-1">
            <input className="rounded-lg border border-gray-200 px-2 py-1 text-xs flex-1" placeholder="New outcome"
              value={out} onChange={(e) => setOut(e.target.value)} />
            <button onClick={() => { if (out) { onAddOutcome(sub.id, out); setOut(""); } }}
              className="text-forest text-xs px-2">Add outcome</button>
          </div>
        )}
      </div>
    </div>
  );
}

function OutcomeBlock({ outcome, editing, text, onTextChange, onDeleteOutcome }) {
  return (
    <div className="flex justify-between items-start text-xs text-gray-600 gap-2">
      {editing ? (
        <input className="rounded border border-blue-400 px-2 py-1 text-xs flex-1"
          value={text} onChange={(e) => onTextChange(e.target.value)} />
      ) : (
        <>
          <span>- {outcome.description}</span>
          <div className="flex gap-2 shrink-0">
            <button onClick={() => onDeleteOutcome(outcome.id)} className="text-brick">x</button>
          </div>
        </>
      )}
    </div>
  );
}