import type { ReactNode } from "react";
import { Modal } from "react-native";

/** Native: sheets render in a transparent modal above the navigator (and the tab bar). */
export function OverlayHost({ visible, onRequestClose, children }: { visible: boolean; onRequestClose: () => void; children: ReactNode }) {
  return <Modal visible={visible} transparent animationType="none" onRequestClose={onRequestClose} statusBarTranslucent>{children}</Modal>;
}
