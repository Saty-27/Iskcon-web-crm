import { useMemo, useRef, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Helmet } from "react-helmet";
import Header from "@/components/layout/Header";
import Footer from "@/components/layout/Footer";
import PaymentModal from "@/components/payment/PaymentModal";
import { Input } from "@/components/ui/input";
import { Copy, Check, ImageIcon } from "lucide-react";
import type { Event, EventDonationCard } from "@shared/schema";

/**
 * Seva / donation page for a single event, e.g. /event/happy-new-year-2027.
 *
 * Deliberately self-contained: it uses only the site's existing design tokens
 * (--primary #702963 purple, --secondary #FF9933 orange) and shadcn classes,
 * so it drops into the live site without needing any homepage styles.
 */

interface SevaCategory {
  id: number;
  name: string;
  subtitle: string | null;
  description: string | null;
  imageUrl: string | null;
  imageAlt: string | null;
  isActive: boolean;
  sortOrder: number;
}

interface EventQuote {
  id: number;
  reference: string;
  text: string;
  isActive: boolean;
}

interface EventBank {
  accountName: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  swiftCode: string | null;
  qrCodeUrl: string | null;
  upiId: string | null;
  upiQrCodeUrl: string | null;
  paytmLink: string | null;
  isActive: boolean;
}

const inr = (n: number) => n.toLocaleString("en-IN");

/** Centred section heading with the orange rule used across the site. */
const SectionHeading = ({ title, subtitle }: { title: string; subtitle?: string }) => (
  <div className="mb-8 text-center">
    <h2 className="text-[1.75rem] font-bold leading-tight text-primary md:text-[2.25rem]">{title}</h2>
    <div className="mx-auto mt-3 h-1 w-20 rounded-full bg-secondary" />
    {subtitle && (
      <p className="mx-auto mt-4 max-w-2xl text-base leading-relaxed text-gray-600 md:text-lg">{subtitle}</p>
    )}
  </div>
);

const Photo = ({
  src,
  alt,
  ratio = "1.66 / 1",
  className = "",
}: {
  src?: string | null;
  alt: string;
  ratio?: string;
  className?: string;
}) =>
  src ? (
    <img
      src={src}
      alt={alt}
      loading="lazy"
      decoding="async"
      style={{ aspectRatio: ratio }}
      className={`w-full object-cover ${className}`}
    />
  ) : (
    <div
      style={{ aspectRatio: ratio }}
      className={`flex w-full items-center justify-center bg-gray-100 text-gray-400 ${className}`}
    >
      <ImageIcon size={28} />
    </div>
  );

const CopyButton = ({ value, label }: { value: string; label: string }) => {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={`Copy ${label}`}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
          setCopied(true);
          setTimeout(() => setCopied(false), 1800);
        } catch {
          /* clipboard unavailable; the text is on screen */
        }
      }}
      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition-colors hover:bg-gray-50"
    >
      {copied ? <Check size={14} className="text-green-600" /> : <Copy size={14} />}
    </button>
  );
};

export default function EventSeva() {
  const { slug } = useParams();

  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  const amountsRef = useRef<HTMLElement>(null);

  // Picking a seva card changes the list further down the page, which is
  // easy to miss, so bring that list into view as well.
  const selectCategory = (id: number, scroll = false) => {
    setActiveCategoryId(id);
    if (!scroll) return;
    const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Wait for the new list to render before measuring where to scroll.
    requestAnimationFrame(() => {
      amountsRef.current?.scrollIntoView({
        behavior: prefersReduced ? "auto" : "smooth",
        block: "start",
      });
    });
  };
  const [customAmount, setCustomAmount] = useState("");
  const [payment, setPayment] = useState<{
    isOpen: boolean;
    card?: EventDonationCard;
    custom?: number;
    purpose?: string;
  }>({ isOpen: false });

  const { data: event, isLoading, isError } = useQuery<Event>({
    queryKey: [`/api/events/slug/${slug}`],
    enabled: Boolean(slug),
  });

  const eventId = event?.id;

  const { data: categories = [] } = useQuery<SevaCategory[]>({
    queryKey: [`/api/events/${eventId}/seva-categories`],
    enabled: Boolean(eventId),
  });
  const { data: cards = [] } = useQuery<EventDonationCard[]>({
    queryKey: [`/api/events/${eventId}/donation-cards`],
    enabled: Boolean(eventId),
  });
  const { data: banks = [] } = useQuery<EventBank[]>({
    queryKey: [`/api/events/${eventId}/bank-details`],
    enabled: Boolean(eventId),
  });
  const { data: quotes = [] } = useQuery<EventQuote[]>({
    queryKey: [`/api/events/${eventId}/quotes`],
    enabled: Boolean(eventId),
  });

  const visibleCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);
  const activeCards = useMemo(() => cards.filter((c) => c.isActive), [cards]);

  const startsFrom = useMemo(() => {
    const map = new Map<number, number>();
    for (const card of activeCards) {
      if (card.sevaCategoryId == null) continue;
      const current = map.get(card.sevaCategoryId);
      if (current === undefined || card.amount < current) map.set(card.sevaCategoryId, card.amount);
    }
    return map;
  }, [activeCards]);

  const selectedId = activeCategoryId ?? visibleCategories[0]?.id ?? null;
  const selectedCategory = visibleCategories.find((c) => c.id === selectedId);

  const shownCards = useMemo(
    () =>
      activeCards
        .filter((c) => c.sevaCategoryId === selectedId)
        .sort((a, b) => a.sortOrder - b.sortOrder || a.amount - b.amount),
    [activeCards, selectedId]
  );

  const bank = banks.find((b) => b.isActive) ?? banks[0];
  const activeQuotes = quotes.filter((q) => q.isActive);

  const customValue = parseInt(customAmount, 10);
  const customIsValid = Number.isFinite(customValue) && customValue > 0;

  // Recorded against the donation so the admin list shows the exact seva.
  const purposeFor = (card: EventDonationCard) => {
    const category = visibleCategories.find((c) => c.id === card.sevaCategoryId);
    return [event?.title, category?.name, card.title].filter(Boolean).join(" - ");
  };

  if (isLoading) {
    return (
      <>
        <Header />
        <div className="flex min-h-[60vh] items-center justify-center text-lg text-gray-500">Loading…</div>
        <Footer />
      </>
    );
  }

  if (isError || !event) {
    return (
      <>
        <Header />
        <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-6 text-center">
          <h1 className="text-3xl font-bold text-primary">This page could not be found</h1>
          <Link href="/events" className="rounded-full bg-primary px-7 py-3 text-base font-bold text-white">
            See all events
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  return (
    <>
      <Helmet>
        <title>{event.title} — Seva &amp; Donation | ISKCON Juhu</title>
        {event.description && <meta name="description" content={event.description} />}
      </Helmet>

      <Header />

      <main className="bg-background">
        {/* Banner */}
        {event.imageUrl && (
          <section className="relative">
            <img
              src={event.imageUrl}
              alt={event.imageAlt ?? event.title}
              className="h-[220px] w-full object-cover md:h-[340px]"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/65 via-black/35 to-transparent" />
            <div className="absolute inset-0 flex items-center">
              <div className="mx-auto w-full max-w-6xl px-5 sm:px-8">
                <h1 className="max-w-3xl text-[1.9rem] font-bold leading-[1.15] text-white drop-shadow-sm md:text-[3rem]">
                  {event.title}
                </h1>
                {event.description && (
                  <p className="mt-3 max-w-2xl text-base font-medium text-white md:text-xl">
                    {event.description}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Breadcrumb + introduction */}
        <section className="px-5 py-10 sm:px-8">
          <div className="mx-auto max-w-6xl">
            <nav className="mb-5 flex flex-wrap items-center gap-2 text-sm text-gray-500">
              <Link href="/" className="hover:underline">Home</Link>
              <span aria-hidden="true">›</span>
              <Link href="/donate" className="hover:underline">Donate</Link>
              <span aria-hidden="true">›</span>
              <span>{event.title}</span>
            </nav>

            {!event.imageUrl && (
              <h1 className="mb-5 text-[1.9rem] font-bold leading-tight text-primary md:text-[2.5rem]">{event.title}</h1>
            )}

            {event.introText && (
              <div className="max-w-4xl space-y-3">
                {event.introText.split("\n\n").map((para, i) => (
                  <p key={i} className="text-[1.0625rem] leading-[1.75] text-gray-700">{para}</p>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Seva groups */}
        {visibleCategories.length > 0 && (
          <section className="bg-gray-50 px-5 py-12 sm:px-8">
            <div className="mx-auto max-w-6xl">
              <SectionHeading
                title="Choose Your Seva"
                subtitle="Every offering supports the daily services of the temple."
              />

              <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
                {visibleCategories.map((category) => {
                  const from = startsFrom.get(category.id);
                  const isSelected = category.id === selectedId;
                  return (
                    <li key={category.id}>
                      <button
                        type="button"
                        onClick={() => selectCategory(category.id, true)}
                        aria-pressed={isSelected}
                        className={`group block h-full w-full overflow-hidden rounded-xl border bg-white text-center shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md ${
                          isSelected ? "border-primary ring-1 ring-primary" : "border-gray-200"
                        }`}
                      >
                        <Photo src={category.imageUrl} alt={category.imageAlt ?? category.name} />
                        <div className="p-4">
                          <h3 className="text-lg font-bold leading-snug text-gray-900">{category.name}</h3>
                          {category.subtitle && (
                            <p className="mt-1.5 text-sm font-medium text-gray-500">{category.subtitle}</p>
                          )}
                          {from !== undefined && (
                            <p className="mt-3 text-base font-bold text-secondary">
                              Starts from ₹{inr(from)}
                            </p>
                          )}
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          </section>
        )}

        {/* Amounts */}
        <section
          id="seva-amounts"
          ref={amountsRef}
          className="scroll-mt-28 px-5 py-12 sm:px-8"
        >
          <div className="mx-auto max-w-6xl overflow-hidden rounded-xl border border-gray-200 shadow-sm">
            <div className="grid grid-cols-1 lg:grid-cols-[16rem_1fr]">
              <nav
                aria-label="Seva groups"
                className="flex gap-1 overflow-x-auto border-b border-gray-200 bg-white p-3 lg:block lg:space-y-1 lg:overflow-visible lg:border-b-0 lg:border-r"
              >
                {visibleCategories.map((category) => (
                  <button
                    key={category.id}
                    type="button"
                    aria-current={category.id === selectedId}
                    onClick={() => selectCategory(category.id)}
                    className={`whitespace-nowrap rounded-lg px-4 py-3.5 text-left text-base font-semibold transition-colors lg:w-full lg:whitespace-normal ${
                      category.id === selectedId
                        ? "bg-primary/10 text-primary"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {category.name}
                  </button>
                ))}
              </nav>

              <div className="bg-white">
                {selectedCategory?.description && (
                  <p className="border-b border-gray-100 px-5 py-4 text-base leading-relaxed text-gray-600">
                    {selectedCategory.description}
                  </p>
                )}

                {shownCards.length === 0 ? (
                  <p className="px-5 py-8 text-base text-gray-500">
                    No amounts are listed for this seva yet.
                  </p>
                ) : (
                  <ul className="max-h-[34rem] overflow-y-auto">
                    {shownCards.map((card) => (
                      <li
                        key={card.id}
                        className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 px-5 py-4 last:border-b-0"
                      >
                        <span>
                          <span className="block text-[1.0625rem] font-semibold text-gray-800">
                            Donate {card.title}
                          </span>
                          {card.description && (
                            <span className="mt-1 block text-sm text-gray-500">
                              {card.description}
                            </span>
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => setPayment({ isOpen: true, card, purpose: purposeFor(card) })}
                          className="shrink-0 rounded-full border-2 border-primary px-6 py-2.5 text-base font-bold text-primary transition-colors hover:bg-primary hover:text-white"
                        >
                          Donate ₹{inr(card.amount)}
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* Any amount */}
        {event.customDonationEnabled && (
          <section className="px-5 pb-12 sm:px-8">
            <div className="mx-auto max-w-6xl">
              <h2 className="mb-4 text-2xl font-bold text-primary md:text-[1.75rem]">
                Or, {event.customDonationTitle || "Donation of your choice"}
              </h2>
              <div className="flex flex-wrap items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="relative min-w-[12rem] flex-1">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400">₹</span>
                  <Input
                    type="number"
                    min={1}
                    inputMode="numeric"
                    value={customAmount}
                    onChange={(e) => setCustomAmount(e.target.value)}
                    placeholder="Amount"
                    aria-label="Donation amount in rupees"
                    className="bg-gray-50 pl-7"
                  />
                </div>
                <button
                  type="button"
                  disabled={!customIsValid}
                  onClick={() =>
                    customIsValid &&
                    setPayment({
                      isOpen: true,
                      custom: customValue,
                      purpose: `${event.title} - ${event.customDonationTitle || "Donation of your choice"}`,
                    })
                  }
                  className="rounded-full bg-primary px-8 py-3 text-base font-bold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45"
                >
                  Donate Now
                </button>
              </div>
            </div>
          </section>
        )}

        {/* Offline payment */}
        {bank && (
          <section className="bg-gray-50 px-5 py-12 sm:px-8">
            <div className="mx-auto max-w-6xl">
              <SectionHeading
                title="Donate via NEFT / RTGS / IMPS / Paytm / UPI"
                subtitle={event.offlineNote ?? undefined}
              />

              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4 flex items-start justify-between gap-3">
                    <h3 className="text-lg font-bold text-gray-900">Donate via NEFT / RTGS</h3>
                    <CopyButton
                      label="bank details"
                      value={`Bank Name: ${bank.bankName}\nAccount Name: ${bank.accountName}\nAccount No: ${bank.accountNumber}\nIFSC Code: ${bank.ifscCode}`}
                    />
                  </div>
                  <dl className="space-y-2.5 text-[0.975rem]">
                    {[
                      ["Bank Name", bank.bankName],
                      ["Account Name", bank.accountName],
                      ["Account No", bank.accountNumber],
                      ["IFSC Code", bank.ifscCode],
                      ["SWIFT Code", bank.swiftCode],
                    ]
                      .filter(([, v]) => Boolean(v))
                      .map(([label, value]) => (
                        <div key={label as string}>
                          <dt className="inline font-semibold text-gray-700">{label}: </dt>
                          <dd className="inline text-gray-600">{value}</dd>
                        </div>
                      ))}
                  </dl>
                </div>

                {bank.qrCodeUrl && (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="mb-4 text-lg font-bold text-gray-900">Donate using QR Code</h3>
                    <img src={bank.qrCodeUrl} alt="Scan to donate" className="h-36 w-36 object-contain" />
                    {bank.paytmLink && (
                      <a
                        href={bank.paytmLink}
                        target="_blank"
                        rel="noreferrer noopener"
                        className="mt-4 inline-block rounded-full bg-primary px-6 py-2.5 text-base font-bold text-white"
                      >
                        Donate now
                      </a>
                    )}
                  </div>
                )}

                {(bank.upiId || bank.upiQrCodeUrl) && (
                  <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
                    <h3 className="mb-4 text-lg font-bold text-gray-900">Donate through UPI</h3>
                    {bank.upiId && (
                      <div className="mb-3 flex items-center gap-2">
                        <code className="text-base font-semibold text-gray-700">{bank.upiId}</code>
                        <CopyButton label="UPI ID" value={bank.upiId} />
                      </div>
                    )}
                    {bank.upiQrCodeUrl && (
                      <img src={bank.upiQrCodeUrl} alt="Scan to donate by UPI" className="h-36 w-36 object-contain" />
                    )}
                  </div>
                )}
              </div>

              <div className="mt-8 space-y-3 text-[0.975rem] leading-relaxed">
                {event.taxNote && <p className="font-semibold text-primary">{event.taxNote}</p>}
                {event.receiptNote && <p className="text-gray-700">{event.receiptNote}</p>}
                {event.supportNote && <p className="text-gray-700">{event.supportNote}</p>}
              </div>
            </div>
          </section>
        )}

        {/* Scripture */}
        {activeQuotes.length > 0 && (
          <section className="px-5 py-12 sm:px-8">
            <div className="mx-auto max-w-6xl overflow-hidden rounded-xl shadow-sm">
              <div className="grid grid-cols-1 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)]">
                {event.quoteImageUrl ? (
                  <img
                    src={event.quoteImageUrl}
                    alt={event.quoteImageAlt ?? ""}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <div className="min-h-[14rem] bg-gray-100" />
                )}
                <div className="space-y-6 bg-primary p-7 sm:p-10">
                  {activeQuotes.map((quote) => (
                    <div key={quote.id}>
                      <h3 className="text-lg font-bold text-white">{quote.reference}</h3>
                      <p className="mt-2 text-base leading-[1.75] text-white">{quote.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />

      <PaymentModal
        isOpen={payment.isOpen}
        onClose={() => setPayment({ isOpen: false })}
        eventDonationCard={
          payment.card
            ? {
                id: payment.card.id,
                eventId: payment.card.eventId,
                title: payment.card.title,
                amount: payment.card.amount,
                description: payment.card.description ?? "",
                imageUrl: payment.card.imageUrl ?? "",
              }
            : undefined
        }
        customAmount={payment.custom}
        event={event}
        purpose={payment.purpose}
      />
    </>
  );
}
