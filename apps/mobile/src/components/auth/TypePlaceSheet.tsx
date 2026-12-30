import { useEffect, useRef, useState } from "react";
import { StyleSheet, View, type TextInputInstance } from "react-native";
import { placeAtPage, typedPlaceProblem, type HeldPlace } from "@bookmark/shared/heldPlace";
import { Button } from "@/components/ui/Button";
import { Sheet } from "@/components/ui/Sheet";
import { TextField } from "@/components/ui/TextField";

const digits = (text: string) => text.replace(/\D/g, "").slice(0, 5);

// For the exact page, which a ribbon can't be pulled to, and for a copy that's longer or shorter than the
// catalogue thinks.
export function TypePlaceSheet({ held, onDone, onClose }: { held: HeldPlace; onDone: (held: HeldPlace) => void; onClose: () => void }) {
  // What's there now shows as the placeholder and stands if it's left blank. Not as text selected on focus: on
  // Android that swallows the first digit typed (147 became 47).
  const now = { page: held.page === null ? "" : String(held.page), pages: held.pages === null ? "" : String(held.pages) };
  const [typed, setTyped] = useState({ page: "", pages: "" });
  const [wrong, setWrong] = useState<{ page?: string; pages?: string }>({});
  // Once the sheet is up: Android gives a field focused any sooner no keyboard.
  const first = useRef<TextInputInstance>(null);
  useEffect(() => {
    const opened = setTimeout(() => first.current?.focus(), 350);
    return () => clearTimeout(opened);
  }, []);
  const done = () => {
    const page = typed.page || now.page;
    const pages = typed.pages || now.pages;
    const problem = typedPlaceProblem(page, pages);
    setWrong(problem);
    if (!problem.page && !problem.pages) onDone(placeAtPage(held, Number(page), Number(pages)));
  };
  return (
    <Sheet title="Your page" onClose={onClose}>
      <View style={styles.form}>
        <View style={styles.pair}>
          <View style={styles.half}>
            <TextField ref={first} label="Page" value={typed.page} placeholder={now.page} onChangeText={(t) => { setTyped((was) => ({ ...was, page: digits(t) })); setWrong({}); }} keyboardType="number-pad" returnKeyType="done" onSubmitEditing={done} error={wrong.page} />
          </View>
          <View style={styles.half}>
            <TextField label="Pages in your copy" value={typed.pages} placeholder={now.pages} onChangeText={(t) => { setTyped((was) => ({ ...was, pages: digits(t) })); setWrong({}); }} keyboardType="number-pad" returnKeyType="done" onSubmitEditing={done} error={wrong.pages} />
          </View>
        </View>
        <Button title="Move the ribbon" variant="inverse" size="lg" onPress={done} />
      </View>
    </Sheet>
  );
}

const styles = StyleSheet.create({
  form: { gap: 16, paddingBottom: 4 },
  pair: { flexDirection: "row", gap: 12 },
  half: { flex: 1 },
});
