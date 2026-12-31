import { db } from "./db";
import {
  events,
  eventSevaCategories,
  eventDonationCards,
  eventBankDetails,
  eventQuotes,
} from "@shared/schema";
import { eq } from "drizzle-orm";

/**
 * Seeds the New Year seva page: one event, its seva groups, and every fixed
 * donation amount inside each group. Runs only when the event is missing, so
 * edits made later in the admin panel are never overwritten.
 */

const EVENT_SLUG = "happy-new-year-2027";

interface SevaItem {
  title: string;
  amount: number;
  description?: string;
  isActive?: boolean;
}

interface SevaGroup {
  name: string;
  subtitle: string;
  description: string;
  imageUrl: string;
  imageAlt: string;
  items: SevaItem[];
}

const SEVA_GROUPS: SevaGroup[] = [
  {
    name: "Anna Daan",
    subtitle: "Anna Daan Maha Daan",
    imageUrl: "/images/seva/anna-daan.webp",
    imageAlt: "Devotees serving prasadam to a seated row of guests",
    description:
      "Sponsor sanctified meals for those who come to the temple and for families served through the temple's food relief work.",
    items: [
      { title: "25 Meals", amount: 1000 },
      { title: "50 Meals", amount: 2000 },
      { title: "100 Meals", amount: 4000 },
      { title: "125 Meals", amount: 5000 },
      { title: "250 Meals", amount: 10000 },
      { title: "500 Meals", amount: 20000 },
      { title: "1000 Meals", amount: 40000 },
      { title: "1250 Meals", amount: 50000 },
      { title: "2500 Meals", amount: 100000 },
      { title: "5000 Meals", amount: 200000 },
      { title: "7500 Meals", amount: 300000 },
      { title: "10000 Meals", amount: 400000 },
      { title: "12500 Meals", amount: 500000 },
    ],
  },
  {
    name: "Daily Gau Seva",
    subtitle: "Gau Seva Govind Seva",
    imageUrl: "/images/seva/daily-gau-seva.webp",
    imageAlt: "Krishna and Balarama tending cows",
    description:
      "Provide a day's fodder and care for the cows in the temple goshala.",
    items: [
      { title: "Feed 5 cows per day", amount: 600 },
      { title: "Feed 10 cows per day", amount: 1200 },
      { title: "Feed 20 cows per day", amount: 2400 },
      { title: "Feed 30 cows per day", amount: 3600 },
      { title: "Feed 50 cows per day", amount: 6000 },
      { title: "Feed 100 cows per day", amount: 12000 },
      { title: "Feed 150 cows per day", amount: 18000 },
      { title: "Feed 200 cows per day", amount: 24000 },
      { title: "Feed 250 cows per day", amount: 30000 },
      { title: "Feed 300 cows per day", amount: 36000 },
      { title: "Feed 350 cows per day", amount: 42000 },
      { title: "Feed all cows for a Day", amount: 51000 },
    ],
  },
  {
    name: "Care for Cow",
    subtitle: "Gau Seva Govind Seva",
    imageUrl: "/images/seva/care-for-cow.png",
    imageAlt: "Gau Seva Govind Seva artwork",
    description:
      "Take responsibility for the long-term care of a cow, from a few days to a lifetime.",
    items: [
      { title: "Feed a cow for 5 days", amount: 600 },
      { title: "Feed a cow for 10 days", amount: 1200 },
      { title: "Feed a cow for 15 days", amount: 1800 },
      { title: "Feed a cow for a month", amount: 3600 },
      { title: "Feed a cow for 2 months", amount: 7200 },
      { title: "Feed a cow for 3 months", amount: 10800 },
      { title: "Feed a cow for 6 months", amount: 21000 },
      { title: "Banana and Jaggery feast for all cows", amount: 15000 },
      { title: "Fodder for all cows for a day", amount: 25000 },
      { title: "Serve a cow for a Year", amount: 41000 },
      { title: "Feed all cows for a Day", amount: 51000 },
      { title: "Serve a cow for Three Years", amount: 121000 },
      { title: "Serve a cow for Five Years", amount: 200000 },
      {
        title: "Serve a cow for Eight Years",
        amount: 30000,
        // Hidden on purpose: the source page lists 30,000 here, which is less
        // than the one-year amount and breaks the ascending order of every
        // other tier. Confirm the correct figure, then switch this on.
        isActive: false,
        description: "Amount needs confirming before this is shown publicly.",
      },
      { title: "Serve a cow for a Lifetime", amount: 500000 },
    ],
  },
  {
    name: "Sadhu Bhojan",
    subtitle: "Feed the Vaishnavas of ISKCON Juhu",
    imageUrl: "/images/seva/sadhu-bhojan.webp",
    imageAlt: "Sadhus taking prasadam together",
    description:
      "Offer prasadam to the resident devotees and visiting sadhus of the temple.",
    items: [
      { title: "Feed 10 sadhus per day", amount: 2000 },
      { title: "Feed 25 sadhus per day", amount: 5000 },
      { title: "Feed 50 sadhus per day", amount: 10000 },
      { title: "Feed 75 sadhus per day", amount: 15000 },
      { title: "Feed 100 sadhus per day", amount: 20000 },
      { title: "1 day feast prasadam for all sadhus", amount: 31000 },
      { title: "2 day feast prasadam for all sadhus", amount: 61000 },
      { title: "3 day feast prasadam for all sadhus", amount: 91000 },
      { title: "5 day feast prasadam for all sadhus", amount: 151000 },
      { title: "7 day feast prasadam for all sadhus", amount: 211000 },
      { title: "10 day feast prasadam for all sadhus", amount: 300000 },
      { title: "15 day feast prasadam for all sadhus", amount: 450000 },
    ],
  },
  {
    name: "Daily Deity Seva",
    subtitle: "Offer Vigrah Seva",
    imageUrl: "/images/seva/daily-deity-seva.png",
    imageAlt: "A fruit and milk offering arranged on a steel tray",
    description:
      "Sponsor one of the daily offerings made to Sri Sri Radha Rasabihari through the day.",
    items: [
      { title: "Sakalika Bhoga", amount: 1001 },
      { title: "Vaikalika Bhoga", amount: 1001 },
      { title: "Balya Bhoga", amount: 1501 },
      { title: "Shayana Bhoga", amount: 2001 },
      { title: "Sandhya Bhoga", amount: 2501 },
      { title: "Raja Bhoga", amount: 3500 },
      { title: "Pushpa Seva", amount: 8001 },
      { title: "All Seva of the Day", amount: 18001 },
    ],
  },
];

const INTRO_TEXT = [
  "The Vedic tradition describes charity offered in the right spirit, at the right time and to the right person as charity in goodness (Bhagavad-gita 17.20).",
  "Begin the new year by offering seva at Sri Sri Radha Rasabihari Temple. Four services are open through the year: Anna Daan, feeding those who come to the temple; Gau Seva, caring for the cows of the goshala; Sadhu Seva, offering prasadam to the devotees; and Vigrah Seva, sponsoring the daily offerings to the Deities.",
  "Every contribution, of any size, is received as an offering and acknowledged with a receipt.",
].join("\n\n");

export async function initializeEventSeva() {
  const [existing] = await db.select().from(events).where(eq(events.slug, EVENT_SLUG));
  if (existing) {
    console.log("Event seva page already present, skipping seed");
    return;
  }

  const [event] = await db
    .insert(events)
    .values({
      title: "Happy New Year 2027",
      description:
        "Start the new year with seva at Sri Sri Radha Rasabihari Temple, ISKCON Juhu.",
      date: new Date("2027-01-01T00:00:00.000Z"),
      slug: EVENT_SLUG,
      introText: INTRO_TEXT,
      imageUrl: "/images/seva/new-year-banner.webp",
      imageAlt: "Devotees celebrating at ISKCON Juhu",
      isActive: true,
      customDonationEnabled: true,
      customDonationTitle: "Donation for Daily Seva",
      quoteImageUrl: "/images/seva/krishna-fruit-vendor.webp",
      quoteImageAlt: "Child Krishna exchanging grains for fruit with the fruit vendor",
      offlineNote: "Only for Indian Citizen / Indian Passport Holder.",
      taxNote:
        "80G certificate is available as per the Income Tax Act 1961 and the rules made thereunder. Tax Exemption Certificate Ref. No.: AAATI0017P27MB02",
      receiptNote:
        "To get the receipt of a donation made through NEFT, RTGS, IMPS, Paytm or UPI as mentioned above, please share your legal name and postal address with pincode along with the transaction details on info@iskconjuhu.in",
      supportNote:
        "For more information please call or WhatsApp +91-8369161527, Monday to Saturday between 9:00am and 6:00pm.",
    })
    .returning();

  let groupOrder = 0;
  let totalItems = 0;

  for (const group of SEVA_GROUPS) {
    const [category] = await db
      .insert(eventSevaCategories)
      .values({
        eventId: event.id,
        name: group.name,
        subtitle: group.subtitle,
        description: group.description,
        imageUrl: group.imageUrl,
        imageAlt: group.imageAlt,
        isActive: true,
        sortOrder: groupOrder++,
      })
      .returning();

    let itemOrder = 0;
    for (const item of group.items) {
      await db.insert(eventDonationCards).values({
        eventId: event.id,
        sevaCategoryId: category.id,
        title: item.title,
        amount: item.amount,
        description: item.description ?? null,
        isActive: item.isActive ?? true,
        sortOrder: itemOrder++,
      });
      totalItems++;
    }
  }

  await db.insert(eventBankDetails).values({
    eventId: event.id,
    accountName: "ISKCON",
    bankName: "Jana Small Finance Bank",
    accountNumber: "4757010063794939",
    ifscCode: "JSFB0004757",
    qrCodeUrl: "/images/payment/paytm-qr.png",
    upiId: "ISKCONJUHU@JANABANK",
    upiQrCodeUrl: "/images/payment/upi-qr.png",
    isActive: true,
  });

  const QUOTES = [
    {
      reference: "Bhagavad Gita 2.40",
      text: "In this endeavour of offering service to Lord Kṛṣṇa, you get eternal credit, and a little service offered to Lord Kṛṣṇa can protect one from the most dangerous type of fear.",
    },
    {
      reference: "Srimad Bhagavatam 10.11.11",
      text: "While Kṛṣṇa was going to the fruit vendor very hastily, most of the grains He was holding fell. Nonetheless, the fruit vendor filled Kṛṣṇa's hands with fruits, and her fruit basket was immediately filled with jewels and gold.",
    },
    {
      reference: "Srimad Bhagavatam 10.22.35",
      text: "It is the duty of every living being to perform welfare activities for the benefit of others with his life, wealth, intelligence and words.",
    },
  ];

  let quoteOrder = 0;
  for (const quote of QUOTES) {
    await db.insert(eventQuotes).values({
      eventId: event.id,
      reference: quote.reference,
      text: quote.text,
      isActive: true,
      sortOrder: quoteOrder++,
    });
  }

  console.log(
    `Seeded event "${event.title}" with ${SEVA_GROUPS.length} seva groups and ${totalItems} donation amounts`
  );
}
