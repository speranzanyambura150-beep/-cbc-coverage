import { Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../store";

/**
 * Wraps every page while the super admin has a school open.
 * Shows which school they are inside and a way back to "All schools".
 */
export default function OpenedSchoolFrame() {
  const school = useAuth((s) => s.school);
  const closeSchool = useAuth((s) => s.closeSchool);
  const navigate = useNavigate();

  const back = () => {
    closeSchool();
    navigate("/");
  };

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#e0a82e]/50 bg-[#e0a82e]/15 px-4 py-3 text-sm text-[#5b4410]">
        <span>
          Viewing <strong className="font-semibold">{school?.name}</strong> as platform administrator
        </span>
        <button
          type="button"
          onClick={back}
          className="rounded-lg bg-white px-3 py-1.5 font-semibold text-[#3a5a40] shadow-sm hover:bg-[#f4f2ec]"
        >
          ← All schools
        </button>
      </div>
      <Outlet />
    </>
  );
}
