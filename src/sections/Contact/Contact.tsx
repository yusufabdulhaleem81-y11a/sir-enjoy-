import { useState, type FormEvent } from "react";
import { Mail, Mic, Newspaper, Users } from "lucide-react";
import { SectionHeading } from "../../components/SectionHeading/SectionHeading";
import { Reveal } from "../../components/Reveal/Reveal";
import { SocialIcon } from "../../components/ui/SocialIcon";
import { apiRequest, ApiError, jsonBody } from "../../api/client";
import { usePortfolio } from "../../content/PortfolioProvider";

const enquiryTypes = [
  { icon: Mic, label: "Speaking engagements" },
  { icon: Users, label: "Advisory & boards" },
  { icon: Newspaper, label: "Press & interviews" },
];

interface EnquiryValues {
  fullName: string;
  email: string;
  organisation: string;
  enquiryType: string;
  subject: string;
  message: string;
  website: string;
  _company: string;
}

const initialValues: EnquiryValues = {
  fullName: "",
  email: "",
  organisation: "",
  enquiryType: "",
  subject: "",
  message: "",
  website: "",
  _company: "",
};

const fieldClass =
  "mt-2 w-full rounded-xl border border-sand/15 bg-espresso/70 px-4 py-3 text-sm text-sand outline-none transition-colors placeholder:text-sand/35 focus:border-bronze";

export function Contact() {
  const { content } = usePortfolio();
  const { contact } = content;
  const contactEmail = contact.email.trim() && !contact.email.toLowerCase().endsWith(".example")
    ? contact.email
    : "";
  const verifiedSocials = contact.socials.filter((social) => !social.placeholder);
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<{ ok: boolean; message: string } | null>(null);

  const update = (field: keyof EnquiryValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
    setResult(null);
  };

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!event.currentTarget.reportValidity()) return;
    setSubmitting(true);
    setErrors({});
    setResult(null);
    try {
      await apiRequest<{ ok: boolean }>("/public/enquiries", {
        method: "POST",
        body: jsonBody(values),
      });
      setValues(initialValues);
      setResult({ ok: true, message: "Your enquiry was received securely. Thank you for getting in touch." });
    } catch (error) {
      if (error instanceof ApiError) {
        setErrors(error.details ?? {});
        setResult({ ok: false, message: error.message });
      } else {
        setResult({ ok: false, message: "We could not submit your enquiry. Please try again shortly." });
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="contact"
      aria-label="Contact"
      className="relative overflow-hidden border-t border-sand/5 bg-walnut/15 py-24 md:py-36"
    >
      <div
        aria-hidden="true"
        className="absolute top-1/3 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-bronze/10 blur-[140px]"
      />

      <div className="site-container relative z-10">
        <SectionHeading eyebrow="Contact" lines={contact.heading} align="center" />

        <Reveal className="mt-8">
          <p className="mx-auto max-w-2xl text-center text-base leading-relaxed text-sand/70 md:text-lg">
            {contact.invitation}
          </p>
        </Reveal>

        <div className="mx-auto mt-14 grid max-w-5xl gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <Reveal>
              {contactEmail && (
                <a
                  href={`mailto:${contactEmail}?subject=${encodeURIComponent(contact.emailSubject)}`}
                  className="inline-flex items-center gap-3 text-sm font-bold text-bronze transition-colors hover:text-sand"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  {contactEmail}
                </a>
              )}
              {contact.note && <p className="mt-4 max-w-md text-xs leading-relaxed text-charcoal">{contact.note}</p>}
            </Reveal>

            <div className="mt-10 space-y-3">
              {enquiryTypes.map((item, index) => (
                <Reveal key={item.label} delay={index * 0.06}>
                  <div className="flex items-center gap-4 rounded-xl border border-sand/10 bg-espresso/45 px-4 py-3">
                    <span aria-hidden="true" className="text-bronze">
                      <item.icon className="size-4" strokeWidth={1.5} />
                    </span>
                    <p className="text-sm text-sand/75">{item.label}</p>
                  </div>
                </Reveal>
              ))}
            </div>

            {verifiedSocials.length > 0 && <Reveal className="mt-8">
              <ul className="flex items-center gap-3" aria-label="Social media">
                {verifiedSocials.map((social) => (
                  <li key={social.icon}>
                    <a
                      href={social.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      aria-label={social.label}
                      className="grid size-12 place-items-center rounded-full border border-sand/15 text-sand/70 transition-all duration-300 hover:border-bronze hover:text-bronze"
                    >
                      <SocialIcon platform={social.icon} className="size-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </Reveal>}
          </div>

          <Reveal>
            <form
              onSubmit={submit}
              className="rounded-2xl border border-sand/10 bg-espresso/70 p-6 md:p-8"
              noValidate
            >
              <h3 className="font-display text-2xl text-sand">Send an enquiry</h3>
              <p className="mt-2 text-sm text-sand/55">Fields marked required must be completed.</p>

              <div aria-hidden="true" className="sr-only">
                <label htmlFor="contact-company">Company</label>
                <input
                  id="contact-company"
                  name="_company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={values._company}
                  onChange={(event) => update("_company", event.target.value)}
                />
              </div>

              <div className="mt-6 grid gap-5 sm:grid-cols-2">
                <label className="text-xs font-bold tracking-wide text-sand/75">
                  Full name *
                  <input
                    className={fieldClass}
                    name="fullName"
                    autoComplete="name"
                    required
                    maxLength={120}
                    value={values.fullName}
                    onChange={(event) => update("fullName", event.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? "enquiry-name-error" : undefined}
                  />
                  {errors.fullName && <span id="enquiry-name-error" className="mt-1 block text-xs text-red-300">{errors.fullName}</span>}
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75">
                  Email address *
                  <input
                    className={fieldClass}
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={254}
                    value={values.email}
                    onChange={(event) => update("email", event.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? "enquiry-email-error" : undefined}
                  />
                  {errors.email && <span id="enquiry-email-error" className="mt-1 block text-xs text-red-300">{errors.email}</span>}
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75">
                  Organisation
                  <input
                    className={fieldClass}
                    name="organisation"
                    autoComplete="organization"
                    maxLength={500}
                    value={values.organisation}
                    onChange={(event) => update("organisation", event.target.value)}
                  />
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75">
                  Enquiry type *
                  <select
                    className={fieldClass}
                    name="enquiryType"
                    required
                    value={values.enquiryType}
                    onChange={(event) => update("enquiryType", event.target.value)}
                    aria-invalid={Boolean(errors.enquiryType)}
                  >
                    <option value="">Select a type</option>
                    {["Speaking engagements", "Advisory & boards", "Press & interviews", "Partnership", "Other"].map((item) => (
                      <option key={item} value={item}>{item}</option>
                    ))}
                  </select>
                  {errors.enquiryType && <span className="mt-1 block text-xs text-red-300">{errors.enquiryType}</span>}
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75 sm:col-span-2">
                  Subject *
                  <input
                    className={fieldClass}
                    name="subject"
                    required
                    maxLength={200}
                    value={values.subject}
                    onChange={(event) => update("subject", event.target.value)}
                    aria-invalid={Boolean(errors.subject)}
                  />
                  {errors.subject && <span className="mt-1 block text-xs text-red-300">{errors.subject}</span>}
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75 sm:col-span-2">
                  Message *
                  <textarea
                    className={`${fieldClass} min-h-36 resize-y`}
                    name="message"
                    required
                    minLength={10}
                    maxLength={5000}
                    value={values.message}
                    onChange={(event) => update("message", event.target.value)}
                    aria-invalid={Boolean(errors.message)}
                  />
                  {errors.message && <span className="mt-1 block text-xs text-red-300">{errors.message}</span>}
                </label>
                <label className="text-xs font-bold tracking-wide text-sand/75 sm:col-span-2">
                  Website (optional)
                  <input
                    className={fieldClass}
                    name="website"
                    type="url"
                    maxLength={500}
                    placeholder="https://"
                    value={values.website}
                    onChange={(event) => update("website", event.target.value)}
                    aria-invalid={Boolean(errors.website)}
                  />
                  {errors.website && <span className="mt-1 block text-xs text-red-300">{errors.website}</span>}
                </label>
              </div>

              <div className="mt-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                <button type="submit" disabled={submitting} className="inline-flex items-center justify-center rounded-full bg-bronze px-7 py-3.5 text-sm font-bold tracking-wide text-espresso transition-all hover:bg-sand disabled:cursor-not-allowed disabled:opacity-60">
                  {submitting ? "Sending…" : "Submit enquiry"}
                </button>
                <p aria-live="polite" role={result?.ok ? "status" : "alert"} className={`text-sm ${result?.ok ? "text-emerald-300" : "text-red-300"}`}>
                  {result?.message}
                </p>
              </div>
            </form>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
