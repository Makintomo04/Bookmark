import { useState } from "react";
import { router } from "expo-router";
import { ProviderButtons, useProviders } from "@/components/auth/ProviderButtons";
import { QuietLink } from "@/components/auth/QuietLink";
import { Terms } from "@/components/auth/Terms";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";

// The ways to make an account at the foot of a SaveSheet, and the way past for someone who has one.
export function WaysIn() {
  const { any } = useProviders();
  const [problem, setProblem] = useState<string | null>(null);
  return (
    <>
      {problem && <Notice tone="error" message={problem} />}
      <ProviderButtons lead onError={setProblem}>
        <Button title="Continue with email" size="lg" variant={any ? "outline" : "inverse"} onPress={() => router.push("/register")} />
      </ProviderButtons>
      <QuietLink title="I have an account" onPress={() => router.push("/sign-in")} />
      <Terms />
    </>
  );
}
