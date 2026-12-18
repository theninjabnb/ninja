"use client";

export function PrintButton() {
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={() => print()}>
      Print or save as PDF
    </button>
  );
}
