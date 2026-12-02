import { AlertTriangle, Check, QrCode } from "../../../../../../shared/icons";

interface TransferStatusProps {
  message: string;
  type?: "success" | "error" | "info";
}

const look = {
  success: { className: "bg-[var(--in-soft)] text-[var(--in)]", icon: Check },
  error: { className: "shake bg-[var(--out-soft)] text-[var(--out)]", icon: AlertTriangle },
  info: { className: "bg-[var(--soft-surface)] text-[var(--text)]", icon: QrCode },
};

export default function TransferStatus({
  message,
  type = "info",
}: TransferStatusProps) {
  if (!message) return null;

  const { className, icon: Icon } = look[type];

  return (
    <p
      key={message}
      role="status"
      aria-live="polite"
      className={`swap-in flex items-center gap-3 rounded-2xl p-4 text-[15px] font-semibold ${className}`}
    >
      <Icon size={20} />
      <span>{message}</span>
    </p>
  );
}
