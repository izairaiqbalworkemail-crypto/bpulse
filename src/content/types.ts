import type { SignalId } from "@/content/signals";

export type SourceRef = {
  kind:
    | "client-engagement"
    | "client-site"
    | "portfolio"
    | "field-note"
    | "review";
  org: string;
  url?: string;
};

export type LotDataLine = {
  label: string;
  value: string;
  mono?: boolean;
};

/**
 * A lot is graded on its condition ON ARRIVAL — the state of the object when
 * it came through the door, not its state today. Every lot arrived somewhere
 * short of shippable; that is why it was brought in.
 *
 * `state` is the arrival state vocabulary (see DECISIONS.md). `grade` maps
 * that state onto the two existing token colours and is never shown without
 * a written label. `label` is the human word, e.g. "Incomplete on arrival".
 * `date` is the arrival date — or, where the source does not state one, the
 * engagement start; the limits line says which and we never infer.
 */
export type ArrivalGrade = {
  state:
    | "incomplete"
    | "stalled"
    | "integration-blocked"
    | "unstable";
  grade: "sound" | "unsound";
  label: string;
  /**
   * The arrival date. Optional — where the source records no arrival (or
   * engagement-start) date, it is omitted rather than inferred, and the lot's
   * limits line says so.
   */
  date?: string;
};

export type Lot = {
  slug: string;
  lotNumber: string;
  /**
   * The signals this lot arrived with — the repeatable conditions in its
   * arrival state. Tagged from the condition text only; empty where the
   * source does not support a tag.
   */
  signals: SignalId[];
  client: string;
  clientUrl?: string;
  logoUrl?: string;
  imageUrl?: string;
  title: string;
  summary: string;
  condition: string;
  dataLines: LotDataLine[];
  /**
   * Condition on arrival — see ArrivalGrade.
   */
  grade: ArrivalGrade;
  /**
   * What shipped. The outcome, stated separately from the arrival state.
   */
  outcome: string;
  /**
   * Where the source is silent. The honest place to say "we do not have a
   * number here" instead of inventing one.
   */
  limits?: string[];
  specialistId: string;
  specialistCapability: string;
  sources: SourceRef[];
  /**
   * Poured back from the portfolio source: what the work changed. Client-
   * reported, never invented.
   */
  impact?: string;
  /**
   * Poured back from the portfolio source: the short list of what was shipped.
   */
  highlights?: string[];
  /**
   * Poured back from the portfolio source: the operational detail line.
   */
  detail?: string;
  /**
   * How the figures on this lot were sourced. Do not infer `confirmedOn`.
   * Founder must confirm each lot — see FOUNDER-CONFIRM.md.
   */
  attribution: {
    type:
      | "client-listing"
      | "public-case-study"
      | "client-confirmed"
      | "crew-asserted";
    sourceUrl?: string;
    confirmedOn?: string;
  };
};

export type Specialist = {
  id: string;
  name: string;
  role: string;
  funTitle: string;
  bio: string;
  years: string;
  record: {
    org: string;
    line: string;
    url?: string;
    metric?: string;
  }[];
  photo?: string;
  photoStatus: "Photo" | "Photo pending";
  /**
   * Published bench. Ongoing lots (Sully, DeepIDV) mark those
   * owners as on an engagement. Everyone else is available unless
   * content says they are not taking new work. Never a live dot.
   */
  availability: "unconfirmed" | "on an engagement" | "available" | "not taking new work";
  /** One line: what to write to them about. */
  writeAbout: string;
  stack: string[];
  focus: string[];
  /**
   * The signals a specialist addresses — the repeatable conditions their
   * work on record closes. Tagged from record lines only.
   */
  signalsAddressed: SignalId[];
  /** Real-world lanes of their work (healthcare, crypto, marketplaces…). */
  domains: string[];
  philosophy: string;
  funFacts: string[];
  reviews?: {
    quote: string;
    name: string;
    role: string;
    source?: string;
  }[];
  /**
   * Contact and colour poured back from the old team source. Empty strings
   * are "not published" — same meaning as in the source.
   */
  linkedin?: string;
  github?: string;
  startupulse?: string;
  upwork?: string;
  /**
   * This person's own studio address, where one is published. Where it is
   * missing, the profile points at the studio inbox instead of inventing one.
   */
  email?: string;
  hobbies?: string[];
  genzLine?: string;
  /**
   * Ported from the old crew dossier. Journey = what they built.
   * Attach / expectations = how a client works with them.
   */
  journey?: string;
  attach?: string[];
  expectations?: string;
};

export type EntryState =
  | "taken over mid-flight"
  | "entered unfinished"
  | "from blank canvas";

export type IndexProject = {
  id: string;
  client: string;
  line: string;
  stack: string;
  entryState: EntryState;
  url?: string;
  year?: string;
  /**
   * Signals an index row tags, tagged from its one line only. Index rows are
   * thin on purpose; most carry no tags rather than an invented one.
   */
  signals?: SignalId[];
};

export type RailStage = {
  id: string;
  label: string;
  status: "complete" | "current" | "upcoming";
  detail?: string;
};

export type Notice = {
  id: string;
  question: string;
  answer: string;
  source?: SourceRef;
};

export type PricedOffer = {
  name: string;
  price: number;
  currency: string;
  duration: string;
  description: string;
};

export type Offer = {
  read: PricedOffer;
  session: PricedOffer;
  check: PricedOffer;
  slice: PricedOffer;
  close: {
    name: string;
    priceRange: string;
    description: string;
  };
  standing: {
    name: string;
    priceRange: string;
    description: string;
  };
};
