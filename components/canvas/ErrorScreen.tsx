import { BrowserChrome } from "@/components/canvas/BrowserChrome";
import { colors } from "@/lib/colors";

/** Shown instead of the canvas if it throws. */
export function ErrorScreen({ onRetry }: { onRetry: () => void }) {
  return (
    <div style={{ width: "100vw", height: "100vh" }}>
      <BrowserChrome>
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            fontFamily: "'Loranthus', sans-serif",
            gap: 16,
          }}
        >
          <div style={{ fontSize: 48 }}>Oops!</div>
          <div style={{ fontSize: 18, opacity: 0.7 }}>
            Something broke. Let&apos;s try that again.
          </div>
          <button
            onClick={onRetry}
            style={{
              marginTop: 16,
              padding: "10px 28px",
              fontSize: 16,
              fontFamily: "'Loranthus', sans-serif",
              background: "none",
              border: `1.5px solid ${colors.ink}`,
              borderRadius: 6,
              cursor: "pointer",
            }}
          >
            Retry
          </button>
        </div>
      </BrowserChrome>
    </div>
  );
}
