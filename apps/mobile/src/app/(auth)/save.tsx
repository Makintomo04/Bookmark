import { router } from "expo-router";
import { placeLine } from "@bookmark/shared/heldPlace";
import { SaveSheet } from "@/components/auth/SaveSheet";
import { WaysIn } from "@/components/auth/WaysIn";
import { useStart } from "@/lib/start";

// "Save your place": the account comes last, once there's something to keep.
export default function Save() {
  const held = useStart((s) => s.held);
  return (
    <SaveSheet
      book={held?.book ?? null}
      slip={held ? { title: placeLine(held), note: "Only on this phone", onPress: () => router.navigate("/place") } : undefined}
      onBack={() => (router.canGoBack() ? router.back() : router.replace("/"))}
      title={held ? "Save your place" : "Start your shelf"}
      lede={held ? "Make a free account and it’s here whenever you open the book again." : "Make a free account, then we’ll help you find the next one."}
    >
      <WaysIn />
    </SaveSheet>
  );
}
