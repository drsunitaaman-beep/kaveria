"use client";

import { useActionState } from "react";
import { useFormStatus } from "react-dom";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Input, Textarea } from "@/components/ui/input";
import {
  submitContactMessage,
  type ContactFormState,
} from "@/app/(marketing)/contact/actions";

const initialState: ContactFormState = { status: "idle", message: "" };

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" disabled={pending} className="w-full sm:w-auto">
      {pending ? "Sending..." : "Send message"}
    </Button>
  );
}

export function ContactForm() {
  const [state, formAction] = useActionState(submitContactMessage, initialState);

  return (
    <form action={formAction} className="space-y-4" noValidate>
      {state.status !== "idle" && state.message ? (
        <Alert
          tone={
            state.status === "success"
              ? "success"
              : state.status === "unavailable"
                ? "warning"
                : "danger"
          }
          title={state.status === "success" ? "Message sent" : undefined}
        >
          {state.message}
        </Alert>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label="Your name"
          htmlFor="contact-name"
          required
          error={state.fieldErrors?.name}
        >
          <Input
            id="contact-name"
            name="name"
            autoComplete="name"
            placeholder="Full name"
            required
            aria-invalid={Boolean(state.fieldErrors?.name)}
          />
        </Field>
        <Field
          label="Email"
          htmlFor="contact-email"
          required
          error={state.fieldErrors?.email}
        >
          <Input
            id="contact-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            required
            aria-invalid={Boolean(state.fieldErrors?.email)}
          />
        </Field>
      </div>

      <Field label="Subject" htmlFor="contact-subject" required error={state.fieldErrors?.subject}>
        <Input
          id="contact-subject"
          name="subject"
          placeholder="How can we help?"
          required
          aria-invalid={Boolean(state.fieldErrors?.subject)}
        />
      </Field>

      <Field label="Message" htmlFor="contact-message" required error={state.fieldErrors?.message}>
        <Textarea
          id="contact-message"
          name="message"
          placeholder="Tell us about your business or question..."
          required
          rows={6}
          aria-invalid={Boolean(state.fieldErrors?.message)}
        />
      </Field>

      {/* Honeypot - hidden from real users */}
      <div className="absolute -left-[9999px] top-auto h-px w-px overflow-hidden" aria-hidden="true">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      <SubmitButton />
      <p className="text-xs text-mist-500">
        We use your details only to reply to this message. See our{" "}
        <a href="/legal/privacy" className="text-electric-300 hover:underline">
          Privacy Policy
        </a>
        .
      </p>
    </form>
  );
}
