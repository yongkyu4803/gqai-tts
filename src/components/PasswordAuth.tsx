"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GQAIIcon } from "@/components/ui/gqai-icon";
import { InlineError } from "@/components/ui/inline-error";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface PasswordAuthProps {
  onAuthenticated: () => void;
}

export default function PasswordAuth({ onAuthenticated }: PasswordAuthProps) {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isLoading || !password) return;
    setError("");
    setIsLoading(true);

    try {
      const response = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });

      if (response.ok) {
        onAuthenticated();
      } else {
        const data = await response.json();
        setError(data.error || "비밀번호가 올바르지 않습니다.");
      }
    } catch {
      setError("로그인 중 오류가 발생했습니다. 다시 시도해 주세요.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <main className="gqai-container grid flex-1 place-items-center py-14">
      <Card className="w-full max-w-md space-y-6 p-6 sm:p-8">
        <div className="space-y-3">
          <div className="grid size-10 place-items-center rounded-panel border border-border-soft bg-muted">
            <GQAIIcon name="status-lock" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[28px] leading-tight font-medium tracking-tight">한국어 TTS</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">비밀번호를 입력하여 계속하세요</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="password">비밀번호</Label>
            <Input
              id="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="비밀번호 입력"
              className="min-h-11"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? "password-error" : undefined}
              disabled={isLoading}
              autoFocus
            />
            {error && <InlineError id="password-error">{error}</InlineError>}
          </div>

          <Button type="submit" size="lg" aria-busy={isLoading} disabled={isLoading || !password} className="w-full">
            {isLoading && <GQAIIcon name="status-loading" className="motion-safe:animate-spin" />}
            {isLoading ? "확인 중…" : "입장하기"}
          </Button>
        </form>
      </Card>
    </main>
  );
}
