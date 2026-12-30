"use client";

import type { Dispatch, SetStateAction } from "react";
import { X } from "lucide-react";
import {
  DEPT_OPTIONS,
  POSITIONS,
  inputClass,
  type MemberForm,
  type TeamMember,
} from "./teamUtils";

type DrawerState = { mode: "add" } | { mode: "edit"; member: TeamMember };

interface MemberDrawerProps {
  drawer: DrawerState;
  form: MemberForm;
  setForm: Dispatch<SetStateAction<MemberForm>>;
  saving: boolean;
  selectedTeamName: string;
  onClose: () => void;
  onSubmit: () => void;
}

export default function MemberDrawer({
  drawer,
  form,
  setForm,
  saving,
  selectedTeamName,
  onClose,
  onSubmit,
}: MemberDrawerProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-sm"
      onClick={() => {
        if (!saving) onClose();
      }}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex h-full w-full max-w-md flex-col overflow-y-auto border-l border-slate-200 bg-white p-6 shadow-xl"
      >
        <div className="mb-6 flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
          <div>
            <p className="text-xs font-medium text-blue-600">Team roster</p>
            <h2 className="mt-1 text-lg font-bold text-slate-900">
              {drawer.mode === "add" ? "Add member" : "Edit member"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {drawer.mode === "add"
                ? `Adds to ${selectedTeamName || "your team"}`
                : `Editing ${drawer.member.name}`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg border border-slate-200 bg-slate-50 p-1.5 text-slate-500 transition-colors hover:text-slate-900"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-4">
          <div>
            <label
              htmlFor="member-name"
              className="mb-1.5 block text-xs font-medium text-slate-500"
            >
              Name
            </label>
            <input
              id="member-name"
              className={inputClass}
              value={form.name}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, name: e.target.value }))
              }
              placeholder="Full name"
            />
          </div>

          <div>
            <label
              htmlFor="member-email"
              className="mb-1.5 block text-xs font-medium text-slate-500"
            >
              Email
            </label>
            <input
              id="member-email"
              type="email"
              className={inputClass}
              value={form.email}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, email: e.target.value }))
              }
              placeholder="name@example.com"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="member-phone"
                className="mb-1.5 block text-xs font-medium text-slate-500"
              >
                Phone
              </label>
              <input
                id="member-phone"
                className={inputClass}
                value={form.phone}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="10 digit number"
              />
            </div>
            <div>
              <label
                htmlFor="member-scholar"
                className="mb-1.5 block text-xs font-medium text-slate-500"
              >
                Scholar ID
              </label>
              <input
                id="member-scholar"
                className={inputClass}
                value={form.scholarId}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    scholarId: e.target.value,
                  }))
                }
                placeholder="Scholar ID"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label
                htmlFor="member-department"
                className="mb-1.5 block text-xs font-medium text-slate-500"
              >
                Department
              </label>
              <select
                id="member-department"
                className={inputClass}
                value={form.department}
                onChange={(e) =>
                  setForm((prev) => ({
                    ...prev,
                    department: e.target.value,
                  }))
                }
              >
                <option value="" className="bg-white">
                  Not set
                </option>
                {DEPT_OPTIONS.map((dept) => (
                  <option
                    key={dept.value}
                    value={dept.value}
                    className="bg-white"
                  >
                    {dept.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label
                htmlFor="member-year"
                className="mb-1.5 block text-xs font-medium text-slate-500"
              >
                Year
              </label>
              <input
                id="member-year"
                className={inputClass}
                value={form.year}
                onChange={(e) =>
                  setForm((prev) => ({ ...prev, year: e.target.value }))
                }
                placeholder="2nd Year"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="member-position"
              className="mb-1.5 block text-xs font-medium text-slate-500"
            >
              Position
            </label>
            <select
              id="member-position"
              className={inputClass}
              value={form.position}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, position: e.target.value }))
              }
            >
              <option value="" className="bg-white">
                Not set
              </option>
              {POSITIONS.map((pos) => (
                <option key={pos} value={pos} className="bg-white">
                  {pos}
                </option>
              ))}
            </select>
          </div>

          {drawer.mode === "add" && (
            <p className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs text-slate-500">
              A welcome email is sent after the member is added.
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
          <button
            type="button"
            disabled={saving}
            onClick={onClose}
            className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-medium text-slate-700 transition-colors hover:border-slate-300 hover:text-slate-900 disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={onSubmit}
            className="rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving
              ? "Saving..."
              : drawer.mode === "add"
                ? "Add member"
                : "Save changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
