import { StyleSheet, View } from "react-native";
import { formatMinutes, toClock, type ProgressUnit } from "@bookmark/shared/progress";
import { Button } from "@/components/ui/Button";
import { TextField } from "@/components/ui/TextField";

export const LENGTH_QUESTION: Record<ProgressUnit, string> = {
  PAGES: "How many pages does your copy have?",
  MINUTES: "How long does your audiobook run?",
};

// In a reading circle: how long is your own copy? (the web's CopyLengthHint and its field). The length we'd have
// guessed is offered rather than filled in, so a different edition isn't waved through.
export function CopyLength({ unit, listed, value, onChange, onUsePercent, disabled, error }: {
  unit: ProgressUnit;
  listed: number;
  value: string;
  onChange: (value: string) => void;
  onUsePercent?: () => void;
  disabled?: boolean;
  error?: string | null;
}) {
  const onMinutes = unit === "MINUTES";
  return (
    <View style={{ gap: 4 }}>
      <TextField
        label={LENGTH_QUESTION[unit]}
        value={value}
        onChangeText={onChange}
        placeholder={onMinutes ? "h:mm" : "Pages"}
        keyboardType={onMinutes ? "numbers-and-punctuation" : "number-pad"}
        editable={!disabled}
        error={error}
        hint={"Editions differ, and your circle’s comments open by how far through yours you are."}
      />
      <View style={styles.links}>
        <Button variant="ghost" title={`It’s ${onMinutes ? formatMinutes(listed) : `${listed} pages`}`} disabled={disabled} onPress={() => onChange(onMinutes ? toClock(listed) : String(listed))} />
        {onUsePercent && <Button variant="ghost" title="Use percent instead" disabled={disabled} onPress={onUsePercent} />}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({ links: { flexDirection: "row", flexWrap: "wrap", gap: 12 } });
