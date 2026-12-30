import { create } from "zustand";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { inAppPath } from "@bookmark/shared/appPaths";
import { readHeld, type HeldPlace } from "@bookmark/shared/heldPlace";

// What a reader did before they had an account, kept on the phone so it survives leaving for the confirmation
// email: the book they picked and their place in it ((auth)/pick and place), and the link that opened the app, if
// it was an invite or a shared page. Once they're in, app/(app)/_layout.tsx opens both, and the place goes on
// their shelf (app/(app)/kept.tsx).

const KEY = "bookmark.start";

interface StartState {
  held: HeldPlace | null;
  // Where the link that brought them leads, as inAppPath lets it through.
  invite: string | null;
  // They've just finished signing up, so what comes next can speak to someone new. Not kept on the phone.
  isNew: boolean;
}

export const useStart = create<StartState>(() => ({ held: null, invite: null, isNew: false }));

const save = () => {
  const { held, invite } = useStart.getState();
  void (held || invite ? AsyncStorage.setItem(KEY, JSON.stringify({ held, invite })) : AsyncStorage.removeItem(KEY)).catch(() => {});
};

export const setHeld = (held: HeldPlace | null) => {
  useStart.setState({ held });
  save();
};

export const setInvite = (invite: string | null) => {
  useStart.setState({ invite });
  save();
};

export const clearStart = () => {
  useStart.setState({ held: null, invite: null, isNew: false });
  save();
};

// Before anything's shown (auth.ts restore), so the first screen already knows.
export async function loadStart() {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    if (!raw) return;
    const kept = JSON.parse(raw) as { held?: unknown; invite?: unknown };
    useStart.setState({ held: readHeld(kept.held), invite: inAppPath(kept.invite) });
  } catch {
    // Nothing kept, then.
  }
}
