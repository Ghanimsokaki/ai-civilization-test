"use client";
import { RotateCcw, Download, Sprout } from "lucide-react";

export default function WorldError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  function downloadBackup() {
    const saved = localStorage.getItem("synthesis-world");
    if (!saved) return;
    const url = URL.createObjectURL(
      new Blob([saved], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "synthesis-recovery.json";
    link.click();
    URL.revokeObjectURL(url);
  }
  return (
    <main className="recovery-page">
      <section>
        <span className="recovery-icon">
          <Sprout size={29} />
        </span>
        <span className="eyebrow">A LITTLE PAUSE, NOT THE END</span>
        <h1>Your world took an unexpected turn.</h1>
        <p>
          Something interrupted the view. Your saved world has not been erased.
          Try opening it again, or download your last saved copy for
          safekeeping.
        </p>
        <div>
          <button className="button primary" onClick={reset}>
            <RotateCcw size={15} /> Try again
          </button>
          <button className="button secondary" onClick={downloadBackup}>
            <Download size={15} /> Download saved world
          </button>
        </div>
        <a href="/">Back to Synthesis</a>
      </section>
    </main>
  );
}
