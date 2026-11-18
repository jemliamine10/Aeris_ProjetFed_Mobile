import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import { Modal, StyleSheet, View } from "react-native";

/** Web: inside the phone frame, sheets portal into the frame's overlay layer so they stay on the "screen". */
export function OverlayHost({ visible, onRequestClose, children }: { visible: boolean; onRequestClose: () => void; children: ReactNode }) {
  const host = typeof document !== "undefined" ? document.getElementById("aeris-phone-overlay") : null;
  if (!host) return <Modal visible={visible} transparent animationType="none" onRequestClose={onRequestClose}>{children}</Modal>;
  if (!visible) return null;
  return createPortal(<View style={[StyleSheet.absoluteFill, { pointerEvents: "auto" }]}>{children}</View>, host);
}
