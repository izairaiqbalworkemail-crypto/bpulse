/**
 * Every address the studio publishes, and what each one is for.
 *
 * A person's own address lives on their profile (`specialists.ts`). This is
 * the studio's address book — where mail goes when it is not about one
 * engineer's work. Each address is a real inbox read by a person; none of
 * them is a forwarding rule to somewhere else.
 */

export type StudioAddress = {
  email: string;
  label: string;
  note: string;
};

export const studioAddresses: StudioAddress[] = [
  {
    email: "contact@bpulse.dev",
    label: "New work and anything general",
    note: "The studio inbox. Read by a person and answered within one business day.",
  },
  {
    email: "hr@bpulse.dev",
    label: "People and careers",
    note: "Applications, references and contractor paperwork.",
  },
  {
    email: "ahmad@bpulse.dev",
    label: "Partnerships and introductions",
    note: "Referrals, agencies and client introductions.",
  },
  {
    email: "bpulse@purelymail.com",
    label: "Mailbox host account",
    note: "The account the studio's addresses are served from.",
  },
];

/** Where the mail itself is hosted. */
export const mailHost = "purelymail.com";