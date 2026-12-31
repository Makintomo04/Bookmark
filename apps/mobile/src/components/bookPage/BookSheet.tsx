import { useState, type ReactNode } from "react";
import { ActivityIndicator, Pressable, StyleSheet, View } from "react-native";
import { router } from "expo-router";
import useSWR from "swr";
import { Check, Circle, ListPlus, Lock, Send, UsersRound } from "lucide-react-native";
import { readerName } from "@bookmark/shared/profile";
import { RECOMMEND_MAX_FRIENDS, RECOMMEND_MESSAGE_MAX, type RecommendFriend } from "@bookmark/shared/recommendRules";
import { sameBook } from "@bookmark/shared/workKey";
import { Avatar } from "@/components/profile/Avatar";
import { Button } from "@/components/ui/Button";
import { Chip } from "@/components/ui/Chip";
import { ListGroup, ListRow } from "@/components/ui/ListGroup";
import { Notice } from "@/components/ui/Notice";
import { Sheet } from "@/components/ui/Sheet";
import { Text } from "@/components/ui/Text";
import { TextField } from "@/components/ui/TextField";
import { ApiError, api } from "@/lib/api";
import type { BookPage } from "@/lib/bookPage";
import { addBook, type QuickShelf, type ShelfCopy } from "@/lib/discover";
import { useTheme } from "@/lib/theme";

export type SheetKind = "menu" | "shelf" | "send" | "list" | "details" | "report";

const TITLE: Record<SheetKind, string> = {
  menu: "This book",
  shelf: "Choose a shelf",
  send: "Send to a friend",
  list: "Add to a list",
  details: "Editions and details",
  report: "Report a problem",
};

// Everything a book's page opens from the bottom. One sheet whose contents change, since a phone can't reliably open
// one sheet while another is closing.
export function BookSheet({ kind, page, onKind, onClose, onShelf, onStartCircle }: {
  kind: SheetKind;
  page: BookPage;
  onKind: (kind: SheetKind) => void;
  onClose: () => void;
  onShelf: (shelf: QuickShelf) => void;
  onStartCircle: () => void;
}) {
  const go = (then: () => void) => () => { onClose(); then(); };
  const body: Record<SheetKind, () => ReactNode> = {
    menu: () => (
      <ListGroup>
        <ListRow icon={Send} label="Send to a friend" onPress={() => onKind("send")} />
        <ListRow icon={ListPlus} label="Add to a list" onPress={() => onKind("list")} />
        <ListRow icon={UsersRound} label="Start a reading circle" onPress={go(onStartCircle)} />
      </ListGroup>
    ),
    shelf: () => <Shelves book={page.book} copy={page.copy} onShelf={onShelf} onClose={onClose} />,
    send: () => <SendToFriend bookKey={page.key} />,
    list: () => <AddToList page={page} />,
    details: () => <Details page={page} />,
    report: () => <Report page={page} />,
  };
  return <Sheet title={TITLE[kind]} onClose={onClose}>{body[kind]()}</Sheet>;
}

interface ShelvesProps {
  book: Parameters<typeof addBook>[0];
  copy: ShelfCopy;
  onShelf: (shelf: QuickShelf) => void;
  onClose: () => void;
}

// The shelves behind the chevron on ShelfAction, for a screen that isn't the book's own page.
export const ShelfSheet = (props: ShelvesProps) => <Sheet title={TITLE.shelf} onClose={props.onClose}><Shelves {...props} /></Sheet>;

function Shelves({ book, copy, onShelf, onClose }: ShelvesProps) {
  const go = (then: () => void) => () => { onClose(); then(); };
  return copy ? (
    <ListGroup>
      <ListRow label="Reading" chevron={false} onPress={go(() => onShelf("STARTED"))} />
      <ListRow label="Will not read" chevron={false} onPress={go(() => onShelf("NOT_INTERESTED"))} />
      <ListRow label="Already partway through? Set your page" onPress={go(() => router.push(`/book/${copy.bookId}`))} />
    </ListGroup>
  ) : (
    <ListGroup>
      <ListRow label="Want to read" chevron={false} onPress={go(() => onShelf("NOT_STARTED"))} />
      <ListRow label="Reading" chevron={false} onPress={go(() => onShelf("STARTED"))} />
      <ListRow label="Finished" accessibilityHint="Asks for your rating" onPress={go(() => addBook(book, "COMPLETED"))} />
      <ListRow label="Audiobook, or partway through" onPress={go(() => addBook(book, "STARTED"))} />
    </ListGroup>
  );
}

const messageOf = (e: unknown, fallback: string) => (e instanceof ApiError ? e.message : fallback);

function SendToFriend({ bookKey }: { bookKey: string }) {
  const { colors } = useTheme();
  const path = `/api/book-pages/${encodeURIComponent(bookKey)}/recommend`;
  const { data, error: failed } = useSWR<{ friends: RecommendFriend[] }>(path);
  const [picked, setPicked] = useState<string[]>([]);
  const [message, setMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  if (sent !== null) return <Notice message={sent > 0 ? `Sent to ${sent} ${sent === 1 ? "friend" : "friends"}.` : "You've already sent them this one."} />;
  if (failed) return <Notice tone="error" message="We couldn't load your friends. Check your connection." />;
  if (!data) return <ActivityIndicator color={colors.mutedForeground} />;
  if (data.friends.length === 0) return <Text variant="muted">You can send books to friends who follow you back. Once someone you follow follows you too, they{"’"}ll show up here.</Text>;

  const toggle = (username: string) => setPicked((p) => (p.includes(username) ? p.filter((u) => u !== username) : p.length < RECOMMEND_MAX_FRIENDS ? [...p, username] : p));
  const send = async () => {
    setSending(true);
    setError(null);
    try {
      const result = await api.post<{ sent: number }>(path, { usernames: picked, message: message.trim() || undefined });
      setSent(result.sent);
    } catch (e) {
      setError(messageOf(e, "Couldn't send that book. Try again."));
    } finally {
      setSending(false);
    }
  };
  return (
    <View style={{ gap: 16 }}>
      <View>
        {data.friends.map((f) => {
          const on = picked.includes(f.username);
          return (
            <Pressable key={f.username} accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`${readerName(f)}${f.hasBook ? ", already has it" : ""}`} onPress={() => toggle(f.username)} style={styles.friend}>
              <Avatar image={f.image} name={f.username} colour={f.favColour} size={36} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1}>{readerName(f)}</Text>
                {f.hasBook && <Text variant="small">Already has it</Text>}
              </View>
              {on ? <Check size={20} color={colors.foreground} /> : <Circle size={20} color={colors.input} />}
            </Pressable>
          );
        })}
      </View>
      <TextField label="Note" labelNote="optional" value={message} onChangeText={(t) => setMessage(t.slice(0, RECOMMEND_MESSAGE_MAX))} placeholder="Why they'd like it" multiline textAlignVertical="top" style={{ minHeight: 80, paddingTop: 12 }} />
      {error && <Notice tone="error" message={error} />}
      <Button title="Send" variant="inverse" loading={sending} disabled={picked.length === 0} onPress={send} />
    </View>
  );
}

type MyList = { id: string; title: string; visibility: string; items: { workKey: string | null; title: string; author: string }[] };

function AddToList({ page }: { page: BookPage }) {
  const { colors } = useTheme();
  const { data: lists, error: failed, mutate } = useSWR<MyList[]>("/api/lists/mine");
  const [adding, setAdding] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  if (failed) return <Notice tone="error" message="We couldn't load your lists. Check your connection." />;
  if (!lists) return <ActivityIndicator color={colors.mutedForeground} />;
  if (lists.length === 0) return <Text variant="muted">You don{"’"}t have any lists yet.</Text>;

  const add = async (list: MyList) => {
    setAdding(list.id);
    setError(null);
    try {
      const { workKey, title, author, coverUrl, pages } = page.book;
      await api.post(`/api/lists/${list.id}/items`, { workKey, title, author, coverUrl, pages });
      await mutate();
    } catch (e) {
      setError(messageOf(e, "Couldn't add to that list. Try again."));
    } finally {
      setAdding(null);
    }
  };
  return (
    <View style={{ gap: 12 }}>
      {error && <Notice tone="error" message={error} />}
      <View>
        {lists.map((list) => {
          const on = list.items.some((item) => sameBook(item, page.book));
          return (
            <Pressable key={list.id} accessibilityRole="button" accessibilityLabel={`${list.title}${list.visibility === "PRIVATE" ? ", private" : ""}${on ? ", it's on this list" : ""}`} accessibilityState={{ disabled: on || !!adding }} disabled={on || !!adding} onPress={() => add(list)} style={styles.friend}>
              <Text numberOfLines={1} style={{ flex: 1 }}>{list.title}</Text>
              {list.visibility === "PRIVATE" && <Lock size={14} color={colors.mutedForeground} />}
              {adding === list.id ? <ActivityIndicator color={colors.mutedForeground} /> : on ? <Text variant="muted">Added</Text> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

function Details({ page }: { page: BookPage }) {
  const facts = [
    page.published && [page.published.label, page.published.value],
    page.book.pages ? ["Pages", page.book.pages.toLocaleString("en-GB")] : null,
    page.editionCount ? ["Editions", page.editionCount.toLocaleString("en-GB")] : null,
  ].filter((f): f is string[] => !!f);
  if (facts.length === 0) return <Text variant="muted">We don{"’"}t know much about this one yet.</Text>;
  return (
    <View style={{ gap: 12 }}>
      {facts.map(([label, value]) => (
        <View key={label} accessible style={styles.fact}>
          <Text variant="muted" style={{ flex: 1 }}>{label}</Text>
          <Text>{value}</Text>
        </View>
      ))}
    </View>
  );
}

// The reasons the server takes (apps/web/lib/staffReports.ts BOOK_REPORT_REASONS) and the longest note.
const REASONS = [["cover", "Wrong or missing cover"], ["details", "Wrong title, author or pages"], ["series", "Wrong or missing series"], ["other", "Something else"]] as const;
const NOTE_MAX = 500;

function Report({ page }: { page: BookPage }) {
  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (sent) return <Notice message="Thanks. A librarian will take a look." />;
  const send = async () => {
    setSending(true);
    setError(null);
    try {
      await api.post("/api/books/report", { ...(page.workId ? { workId: page.workId } : { workKey: page.book.workKey }), reason, note: note.trim() || undefined });
      setSent(true);
    } catch (e) {
      setError(messageOf(e, "Couldn't send that. Try again."));
    } finally {
      setSending(false);
    }
  };
  return (
    <View style={{ gap: 16 }}>
      <View style={styles.reasons}>{REASONS.map(([value, label]) => <Chip key={value} label={label} selected={reason === value} onPress={() => setReason(value)} />)}</View>
      <TextField label="What should it say?" labelNote="optional" value={note} onChangeText={(t) => setNote(t.slice(0, NOTE_MAX))} multiline textAlignVertical="top" style={{ minHeight: 80, paddingTop: 12 }} />
      {error && <Notice tone="error" message={error} />}
      <Button title="Send report" variant="inverse" loading={sending} disabled={!reason} onPress={send} />
    </View>
  );
}

const styles = StyleSheet.create({
  friend: { flexDirection: "row", alignItems: "center", gap: 12, minHeight: 52 },
  fact: { flexDirection: "row", alignItems: "baseline", gap: 16 },
  reasons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
});
