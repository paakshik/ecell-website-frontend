import toast from "react-hot-toast";

/**
 * Show one shared toast when the backend cannot be reached.
 * The fixed toast id prevents a new toast on every failed poll.
 */
export function notifyNetworkError(error: unknown): void {
  const e = error as {
    response?: unknown;
    code?: string;
    message?: string;
  } | null;

  if (!e || e.response) return;
  if (e.code === "ERR_CANCELED") return;
  if (typeof e.message === "string" && e.message.includes("canceled")) return;

  toast.error("Cannot reach the server. Check that it is running.", {
    id: "backend-unreachable",
  });
}
