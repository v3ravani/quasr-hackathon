"use client";

import * as React from "react";
import Link from "next/link";
import { GraduationCap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { ErrorState, SuccessBanner } from "@/components/shared/status-states";
import { ApiClientError, registerUser } from "@/services/api-client";

export default function RegisterPage() {
  const [fullName, setFullName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [accountType, setAccountType] = React.useState<"student" | "college" | "company">("student");
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const [successMessage, setSuccessMessage] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccessMessage(null);
    setSubmitting(true);
    try {
      const res = await registerUser({
        full_name: fullName,
        email,
        password,
        account_type: accountType,
      });
      setSuccessMessage(res.message);
      setPassword("");
    } catch (err) {
      if (err instanceof ApiClientError) {
        setError(err.message);
      } else {
        setError("Unable to register account. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[100dvh] flex-col items-center justify-center bg-gradient-to-b from-white via-[#F8FAFF] to-[#F7F9FC] p-4 sm:p-6">
      <Link href="/" className="mb-6 flex items-center gap-2.5">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-sm">
          <GraduationCap className="h-5 w-5" />
        </span>
        <span className="text-base font-bold tracking-tight text-ink">
          Agentic Placement Intelligence
        </span>
      </Link>

      <Card className="animate-fade-up w-full max-w-md">
        <CardHeader>
          <CardTitle>Create Account</CardTitle>
          <CardDescription>
            Register an account. Organization roles require verified membership or invitation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error ? <ErrorState title="Registration failed" message={error} /> : null}
          {successMessage ? (
            <SuccessBanner title="Account Created" message={successMessage} />
          ) : null}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="fullName" className="block text-xs font-medium text-ink">
                Full name
              </label>
              <Input
                id="fullName"
                type="text"
                required
                minLength={2}
                placeholder="Aarav Sharma"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="block text-xs font-medium text-ink">
                Email address
              </label>
              <Input
                id="email"
                type="email"
                required
                autoComplete="email"
                placeholder="name@institution.edu"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="accountType" className="block text-xs font-medium text-ink">
                Account type
              </label>
              <Select
                id="accountType"
                value={accountType}
                onChange={(e) =>
                  setAccountType(e.target.value as "student" | "college" | "company")
                }
              >
                <option value="student">Student</option>
                <option value="college">College Staff</option>
                <option value="company">Company Recruiter</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="block text-xs font-medium text-ink">
                Password (min 8 characters)
              </label>
              <Input
                id="password"
                type="password"
                required
                minLength={8}
                autoComplete="new-password"
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            <Button type="submit" className="w-full" disabled={submitting}>
              {submitting ? "Creating account..." : "Create Account"}
            </Button>
          </form>

          <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
            <Link href="/" className="font-medium text-ink-secondary hover:text-ink">
              Back to Home
            </Link>
            <Link href="/login" className="font-medium text-accent hover:underline">
              Sign In
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
